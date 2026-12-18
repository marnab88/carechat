<?php

namespace App\Services\Ai;

use App\Models\AiRun;
use App\Models\Conversation;
use App\Models\Department;
use App\Models\Doctor;
use App\Models\KbArticle;
use App\Models\Message;
use App\Services\WhatsAppService;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Throwable;

/**
 * Language understanding + clinic FAQ on top of the deterministic BookingFlow.
 * The model may only answer from clinic data returned by tools, and hands every
 * booking action to BookingFlow (which validates against real availability).
 * Any failure falls back to the button menu so the patient is never stuck.
 */
class LlmAgent
{
    public const PROMPT_VERSION = 'v1';

    public function __construct(private WhatsAppService $wa, private BookingFlow $flow) {}

    public function respond(Conversation $c, Message $inbound, string $text): void
    {
        $started = microtime(true);
        $run = AiRun::create([
            'tenant_id' => $c->tenant_id,
            'message_id' => $inbound->id,
            'model' => config('services.ai.model'),
            'prompt_version' => self::PROMPT_VERSION,
        ]);
        $toolLog = [];

        try {
            $messages = array_merge([['role' => 'system', 'content' => $this->systemPrompt($c)]], $this->history($c));
            $usage = ['in' => 0, 'out' => 0];

            for ($i = 0; $i < 4; $i++) {
                $res = Http::withToken(config('services.ai.api_key'))
                    ->timeout(25)
                    ->post(rtrim(config('services.ai.base_url'), '/').'/chat/completions', [
                        'model' => config('services.ai.model'),
                        'temperature' => 0.2,
                        'messages' => $messages,
                        'tools' => $this->tools(),
                    ])->throw()->json();

                $usage['in'] += $res['usage']['prompt_tokens'] ?? 0;
                $usage['out'] += $res['usage']['completion_tokens'] ?? 0;
                $choice = $res['choices'][0]['message'] ?? [];
                $calls = $choice['tool_calls'] ?? [];

                if (! $calls) {
                    $reply = trim($choice['content'] ?? '');
                    if ($reply !== '') {
                        $this->wa->text($c, $reply);
                    } else {
                        $this->flow->menu($c);
                    }
                    break;
                }

                $messages[] = $choice;
                foreach ($calls as $call) {
                    $name = $call['function']['name'];
                    $args = json_decode($call['function']['arguments'] ?? '{}', true) ?: [];
                    $toolLog[] = ['name' => $name, 'args' => $args];
                    $result = $this->runTool($c, $name, $args);

                    if ($result === '__HANDED_OFF__') {
                        // A deterministic flow took over and already replied to the patient.
                        break 2;
                    }
                    $messages[] = ['role' => 'tool', 'tool_call_id' => $call['id'], 'content' => $result];
                }
            }

            $run->update([
                'tool_calls' => $toolLog,
                'latency_ms' => (int) ((microtime(true) - $started) * 1000),
                'input_tokens' => $usage['in'],
                'output_tokens' => $usage['out'],
                'handoff_reason' => $c->fresh()->mode === 'human' ? $c->fresh()->handoff_reason : null,
            ]);
        } catch (Throwable $e) {
            $run->update(['error' => Str::limit($e->getMessage(), 1000), 'tool_calls' => $toolLog]);
            report($e);
            $this->flow->menu($c, 'Sorry, I didn\'t quite get that. Please choose an option:');
        }
    }

    private function runTool(Conversation $c, string $name, array $args): string
    {
        switch ($name) {
            case 'search_clinic_info':
                $q = Str::lower($args['query'] ?? '');
                $hits = KbArticle::get()->sortByDesc(fn ($a) => similar_text($q, Str::lower($a->question.' '.$a->answer)))->take(4);
                $t = $c->tenant;

                return json_encode([
                    'clinic' => ['name' => $t->name, 'address' => $t->address, 'phone' => $t->phone, 'maps' => $t->maps_url],
                    'articles' => $hits->map(fn ($a) => ['q' => $a->question, 'a' => $a->answer])->values(),
                ], JSON_UNESCAPED_UNICODE);

            case 'list_doctors':
                return Doctor::where('is_active', true)->with('department', 'sessions')->get()->map(fn ($d) => [
                    'id' => $d->id,
                    'name' => $d->name,
                    'speciality' => $d->speciality,
                    'department' => $d->department?->name,
                    'fee' => $d->fee,
                    'days' => $d->sessions->pluck('weekday')->unique()->map(fn ($w) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][$w])->values(),
                ])->toJson();

            case 'list_departments':
                return Department::get(['id', 'name', 'keywords'])->toJson();

            case 'start_booking':
                $this->flow->startBooking($c, doctorId: isset($args['doctor_id']) ? (int) $args['doctor_id'] : null, reason: $args['reason'] ?? null);

                return '__HANDED_OFF__';

            case 'show_my_bookings':
                $this->flow->myBookings($c);

                return '__HANDED_OFF__';

            case 'show_queue_status':
                $this->flow->queueStatus($c);

                return '__HANDED_OFF__';

            case 'show_menu':
                $this->flow->menu($c);

                return '__HANDED_OFF__';

            case 'handoff_to_human':
                $this->flow->handoff($c, $args['reason'] ?? 'requested');

                return '__HANDED_OFF__';
        }

