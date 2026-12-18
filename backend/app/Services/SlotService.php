<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\DoctorLeave;
use App\Models\ScheduleSession;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

/**
 * Works out real availability from doctor sessions, leaves and existing bookings.
 * The AI never invents availability: it can only offer what this service returns.
 */
class SlotService
{
    public function isOnLeave(Doctor $doctor, Carbon $date): bool
    {
        return DoctorLeave::query()
            ->where(fn ($q) => $q->where('doctor_id', $doctor->id)->orWhereNull('doctor_id'))
            ->whereDate('from_date', '<=', $date->toDateString())
            ->whereDate('to_date', '>=', $date->toDateString())
            ->exists();
    }

    /** Sessions with their free capacity for one doctor on one date. */
    public function sessionsFor(Doctor $doctor, Carbon $date, bool $onlineOnly = true): Collection
    {
        if (! $doctor->is_active || $this->isOnLeave($doctor, $date)) {
            return collect();
        }

        $now = now();
        $sessions = ScheduleSession::where('doctor_id', $doctor->id)
            ->where('weekday', $date->dayOfWeek)
            ->orderBy('start_time')
            ->get();

        return $sessions->map(function (ScheduleSession $s) use ($date, $now, $onlineOnly) {
            $start = Carbon::parse($date->toDateString().' '.$s->start_time);
            $end = Carbon::parse($date->toDateString().' '.$s->end_time);

            $booked = Appointment::where('schedule_session_id', $s->id)
                ->whereDate('date', $date->toDateString())
                ->occupying()
                ->get(['slot_time', 'token_no', 'source']);

            if ($s->mode === 'token') {
                $capacity = $s->max_tokens ?? (int) floor($start->diffInMinutes($end) / max(1, $s->slot_minutes));
                $onlineCap = $onlineOnly && $s->online_quota ? min($s->online_quota, $capacity) : $capacity;
                $used = $onlineOnly ? $booked->where('source', '!=', 'walk_in')->count() : $booked->count();
                $left = max(0, $onlineCap - $used);
                if ($end->lte($now)) {
                    $left = 0;
                }

                return [
                    'session_id' => $s->id,
                    'mode' => 'token',
                    'start' => $start->format('H:i'),
                    'end' => $end->format('H:i'),
                    'label' => $start->format('g:i A').' – '.$end->format('g:i A'),
                    'tokens_left' => $left,
                    'next_token' => ((int) $booked->max('token_no')) + 1,
                    'slots' => [],
                ];
            }

            $taken = $booked->pluck('slot_time')->filter()->map(fn ($t) => substr($t, 0, 5))->all();
            $free = [];
            for ($t = $start->copy(); $t->copy()->addMinutes($s->slot_minutes)->lte($end); $t->addMinutes($s->slot_minutes)) {
                if ($t->lte($now->copy()->addMinutes(15))) {
                    continue; // no booking in the past or the next 15 minutes
                }
                if (! in_array($t->format('H:i'), $taken, true)) {
                    $free[] = $t->format('H:i');
                }
            }

            return [
                'session_id' => $s->id,
                'mode' => 'slot',
                'start' => $start->format('H:i'),
                'end' => $end->format('H:i'),
                'label' => $start->format('g:i A').' – '.$end->format('g:i A'),
                'tokens_left' => null,
                'next_token' => null,
                'slots' => $free,
            ];
        })->filter(fn ($s) => $s['mode'] === 'token' ? $s['tokens_left'] > 0 : count($s['slots']) > 0)->values();
    }

    /** Next dates (up to $limit) on which the doctor has any free capacity. */
    public function availableDates(Doctor $doctor, int $windowDays = 14, int $limit = 10): Collection
    {
        $dates = collect();
        $day = today();
        for ($i = 0; $i < $windowDays && $dates->count() < $limit; $i++, $day = $day->copy()->addDay()) {
            $sessions = $this->sessionsFor($doctor, $day);
            if ($sessions->isNotEmpty()) {
                $free = $sessions->sum(fn ($s) => $s['mode'] === 'token' ? $s['tokens_left'] : count($s['slots']));
                $dates->push([
                    'date' => $day->toDateString(),
                    'label' => $i === 0 ? 'Today' : ($i === 1 ? 'Tomorrow' : $day->format('D, d M')),
                    'free' => $free,
                ]);
            }
        }

        return $dates;
    }
}
