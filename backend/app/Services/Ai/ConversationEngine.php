<?php

namespace App\Services\Ai;

use App\Models\Conversation;
use App\Models\Message;
use App\Services\WhatsAppService;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/**
 * Decides what happens with every inbound patient message:
 * opt-out → red flags → human mode → consent → buttons → typed step → keywords → LLM → menu.
 */
class ConversationEngine
{
    public function __construct(
        private WhatsAppService $wa,
        private BookingFlow $flow,
        private LlmAgent $agent,
        private RedFlagDetector $redFlags,
    ) {}

    public function handle(Conversation $c, Message $in): void
    {
        $c->loadMissing('contact', 'tenant');
        $contact = $c->contact;
        $replyId = $in->payload['reply_id'] ?? null;
        $text = trim($in->transcript ?: ($in->body ?? ''));
        $lower = Str::lower($text);

        // 1. Opt-out / opt-in keywords always win.
        if (in_array($lower, ['stop', 'unsubscribe'], true)) {
            $contact->update(['opt_in_status' => 'opted_out']);
            $this->wa->text($c, 'You will no longer receive messages from us. Reply START anytime to resume.', 'system');

            return;
        }
        if ($lower === 'start' && $contact->opt_in_status === 'opted_out') {
            $contact->update(['opt_in_status' => 'opted_in']);
        }

        // 2. Emergency / self-harm language → stop automation immediately.
        if ($flag = $this->redFlags->check($text)) {
            $this->emergency($c, $flag['type']);

            return;
        }

        // 3. Staff has taken over this chat.
        if ($c->mode === 'human') {
            if ($replyId === 'menu:main' || $lower === 'menu') {
                $c->update(['mode' => 'ai', 'handoff_reason' => null]);
                $this->flow->menu($c);
            }

            return;
        }

        // 4. Consent (DPDP): notice + affirmative action before we process anything.
        if ($contact->opt_in_status !== 'opted_in') {
            if ($replyId === 'consent:yes' || in_array($lower, ['yes', 'agree', 'i agree', 'ok', 'haan', 'ha'], true) && ($c->state['awaiting_consent'] ?? false)) {
                $contact->update([
                    'opt_in_status' => 'opted_in',
                    'consent_at' => now(),
                    'consent_version' => $c->tenant->setting('consent_version', 'v1'),
                ]);
                $pending = $c->state['pending_text'] ?? null;
                $c->update(['state' => []]);
                if ($pending && config('services.ai.enabled')) {
                    $this->agent->respond($c, $in, $pending);
                } else {
                    $this->flow->menu($c);
                }

                return;
            }
            if ($replyId === 'consent:no') {
                $this->wa->text($c, 'No problem. You can call the clinic directly'.($c->tenant->phone ? " on {$c->tenant->phone}" : '').'.', 'system');

                return;
            }
            $this->askConsent($c, $text);

            return;
        }

        // 5. Button / list replies.
        if ($replyId) {
            if ($replyId === 'menu:main') {
                $this->flow->menu($c);

                return;
            }
            if ($this->flow->handleReply($c, $replyId)) {
                return;
            }
        }

        // 6. The flow is waiting for a typed answer (name, age, reason).
        if ($text !== '' && $this->flow->handleTypedInput($c, $text)) {
            return;
        }

        // 7. Simple keywords (work without AI, in a few languages).
        if ($this->keywords($c, $lower)) {
            return;
        }

        // 8. Free text → LLM (if configured) else menu.
        if ($text !== '' && config('services.ai.enabled') && config('services.ai.api_key')) {
            $this->agent->respond($c, $in, $text);

            return;
        }

        $this->flow->menu($c);
    }

    /** Transcribe a WhatsApp voice note with an OpenAI-compatible audio endpoint. */
    public function transcribe(string $audio): ?string
    {
        if (! config('services.ai.enabled') || ! config('services.ai.api_key')) {
            return null;
        }
        $res = Http::withToken(config('services.ai.api_key'))
            ->timeout(30)
            ->attach('file', $audio, 'voice.ogg')
            ->post(rtrim(config('services.ai.base_url'), '/').'/audio/transcriptions', [
                'model' => config('services.ai.transcribe_model'),
            ]);

        return $res->successful() ? $res->json('text') : null;
    }

    private function keywords(Conversation $c, string $t): bool
    {
        $map = [
            'menu' => ['hi', 'hello', 'hey', 'menu', 'namaste', 'namaskar', 'hii', 'start', 'नमस्ते'],
            'book' => ['book', 'appointment', 'appoint', 'booking', 'slot', 'token chahiye', 'appointment chahiye', 'अपॉइंटमेंट'],
            'status' => ['status', 'queue', 'my turn', 'kitna time', 'kab number'],
            'mine' => ['my booking', 'my bookings', 'cancel', 'reschedule', 'change appointment'],
            'staff' => ['staff', 'human', 'agent', 'receptionist', 'call me', 'talk to someone'],
            'info' => ['timing', 'timings', 'address', 'location', 'fees', 'fee', 'doctors'],
        ];
        foreach ($map as $action => $words) {
            foreach ($words as $w) {
                if ($t === $w || ($action !== 'menu' && Str::contains($t, $w) && mb_strlen($t) <= 40)) {
                    match ($action) {
                        'menu' => $this->flow->menu($c),
                        'book' => $this->flow->startBooking($c),
                        'status' => $this->flow->queueStatus($c),
                        'mine' => $this->flow->myBookings($c),
                        'staff' => $this->flow->handoff($c, 'requested'),
                        'info' => $this->flow->clinicInfo($c),
                    };

                    return true;
                }
            }
        }

        return false;
    }

    private function askConsent(Conversation $c, string $text): void
    {
        $t = $c->tenant;
        $privacy = $t->setting('privacy_url') ? "\nPrivacy notice: {$t->setting('privacy_url')}" : '';
        $c->update(['state' => ['awaiting_consent' => true, 'pending_text' => $text ?: null]]);
        $this->wa->buttons($c,
            "Welcome to *{$t->name}* 🏥\n\nI'm {$t->setting('ai_persona_name')}, the clinic's virtual assistant (not a doctor). "
            ."To book appointments and send you reminders, prescriptions and reports on WhatsApp, we store your name, number and visit details. "
            ."You can withdraw consent anytime by replying STOP.{$privacy}\n\nDo you agree?",
            ['consent:yes' => 'I agree', 'consent:no' => 'No thanks'],
        );
    }

    private function emergency(Conversation $c, string $type): void
    {
        $phone = $c->tenant->phone;
        $body = $type === 'self_harm'
            ? "💙 You are not alone, and we want to help right now. Please call the Tele-MANAS helpline *14416* (free, 24×7) or *112* in an emergency. A member of our team will also contact you."
            : "🚨 This sounds urgent. Please call *108* for an ambulance or go to the nearest emergency room now."
                .($phone ? " You can also call the clinic on {$phone}." : '')
                ."\nI've alerted our team.";
        $this->wa->text($c, $body, 'system');
        $c->update(['mode' => 'human', 'handoff_reason' => 'red_flag', 'unread_count' => max(1, $c->unread_count)]);
    }
}
