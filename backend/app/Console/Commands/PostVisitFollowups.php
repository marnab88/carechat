<?php

namespace App\Console\Commands;

use App\Models\Appointment;
use App\Models\Tenant;
use App\Services\NotificationService;
use App\Support\CurrentTenant;
use Illuminate\Console\Command;

/** Feedback requests, no-show follow-ups and follow-up-due reminders (PRD flows F5, F9). */
class PostVisitFollowups extends Command
{
    protected $signature = 'appointments:post-visit';

    protected $description = 'Send feedback, missed-appointment and follow-up-due messages';

    public function handle(NotificationService $notify): int
    {
        if (now()->hour < 10 || now()->hour > 19) {
            return self::SUCCESS; // only during civil hours
        }

        Tenant::where('status', 'active')->each(function (Tenant $tenant) use ($notify) {
            CurrentTenant::run($tenant, function () use ($notify) {
                // Mark yesterday's unattended bookings as no-shows and follow up once.
                Appointment::whereDate('date', today()->subDay())->whereIn('status', ['booked', 'confirmed'])
                    ->get()->each(function (Appointment $a) use ($notify) {
                        $a->update(['status' => 'no_show']);
                        $a->patient?->contact?->increment('no_show_count');
                        $notify->noShowFollowup($a);
                    });

                // Feedback the day after a completed visit.
                Appointment::with('patient.contact', 'doctor')->whereDate('date', today()->subDay())->where('status', 'done')
                    ->get()->each(fn (Appointment $a) => cache()->add("fb_{$a->id}", 1, now()->addDays(3)) && $notify->feedbackRequest($a));
            });
        });

        return self::SUCCESS;
    }
}
