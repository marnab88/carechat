<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\DoctorLeave;
use Illuminate\Support\Carbon;

/** Doctor delay / leave announcements to every affected patient (PRD flow F8). */
class BroadcastService
{
    public function __construct(private NotificationService $notify, private BookingService $booking) {}

    /** @return int number of patients informed */
    public function doctorDelay(Doctor $doctor, int $minutes): int
    {
        $doctor->update(['running_late_min' => $minutes]);
        $affected = Appointment::where('doctor_id', $doctor->id)
            ->whereDate('date', today())
            ->whereIn('status', ['booked', 'confirmed'])
            ->get();

        foreach ($affected as $a) {
            $this->notify->doctorDelay($a, $minutes);
        }

        return $affected->count();
    }

    /** Record leave, cancel affected bookings and offer new times. */
    public function doctorLeave(Doctor $doctor, Carbon $from, Carbon $to, ?string $reason = null): int
    {
        DoctorLeave::create([
            'tenant_id' => $doctor->tenant_id,
            'doctor_id' => $doctor->id,
            'from_date' => $from->toDateString(),
            'to_date' => $to->toDateString(),
            'reason' => $reason,
        ]);

        $affected = Appointment::where('doctor_id', $doctor->id)
            ->whereDate('date', '>=', $from->toDateString())
            ->whereDate('date', '<=', $to->toDateString())
            ->whereIn('status', ['held', 'booked', 'confirmed'])
            ->get();

        foreach ($affected as $a) {
            $this->booking->cancel($a, 'Doctor on leave');
            $this->notify->sessionCancelled($a, $reason);
        }

        return $affected->count();
    }
}
