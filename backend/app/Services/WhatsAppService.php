<?php

namespace App\Services;

use App\Models\Contact;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\Tenant;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * Thin client for the WhatsApp Cloud API. Every outgoing message is stored in `messages`.
 * Set WHATSAPP_DRY_RUN=true to log instead of calling Meta during development.
 */
class WhatsAppService
{
    public function text(Conversation $c, string $body, string $sender = 'ai', ?int $userId = null): Message
    {
        return $this->send($c, [
            'type' => 'text',
            'text' => ['body' => Str::limit($body, 4000, ''), 'preview_url' => true],
        ], $body, 'text', $sender, $userId);
    }

    /** Up to 3 quick-reply buttons. $buttons = ['id' => 'Title', ...] */
    public function buttons(Conversation $c, string $body, array $buttons, ?string $footer = null): Message
    {
        $btns = collect($buttons)->take(3)->map(fn ($title, $id) => [
            'type' => 'reply',
            'reply' => ['id' => (string) $id, 'title' => Str::limit($title, 20, '')],
        ])->values()->all();

        return $this->send($c, [
            'type' => 'interactive',
            'interactive' => array_filter([
                'type' => 'button',
                'body' => ['text' => $body],
                'footer' => $footer ? ['text' => $footer] : null,
                'action' => ['buttons' => $btns],
            ]),
        ], $body, 'interactive', 'ai', null, ['buttons' => $buttons]);
    }

    /** List message (max 10 rows). $rows = [['id'=>..,'title'=>..,'description'=>..], ...] */
    public function list(Conversation $c, string $body, string $buttonText, array $rows, string $sectionTitle = 'Options'): Message
    {
        $rows = collect($rows)->take(10)->map(fn ($r) => array_filter([
            'id' => (string) $r['id'],
            'title' => Str::limit($r['title'], 24, ''),
            'description' => isset($r['description']) ? Str::limit($r['description'], 72, '') : null,
        ]))->values()->all();

        return $this->send($c, [
            'type' => 'interactive',
            'interactive' => [
                'type' => 'list',
                'body' => ['text' => $body],
                'action' => [
                    'button' => Str::limit($buttonText, 20, ''),
                    'sections' => [['title' => Str::limit($sectionTitle, 24, ''), 'rows' => $rows]],
                ],
            ],
        ], $body, 'interactive', 'ai', null, ['rows' => $rows]);
    }

    public function ctaUrl(Conversation $c, string $body, string $buttonText, string $url): Message
    {
        return $this->send($c, [
            'type' => 'interactive',
            'interactive' => [
                'type' => 'cta_url',
                'body' => ['text' => $body],
                'action' => ['name' => 'cta_url', 'parameters' => ['display_text' => Str::limit($buttonText, 20, ''), 'url' => $url]],
            ],
        ], $body, 'interactive', 'ai', null, ['url' => $url]);
    }

    public function document(Conversation $c, string $url, string $filename, ?string $caption = null): Message
    {
        return $this->send($c, [
            'type' => 'document',
            'document' => array_filter(['link' => $url, 'filename' => $filename, 'caption' => $caption]),
        ], $caption ?? $filename, 'document', 'system');
    }

    /**
     * Pre-approved template (required outside the 24-hour customer-service window).
     * $params are the body variables {{1}}, {{2}} ... in order.
     */
    public function template(Conversation $c, string $name, array $params = [], string $category = 'utility', string $lang = 'en', ?string $preview = null): Message
    {
        $components = $params ? [[
            'type' => 'body',
            'parameters' => array_map(fn ($p) => ['type' => 'text', 'text' => (string) $p], $params),
        ]] : [];

        $msg = $this->send($c, [
            'type' => 'template',
            'template' => ['name' => $name, 'language' => ['code' => $lang], 'components' => $components],
        ], $preview ?? $name.': '.implode(' | ', $params), 'template', 'system');
        $msg->update(['template_name' => $name, 'cost_category' => $category]);

        return $msg;
    }

    /** True while the patient's last message is less than 24 hours old (free-form allowed). */
    public function windowOpen(Conversation $c): bool
    {
        return $c->last_inbound_at && $c->last_inbound_at->gt(now()->subHours(24));
    }

    public function markRead(Tenant $tenant, string $waMessageId): void
    {
        $this->post($tenant, ['messaging_product' => 'whatsapp', 'status' => 'read', 'message_id' => $waMessageId]);
    }

    /** Download a media file (e.g. a voice note) and return its binary content. */
    public function downloadMedia(Tenant $tenant, string $mediaId): ?string
    {
        if (config('services.whatsapp.dry_run')) {
            return null;
        }
        $token = $this->token($tenant);
        $meta = Http::withToken($token)->get($this->graph().$mediaId)->json();
        if (empty($meta['url'])) {
            return null;
        }

        return Http::withToken($token)->get($meta['url'])->body();
    }

    public static function conversationFor(Contact $contact): Conversation
    {
        return Conversation::firstOrCreate(
            ['tenant_id' => $contact->tenant_id, 'contact_id' => $contact->id],
            ['mode' => 'ai', 'state' => []],
        );
    }

    private function send(Conversation $c, array $message, string $preview, string $type, string $sender, ?int $userId = null, array $payload = []): Message
    {
        $c->loadMissing('contact', 'tenant');
        $record = Message::create([
            'tenant_id' => $c->tenant_id,
            'conversation_id' => $c->id,
            'direction' => 'out',
            'sender' => $sender,
            'user_id' => $userId,
            'type' => $type,
            'body' => $preview,
            'payload' => $payload ?: null,
            'status' => 'queued',
            'cost_category' => $this->windowOpen($c) ? 'service' : null,
        ]);

        $response = $this->post($c->tenant, array_merge([
            'messaging_product' => 'whatsapp',
            'recipient_type' => 'individual',
            'to' => $c->contact->phone,
        ], $message));

        $record->update([
            'status' => $response['ok'] ? 'sent' : 'failed',
            'wa_message_id' => $response['id'],
        ]);
        $c->update(['last_message_at' => now()]);

        return $record;
    }

    /** @return array{ok: bool, id: ?string} */
    private function post(Tenant $tenant, array $body): array
    {
        if (config('services.whatsapp.dry_run')) {
            Log::channel('single')->info('[WA dry-run] '.json_encode($body, JSON_UNESCAPED_UNICODE));

            return ['ok' => true, 'id' => isset($body['to']) ? 'dry_'.Str::uuid() : null];
        }

        $phoneId = $tenant->wa_phone_number_id ?: config('services.whatsapp.default_phone_number_id');
        $res = Http::withToken($this->token($tenant))
            ->timeout(15)
            ->retry(2, 300, throw: false)
            ->post($this->graph().$phoneId.'/messages', $body);

        if ($res->failed()) {
            Log::warning('WhatsApp send failed', ['tenant' => $tenant->id, 'status' => $res->status(), 'body' => $res->json()]);
        }

        return ['ok' => $res->successful(), 'id' => $res->json('messages.0.id')];
    }

    private function token(Tenant $tenant): ?string
    {
        return $tenant->wa_access_token ?: config('services.whatsapp.default_access_token');
    }

    private function graph(): string
    {
        return 'https://graph.facebook.com/'.config('services.whatsapp.graph_version').'/';
    }
}
