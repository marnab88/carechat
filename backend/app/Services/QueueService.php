<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\QueueEvent;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Live OPD queue: arrivals, "call next", position and ETA for each patient.
 */
class QueueService
{
    public function __construct(private NotificationService $notify) {}

    /** Today's board grouped by doctor, in queue order. */
    public function board(?Carbon $date = null): Collection
    {
        $date ??= today();

        return Doctor::where('is_active', true)->orderBy('name')->get()->map(function (Doctor $doctor) use ($date) {
            $appts = $this->ordered($doctor, $date)->load('patient.contact');

            return [
                'doctor' => $doctor->only(['id', 'name', 'speciality', 'color', 'avg_consult_min', 'running_late_min']),
                'current' => $appts->firstWhere('status', 'in_consult'),
                'waiting' => $appts->whereIn('status', Appointment::WAITING)->values(),
                'done' => $appts->where('status', 'done')->count(),
                'no_show' => $appts->where('status', 'no_show')->count(),
                'total' => $appts->whereNotIn('status', ['cancelled', 'held'])->count(),
            ];
        });
    }

    /** Appointments of one doctor/date in the order they will be seen. */
    public function ordered(Doctor $doctor, Carbon $date): Collection
    {
        return Appointment::where('doctor_id', $doctor->id)
            ->whereDate('date', $date->toDateString())
            ->whereNotIn('status', ['cancelled', 'held'])
            ->orderByRaw("CASE WHEN status = 'arrived' THEN 0 ELSE 1 END") // arrived patients first
            ->orderBy('slot_time')
            ->orderBy('token_no')
            ->get();
    }

    public function arrive(Appointment $appointment, ?int $userId = null): Appointment
    {
        if (in_array($appointment->status, ['booked', 'confirmed'], true)) {
            $appointment->update(['status' => 'arrived', 'arrived_at' => now()]);
            $this->log($appointment, 'arrived', $userId);
        }

        return $appointment;
    }

    /** Finish the patient in consultation (if any) and call the next arrived patient. */
    public function callNext(Doctor $doctor, ?int $userId = null): ?Appointment
    {
        $next = DB::transaction(function () use ($doctor, $userId) {
            $current = Appointment::where('doctor_id', $doctor->id)
                ->whereDate('date', today())
                ->where('status', 'in_consult')
                ->first();
            if ($current) {
                $this->complete($current, $userId);
            }

            $next = $this->ordered($doctor, today())->firstWhere('status', 'arrived');
            if ($next) {
                $next->update(['status' => 'in_consult', 'called_at' => now()]);
                $this->log($next, 'called', $userId);
            }

            return $next;
        });

        $this->notifyNearTurn($doctor);

        return $next;
    }

    public function complete(Appointment $appointment, ?int $userId = null): Appointment
    {
        $appointment->update(['status' => 'done', 'completed_at' => now()]);
        $this->log($appointment, 'done', $userId);
        $this->learnConsultTime($appointment->doctor);

        return $appointment;
    }

    public function noShow(Appointment $appointment, ?int $userId = null): Appointment
    {
        $appointment->update(['status' => 'no_show']);
        $this->log($appointment, 'no_show', $userId);
        $appointment->patient?->contact?->increment('no_show_count');

        return $appointment;
    }

    /** Position and estimated wait for one appointment. */
    public function status(Appointment $appointment): array
    {
        $doctor = $appointment->doctor;
        $queue = $this->ordered($doctor, $appointment->date);
        $waiting = $queue->whereIn('status', Appointment::WAITING)->values();
        $index = $waiting->search(fn ($a) => $a->id === $appointment->id);
        $inConsult = $queue->firstWhere('status', 'in_consult');
        $ahead = $index === false ? 0 : $index;
        $eta = ($ahead + ($inConsult ? 1 : 0)) * max(1, $doctor->avg_consult_min) + $doctor->running_late_min;

        return [
            'appointment_id' => $appointment->id,
            'status' => $appointment->status,
            'token_no' => $appointment->token_no,
            'now_serving' => $inConsult?->token_no,
            'ahead' => $ahead,
            'eta_minutes' => $eta,
        ];
    }

    /** Send "please reach now" to patients who are within N of their turn. */
    public function notifyNearTurn(Doctor $doctor): void
    {
        $threshold = (int) $doctor->tenant->setting('near_turn_patients_ahead', 3);
        $waiting = $this->ordered($doctor, today())->whereIn('status', ['booked', 'confirmed'])->values();

        foreach ($waiting->take($threshold) as $appointment) {
            if (! $appointment->near_turn_sent_at) {
                $this->notify->nearTurn($appointment, $this->status($appointment));
                $appointment->update(['near_turn_sent_at' => now()]);
            }
        }
    }

    private function learnConsultTime(Doctor $doctor): void
    {
        $avg = Appointment::where('doctor_id', $doctor->id)
            ->whereNotNull('called_at')->whereNotNull('completed_at')
            ->where('completed_at', '>=', now()->subDays(30))
            ->get(['called_at', 'completed_at'])
            ->map(fn ($a) => $a->called_at->diffInMinutes($a->completed_at))
            ->filter(fn ($m) => $m >= 2 && $m <= 60)
            ->avg();

        if ($avg) {
            $doctor->update(['avg_consult_min' => (int) round($avg)]);
        }
    }

    private function log(Appointment $appointment, string $event, ?int $userId): void
    {
        QueueEvent::create(['appointment_id' => $appointment->id, 'event' => $event, 'user_id' => $userId]);
    }
}