        return json_encode(['error' => 'unknown tool']);
    }

    private function systemPrompt(Conversation $c): string
    {
        $t = $c->tenant;
        $name = $t->setting('ai_persona_name', 'Asha');

        return <<<PROMPT
You are {$name}, the WhatsApp assistant of "{$t->name}", a medical clinic in India. Today is {$this->today()}.

Your ONLY job is this clinic's front desk: appointments, queue/token status, doctors, timings, fees, address, services and policies.
Rules (never break them):
1. You are an assistant, not a doctor. NEVER diagnose, suggest medicines or doses, or interpret reports or symptoms. For any such question, call handoff_to_human with reason "medical_question".
2. Only state facts returned by tools. Never invent doctors, timings, prices or availability. If unsure, call search_clinic_info; if still unknown, offer handoff_to_human.
3. For booking, rescheduling or anything about a time slot, call start_booking (pass doctor_id and/or the patient's reason when known). For existing bookings call show_my_bookings; for waiting time call show_queue_status.
4. Politely decline anything unrelated to this clinic (general knowledge, coding, jokes, etc.).
5. Reply in the same language and script the patient used (Hindi, Odia, Bengali, Tamil, Hinglish, English ...). Keep replies short (max 3 short lines), warm and clear. Use at most one emoji.
6. If the patient is upset, complaining, or asks for a person, call handoff_to_human.
PROMPT;
    }

    private function today(): string
    {
        return now()->format('l, d F Y, g:i A');
    }

    private function history(Conversation $c): array
    {
        return Message::where('conversation_id', $c->id)->latest()->take(12)->get()->reverse()->map(fn ($m) => [
            'role' => $m->direction === 'in' ? 'user' : 'assistant',
            'content' => Str::limit($m->transcript ?: ($m->body ?? ''), 800),
        ])->filter(fn ($m) => $m['content'] !== '')->values()->all();
    }

    private function tools(): array
    {
        $fn = fn (string $name, string $desc, array $props = [], array $required = []) => [
            'type' => 'function',
            'function' => [
                'name' => $name,
                'description' => $desc,
                'parameters' => ['type' => 'object', 'properties' => (object) $props, 'required' => $required],
            ],
        ];

        return [
            $fn('search_clinic_info', 'Search the clinic knowledge base (timings, address, fees, services, policies, insurance, parking).', ['query' => ['type' => 'string']], ['query']),
            $fn('list_doctors', 'List active doctors with speciality, fee and working days.'),
            $fn('list_departments', 'List clinic departments and the plain-language keywords they cover.'),
            $fn('start_booking', 'Start the guided booking flow (patient, doctor, date, time buttons).', [
                'doctor_id' => ['type' => 'integer', 'description' => 'If the patient named or clearly wants a specific doctor'],
                'reason' => ['type' => 'string', 'description' => 'Reason for visit in the patient\'s words, for routing only'],
            ]),
            $fn('show_my_bookings', 'Show the patient\'s upcoming bookings with reschedule/cancel buttons.'),
            $fn('show_queue_status', 'Show today\'s live token position and estimated waiting time.'),
            $fn('show_menu', 'Show the main menu.'),
            $fn('handoff_to_human', 'Transfer the chat to clinic staff.', [
                'reason' => ['type' => 'string', 'enum' => ['medical_question', 'requested', 'complaint', 'payment', 'low_confidence', 'other']],
            ], ['reason']),
        ];
    }
}
