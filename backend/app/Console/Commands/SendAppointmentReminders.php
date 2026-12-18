<?php

namespace App\Console\Commands;

use App\Models\Appointment;
use App\Models\Tenant;
use App\Services\NotificationService;
use App\Support\CurrentTenant;
use Illuminate\Console\Command;

/** Confirm-to-keep reminders (24 h) and the second nudge (2 h) — PRD flow F5. */
class SendAppointmentReminders extends Command
{
    protected $signature = 'appointments:remind';

    protected $description = 'Send WhatsApp reminders for upcoming appointments';

    public function handle(NotificationService $notify): int
    {
        $sent = 0;
        Tenant::where('status', 'active')->each(function (Tenant $tenant) use ($notify, &$sent) {
            CurrentTenant::run($tenant, function () use ($tenant, $notify, &$sent) {
                $first = (int) $tenant->setting('reminder_hours_before', 24);
                $second = (int) $tenant->setting('second_nudge_hours_before', 2);

                $upcoming = Appointment::with('session', 'patient.contact', 'doctor')
                    ->whereIn('status', ['booked', 'confirmed'])
                    ->whereDate('date', '>=', today())
                    ->whereDate('date', '<=', today()->addDays(2))
                    ->get();

                foreach ($upcoming as $a) {
                    $start = $a->startsAt();
                    if (! $start || $start->isPast()) {
                        continue;
                    }
                    $hours = now()->diffInMinutes($start) / 60;

                    if (! $a->reminder_24h_sent_at && $hours <= $first && $hours > $second) {
                        $notify->reminder($a);
                        $a->update(['reminder_24h_sent_at' => now()]);
                        $sent++;
                    } elseif (! $a->reminder_2h_sent_at && $a->status === 'booked' && $hours <= $second) {
                        $notify->reminder($a);
                        $a->update(['reminder_2h_sent_at' => now()]);
                        $sent++;
                    }
                }
            });
        });

        $this->info("Reminders sent: {$sent}");

        return self::SUCCESS;
    }
}
