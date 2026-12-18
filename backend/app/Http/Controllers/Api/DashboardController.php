<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Services\ReportService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class DashboardController extends Controller
{
    public function __invoke(Request $request, ReportService $reports)
    {
        $date = $request->date('date') ?? today();

        return response()->json([
            'summary' => $reports->summary(Carbon::parse($date)),
            'trend' => $reports->trend(14),
            'recent_chats' => Conversation::with(['contact:id,name,phone', 'messages' => fn ($q) => $q->latest()->limit(1)])
                ->orderByDesc('last_message_at')->limit(6)->get()
                ->map(fn ($c) => [
                    'id' => $c->id,
                    'name' => $c->contact->name ?? '+'.$c->contact->phone,
                    'mode' => $c->mode,
                    'handoff_reason' => $c->handoff_reason,
                    'unread' => $c->unread_count,
                    'last' => $c->messages->first()?->body,
                    'at' => $c->last_message_at,
                ]),
        ]);
    }
}
