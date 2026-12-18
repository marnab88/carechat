<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\Patient;
use App\Models\ScheduleSession;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class BookingService
{
    public function __construct(private SlotService $slots) {}

    /**
     * Create a booking. When $hold is true the slot is reserved for a few minutes
     * (e.g. while the patient pays) and becomes `booked` after confirmHold().
     */
    public function book(
        Doctor $doctor,
        Patient $patient,
        Carbon $date,
        int $sessionId,
        ?string $slotTime = null,
        array $attrs = [],
        bool $hold = false,
    ): Appointment {
        return DB::transaction(function () use ($doctor, $patient, $date, $sessionId, $slotTime, $attrs, $hold) {
            // Serialise bookings per doctor to prevent double booking.
            Doctor::whereKey($doctor->id)->lockForUpdate()->first();

            $session = ScheduleSession::where('doctor_id', $doctor->id)->findOrFail($sessionId);
            $source = $attrs['source'] ?? 'whatsapp';
            $available = $this->slots->sessionsFor($doctor, $date, $source !== 'walk_in')
                ->firstWhere('session_id', $session->id);

            if ($session->mode === 'slot') {
                $slotTime = $slotTime ? substr($slotTime, 0, 5) : null;
                if (! $available || ! $slotTime || ! in_array($slotTime, $available['slots'], true)) {
                    throw ValidationException::withMessages(['slot' => 'That time is no longer available.']);
                }
            } elseif ($source !== 'walk_in' && (! $available || $available['tokens_left'] < 1)) {
                throw ValidationException::withMessages(['slot' => 'No tokens left in this session.']);
            }

            $tokenNo = (int) Appointment::where('schedule_session_id', $session->id)
                ->whereDate('date', $date->toDateString())
                ->whereNotIn('status', ['cancelled'])
                ->max('token_no') + 1;

            $isFollowup = $this->isFollowup($doctor, $patient);
            $tenant = $doctor->tenant;

            return Appointment::create(array_merge([
                'tenant_id' => $doctor->tenant_id,
                'doctor_id' => $doctor->id,
                'patient_id' => $patient->id,
                'schedule_session_id' => $session->id,
                'date' => $date->toDateString(),
                'slot_time' => $session->mode === 'slot' ? $slotTime : null,
                'token_no' => $tokenNo,
                'visit_type' => $isFollowup ? 'followup' : 'new',
                'fee' => $isFollowup ? $doctor->followup_fee : $doctor->fee,
                'status' => $hold ? 'held' : 'booked',
                'held_until' => $hold ? now()->addMinutes((int) $tenant->setting('slot_hold_minutes', 5)) : null,
                'payment_status' => $hold ? 'pending' : 'none',
            ], $attrs));
        });
    }

    public function confirmHold(Appointment $appointment): Appointment
    {
        if ($appointment->status === 'held') {
            $appointment->update(['status' => 'booked', 'held_until' => null]);
        }

        return $appointment;
    }

    public function reschedule(Appointment $appointment, Carbon $date, int $sessionId, ?string $slotTime = null): Appointment
    {
        return DB::transaction(function () use ($appointment, $date, $sessionId, $slotTime) {
            $new = $this->book(
                $appointment->doctor,
                $appointment->patient,
                $date,
                $sessionId,
                $slotTime,
                [
                    'source' => $appointment->source,
                    'reason' => $appointment->reason,
                    'payment_status' => $appointment->payment_status,
                ],
            );
            $appointment->update([
                'status' => 'cancelled',
                'cancelled_at' => now(),
                'cancel_reason' => 'Rescheduled to '.$new->booking_code,
            ]);

            return $new;
        });
    }

    public function cancel(Appointment $appointment, ?string $reason = null): Appointment
    {
        $appointment->update([
            'status' => 'cancelled',
            'cancelled_at' => now(),
            'cancel_reason' => $reason,
        ]);

        return $appointment;
    }

    /** True when the patient saw this doctor within the doctor's follow-up validity. */
    public function isFollowup(Doctor $doctor, Patient $patient): bool
    {
        return Appointment::where('doctor_id', $doctor->id)
            ->where('patient_id', $patient->id)
            ->where('status', 'done')
            ->whereDate('date', '>=', today()->subDays($doctor->followup_days))
            ->exists();
    }

    public function expireHolds(): int
    {
        return Appointment::withoutGlobalScopes()
            ->where('status', 'held')
            ->where('held_until', '<', now())
            ->update(['status' => 'cancelled', 'cancelled_at' => now(), 'cancel_reason' => 'Hold expired']);
    }
}
