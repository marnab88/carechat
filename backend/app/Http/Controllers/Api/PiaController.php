<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Lead;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Pia — the assistant on the CareChat website.
 * With AI configured, answers visitor questions grounded in resources/pia/knowledge.md.
 * Without AI (or on any error) it returns 204, and the website falls back to its built-in answers.
 */
class PiaController extends Controller
{
    public function chat(Request $request)
    {
        $data = $request->validate([
            'message' => ['required', 'string', 'max:500'],
            'history' => ['sometimes', 'array', 'max:12'],
            'history.*.role' => ['required_with:history', 'in:user,assistant'],
            'history.*.content' => ['required_with:history', 'string', 'max:1500'],
        ]);

        if (! config('services.ai.enabled') || ! config('services.ai.api_key')) {
            return response()->noContent();
        }

        $kb = @file_get_contents(resource_path('pia/knowledge.md')) ?: '';
        $system = <<<PROMPT
You are Pia, the friendly assistant on the website of CareChat (picassistclinic.in), a WhatsApp front-desk product for clinics and hospitals in India.
Answer ONLY using the knowledge below. Keep replies under 70 words, warm and plain. Reply in the visitor's language (English, Hindi, Hinglish, Odia...).
If the visitor wants a demo, trial, callback or pricing quote for their clinic, set "action" to "lead". If they want a human, set "action" to "human".
If the visitor wants to see the product now, set "action" to "demo". Never give medical advice; you only discuss CareChat.
If the answer isn't in the knowledge, say you're not sure and offer to connect them with the team (action "human").
Return JSON only: {"text": "...", "chips": ["up to 3 short follow-up options"], "action": null|"lead"|"human"|"demo"}

KNOWLEDGE:
{$kb}
PROMPT;

        try {
            $res = Http::withToken(config('services.ai.api_key'))->timeout(20)
                ->post(rtrim(config('services.ai.base_url'), '/').'/chat/completions', [
                    'model' => config('services.ai.model'),
                    'temperature' => 0.3,
                    'response_format' => ['type' => 'json_object'],
                    'messages' => array_merge(
                        [['role' => 'system', 'content' => $system]],
                        $data['history'] ?? [],
                        [['role' => 'user', 'content' => $data['message']]],
                    ),
                ])->throw()->json('choices.0.message.content');

            $out = json_decode($res ?? '', true);
            if (! is_array($out) || empty($out['text'])) {
                return response()->noContent();
            }

            return response()->json([
                'text' => (string) $out['text'],
                'chips' => array_slice(array_values(array_filter((array) ($out['chips'] ?? []), 'is_string')), 0, 3),
                'action' => in_array($out['action'] ?? null, ['lead', 'human', 'demo'], true) ? $out['action'] : null,
            ]);
        } catch (Throwable $e) {
            Log::warning('Pia AI failed: '.$e->getMessage());

            return response()->noContent();
        }
    }

    public function lead(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'clinic' => ['nullable', 'string', 'max:160'],
            'phone' => ['required', 'string', 'max:20', 'regex:/\d{10}/'],
            'city' => ['nullable', 'string', 'max:80'],
            'source' => ['nullable', 'string', 'max:40'],
            'page' => ['nullable', 'string', 'max:200'],
        ]);

        $lead = Lead::create(array_merge($data, ['ip' => $request->ip()]));
        Log::info('New CareChat lead', ['id' => $lead->id, 'clinic' => $lead->clinic, 'city' => $lead->city]);

        return response()->json(['ok' => true, 'id' => $lead->id], 201);
    }

    /** Sales team view of website leads (owner of the CareChat platform = super_admin). */
    public function leads(Request $request)
    {
        abort_unless($request->user()?->hasRole('super_admin'), 403);

        return Lead::latest()->paginate(50);
    }
}
