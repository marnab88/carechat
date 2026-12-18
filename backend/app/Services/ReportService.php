<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\Contact;
use App\Models\Conversation;
use App\Models\Doctor;
use App\Models\Message;
use App\Models\Payment;
use App\Models\Tenant;
use Illuminate\Support\Carbon;

/** Dashboard numbers and the owner's daily WhatsApp brief (PRD flow F12). */
class ReportService
{
    public function summary(?Carbon $date = null): array
    {
        $date ??= today();
        $appts = Appointment::whereDate('date', $date->toDateString())->whereNot('status', 'held')->get();
        $chatsToday = Conversation::whereDate('last_inbound_at', $date->toDateString())->count();
        $bookedViaWa = Appointment::whereDate('created_at', $date->toDateString())->where('source', 'whatsapp')->count();

        $firstReplies = Message::where('direction', 'out')->whereIn('sender', ['ai', 'staff'])
            ->whereDate('created_at', $date->toDateString())->count();

        return [
            'date' => $date->toDateString(),
            'appointments' => $appts->whereNotIn('status', ['cancelled'])->count(),
            'completed' => $appts->where('status', 'done')->count(),
            'waiting' => $appts->whereIn('status', Appointment::WAITING)->count(),
            'in_consult' => $appts->where('status', 'in_consult')->count(),
            'no_shows' => $appts->where('status', 'no_show')->count(),
            'cancelled' => $appts->where('status', 'cancelled')->count(),
            'walk_ins' => $appts->where('source', 'walk_in')->count(),
            'whatsapp_bookings' => $bookedViaWa,
            'collections' => (int) Payment::where('status', 'paid')->whereDate('paid_at', $date->toDateString())->sum('amount'),
            'chats' => $chatsToday,
            'ai_replies' => $firstReplies,
            'needs_human' => Conversation::where('mode', 'human')->where('unread_count', '>', 0)->count(),
            'new_patients' => Contact::whereDate('created_at', $date->toDateString())->count(),
            'by_doctor' => Doctor::where('is_active', true)->get()->map(fn ($d) => [
                'id' => $d->id,
                'name' => $d->name,
                'color' => $d->color,
                'total' => $appts->where('doctor_id', $d->id)->whereNotIn('status', ['cancelled'])->count(),
                'done' => $appts->where('doctor_id', $d->id)->where('status', 'done')->count(),
            ])->values(),
        ];
    }

    /** Bookings per day for the last N days (for charts). */
    public function trend(int $days = 14): array
    {
        $from = today()->subDays($days - 1);
        $rows = Appointment::whereDate('date', '>=', $from->toDateString())
            ->whereDate('date', '<=', today()->toDateString())
            ->whereNotIn('status', ['cancelled', 'held'])
            ->get(['date', 'source', 'status']);

        return collect(range(0, $days - 1))->map(function ($i) use ($from, $rows) {
            $d = $from->copy()->addDays($i)->toDateString();
            $day = $rows->filter(fn ($r) => $r->date->toDateString() === $d);

            return [
                'date' => $d,
                'whatsapp' => $day->where('source', 'whatsapp')->count(),
                'other' => $day->where('source', '!=', 'whatsapp')->count(),
                'no_show' => $day->where('status', 'no_show')->count(),
            ];
        })->all();
    }

    public function ownerBrief(Tenant $tenant, string $period = 'evening'): string
    {
        $s = $this->summary();
        if ($period === 'morning') {
            $lines = collect($s['by_doctor'])->map(fn ($d) => "• {$d['name']}: {$d['total']} booked")->implode("\n");

            return "☀️ *Good morning — {$tenant->name}*\n\nToday's bookings: *{$s['appointments']}*\n{$lines}\n\nHave a great day!";
        }

        return "🌙 *Today at {$tenant->name}*\n\n"
            ."✅ Consults done: *{$s['completed']}*\n"
            ."📅 Booked: {$s['appointments']} (WhatsApp {$s['whatsapp_bookings']}, walk-in {$s['walk_ins']})\n"
            ."❌ No-shows: {$s['no_shows']} · Cancelled: {$s['cancelled']}\n"
            .'💰 Online collections: ₹'.number_format($s['collections'])."\n"
            ."💬 Chats: {$s['chats']} · Waiting for staff: {$s['needs_human']}\n"
            ."🆕 New patients: {$s['new_patients']}";
    }
}
