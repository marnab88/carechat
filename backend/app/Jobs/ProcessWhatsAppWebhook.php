<?php

namespace App\Jobs;

use App\Models\Contact;
use App\Models\Message;
use App\Models\Tenant;
use App\Services\Ai\ConversationEngine;
use App\Services\WhatsAppService;
use App\Support\CurrentTenant;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

/** Parses a Meta webhook payload: inbound messages and delivery statuses. */
class ProcessWhatsAppWebhook implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable;

    public int $tries = 3;

    public function __construct(public array $payload) {}

    public function handle(ConversationEngine $engine, WhatsAppService $wa): void
    {
        foreach ($this->payload['entry'] ?? [] as $entry) {
            foreach ($entry['changes'] ?? [] as $change) {
                $value = $change['value'] ?? [];
                $phoneId = $value['metadata']['phone_number_id'] ?? null;
                $tenant = Tenant::where('wa_phone_number_id', $phoneId)->first()
                    ?? ($phoneId === config('services.whatsapp.default_phone_number_id') ? Tenant::orderBy('id')->first() : null);

                if (! $tenant) {
                    Log::warning('WhatsApp webhook for unknown phone_number_id', ['phone_number_id' => $phoneId]);

                    continue;
                }

                CurrentTenant::run($tenant, function () use ($tenant, $value, $engine, $wa) {
                    foreach ($value['statuses'] ?? [] as $status) {
                        Message::where('wa_message_id', $status['id'])->update(['status' => $status['status']]);
                    }

                    $names = collect($value['contacts'] ?? [])->mapWithKeys(fn ($c) => [$c['wa_id'] => $c['profile']['name'] ?? null]);

                    foreach ($value['messages'] ?? [] as $m) {
                        // Meta may deliver the same message twice: process each id once.
                        if (! Cache::add('wa_msg_'.$m['id'], 1, now()->addDay())) {
                            continue;
                        }
                        if (Message::where('wa_message_id', $m['id'])->exists()) {
                            continue;
                        }
                        $this->handleMessage($tenant, $m, $names[$m['from']] ?? null, $engine, $wa);
                    }
                });
            }
        }
    }

    private function handleMessage(Tenant $tenant, array $m, ?string $profileName, ConversationEngine $engine, WhatsAppService $wa): void
    {
        $contact = Contact::firstOrCreate(
            ['tenant_id' => $tenant->id, 'phone' => $m['from']],
            ['name' => $profileName, 'source' => isset($m['referral']) ? 'ctwa_ad' : 'whatsapp'],
        );
        $conversation = WhatsAppService::conversationFor($contact);

        $type = $m['type'] ?? 'text';
        $body = null;
        $payload = [];

        switch ($type) {
            case 'text':
                $body = $m['text']['body'] ?? '';
                break;
            case 'interactive':
                $reply = $m['interactive']['button_reply'] ?? $m['interactive']['list_reply'] ?? [];
                $body = $reply['title'] ?? '';
                $payload['reply_id'] = $reply['id'] ?? null;
                break;
            case 'button': // quick-reply on a template
                $body = $m['button']['text'] ?? '';
                $payload['reply_id'] = $m['button']['payload'] ?? null;
                break;
            case 'audio':
                $payload['media_id'] = $m['audio']['id'] ?? null;
                $body = '🎤 Voice note';
                break;
            case 'image':
            case 'document':
                $payload['media_id'] = $m[$type]['id'] ?? null;
                $body = $m[$type]['caption'] ?? ($type === 'image' ? '📷 Photo' : '📎 Document');
                break;
            default:
                $body = "[{$type}]";
        }
        if (isset($m['referral'])) {
            $payload['referral'] = $m['referral'];
        }

        $message = Message::create([
            'tenant_id' => $tenant->id,
            'conversation_id' => $conversation->id,
            'direction' => 'in',
            'sender' => 'patient',
            'type' => $type,
            'body' => $body,
            'payload' => $payload ?: null,
            'wa_message_id' => $m['id'],
            'status' => 'received',
        ]);

        $conversation->update([
            'last_inbound_at' => now(),
            'last_message_at' => now(),
            'unread_count' => $conversation->mode === 'human' ? $conversation->unread_count + 1 : $conversation->unread_count,
        ]);
        $wa->markRead($tenant, $m['id']);

        if ($type === 'audio' && ! empty($payload['media_id'])) {
            $audio = $wa->downloadMedia($tenant, $payload['media_id']);
            if ($audio && ($text = $engine->transcribe($audio))) {
                $message->update(['transcript' => $text]);
            }
        }

        $engine->handle($conversation->fresh(), $message->fresh());
    }
}
