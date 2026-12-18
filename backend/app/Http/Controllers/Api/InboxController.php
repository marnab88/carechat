<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\Message;
use App\Services\WhatsAppService;
use Illuminate\Http\Request;

/** Shared team inbox on the clinic's WhatsApp number (PRD flow F11). */
class InboxController extends Controller
{
    public function index(Request $request)
    {
        $q = Conversation::with(['contact:id,name,phone,opt_in_status', 'assignee:id,name', 'messages' => fn ($m) => $m->latest()->limit(1)]);

        match ($request->query('filter')) {
            'human' => $q->where('mode', 'human'),
            'unread' => $q->where('unread_count', '>', 0),
            'ai' => $q->where('mode', 'ai'),
            default => null,
        };
        if ($s = $request->query('search')) {
            $q->whereHas('contact', fn ($c) => $c->where('name', 'ilike', "%{$s}%")->orWhere('phone', 'like', "%{$s}%"));
        }

        return $q->orderByRaw("CASE WHEN mode = 'human' AND unread_count > 0 THEN 0 ELSE 1 END")
            ->orderByDesc('last_message_at')
            ->paginate(30);
    }

    public function show(Conversation $conversation)
    {
        $conversation->update(['unread_count' => 0]);

        return [
            'conversation' => $conversation->load('contact.patients', 'assignee:id,name'),
            'messages' => Message::where('conversation_id', $conversation->id)->with('user:id,name')->orderBy('created_at')->limit(300)->get(),
            'window_open' => app(WhatsAppService::class)->windowOpen($conversation),
        ];
    }

    public function reply(Request $request, Conversation $conversation, WhatsAppService $wa)
    {
        $data = $request->validate(['body' => ['required', 'string', 'max:4000']]);

        if (! $wa->windowOpen($conversation)) {
            return response()->json(['message' => 'The 24-hour window is closed. Send an approved template instead.'], 422);
        }

        $conversation->update(['mode' => 'human', 'assigned_user_id' => $conversation->assigned_user_id ?? $request->user()->id]);
        $msg = $wa->text($conversation, $data['body'], 'staff', $request->user()->id);

        return response()->json($msg->load('user:id,name'), 201);
    }

    /** Hand the chat back to the AI assistant. */
    public function handback(Conversation $conversation)
    {
        $conversation->update(['mode' => 'ai', 'handoff_reason' => null, 'unread_count' => 0, 'state' => []]);

        return $conversation;
    }

    public function takeover(Request $request, Conversation $conversation)
    {
        $conversation->update(['mode' => 'human', 'handoff_reason' => $conversation->handoff_reason ?? 'staff_takeover', 'assigned_user_id' => $request->user()->id]);

        return $conversation;
    }
}
