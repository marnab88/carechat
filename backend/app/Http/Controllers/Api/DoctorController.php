<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Doctor;
use App\Models\ScheduleSession;
use App\Services\BroadcastService;
use App\Services\SlotService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class DoctorController extends Controller
{
    public function index()
    {
        return Doctor::with('department:id,name', 'sessions')->orderBy('name')->get();
    }

    public function store(Request $request)
    {
        $doctor = Doctor::create($this->validated($request));
        $this->syncSessions($doctor, $this->sessionsFromRequest($request));

        return response()->json($doctor->load('sessions', 'department'), 201);
    }

    public function show(Doctor $doctor)
    {
        return $doctor->load('department', 'sessions', 'leaves');
    }

    public function update(Request $request, Doctor $doctor)
    {
        $doctor->update($this->validated($request, partial: true));
        if ($request->hasAny(['sessions', 'days'])) {
            $this->syncSessions($doctor, $this->sessionsFromRequest($request));
        }

        return $doctor->load('sessions', 'department');
    }

    public function destroy(Doctor $doctor)
    {
        $doctor->update(['is_active' => false]);

        return response()->json(['ok' => true]);
    }

    /** Available dates and sessions (used by reception for phone/walk-in bookings). */
    public function availability(Request $request, Doctor $doctor, SlotService $slots)
    {
        if ($date = $request->query('date')) {
            return ['date' => $date, 'sessions' => $slots->sessionsFor($doctor, Carbon::parse($date), $request->boolean('online', false))];
        }

        return ['dates' => $slots->availableDates($doctor, 14, 14)];
    }

    /** "Doctor running late" broadcast to every affected patient. */
    public function delay(Request $request, Doctor $doctor, BroadcastService $broadcast)
    {
        $minutes = $request->validate(['minutes' => ['required', 'integer', 'min:0', 'max:240']])['minutes'];

        return ['informed' => $broadcast->doctorDelay($doctor, $minutes)];
    }

    /** Doctor on leave: cancels affected bookings and offers new times. */
    public function leave(Request $request, Doctor $doctor, BroadcastService $broadcast)
    {
        $data = $request->validate([
            'from' => ['required', 'date'],
            'to' => ['required', 'date', 'after_or_equal:from'],
            'reason' => ['nullable', 'string', 'max:120'],
        ]);

        return ['informed' => $broadcast->doctorLeave($doctor, Carbon::parse($data['from']), Carbon::parse($data['to']), $data['reason'] ?? null)];
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'name' => [$req, 'string', 'max:120'],
            'speciality' => ['nullable', 'string', 'max:120'],
            'qualification' => ['nullable', 'string', 'max:120'],
            'department_id' => ['nullable', 'integer', 'exists:departments,id'],
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'phone' => ['nullable', 'string', 'max:20'],
            'fee' => ['sometimes', 'integer', 'min:0'],
            'followup_fee' => ['sometimes', 'integer', 'min:0'],
            'followup_days' => ['sometimes', 'integer', 'min:0', 'max:90'],
            'color' => ['nullable', 'string', 'max:20'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
    }

    /**
     * Accepts either explicit `sessions` or the web app's simple form:
     * days [0-6], morning ["10:00","13:30"]|null, evening [...]|null, mode, slot_minutes.
     */
    private function sessionsFromRequest(Request $request): array
    {
        if ($request->has('sessions')) {
            return $request->input('sessions', []);
        }
        $request->validate([
            'days' => ['required', 'array', 'min:1'],
            'days.*' => ['integer', 'between:0,6'],
            'morning' => ['nullable', 'array', 'size:2'],
            'evening' => ['nullable', 'array', 'size:2'],
            'mode' => ['nullable', 'in:slot,token'],
            'slot_minutes' => ['nullable', 'integer', 'min:5', 'max:60'],
        ]);
        $out = [];
        foreach ($request->input('days') as $day) {
            foreach (['morning', 'evening'] as $part) {
                if ($range = $request->input($part)) {
                    $out[] = [
                        'weekday' => (int) $day, 'start_time' => $range[0], 'end_time' => $range[1],
                        'mode' => $request->input('mode', 'slot'), 'slot_minutes' => (int) $request->input('slot_minutes', 10),
                        'max_tokens' => $request->input('mode') === 'token' ? 30 : null,
                        'online_quota' => $request->input('mode') === 'token' ? 20 : null,
                    ];
                }
            }
        }

        return $out;
    }

    private function syncSessions(Doctor $doctor, array $sessions): void
    {
        DB::transaction(function () use ($doctor, $sessions) {
            ScheduleSession::where('doctor_id', $doctor->id)->delete();
            foreach ($sessions as $s) {
                ScheduleSession::create([
                    'tenant_id' => $doctor->tenant_id,
                    'doctor_id' => $doctor->id,
                    'weekday' => (int) $s['weekday'],
                    'start_time' => $s['start_time'],
                    'end_time' => $s['end_time'],
                    'mode' => in_array($s['mode'] ?? 'slot', ['slot', 'token'], true) ? $s['mode'] : 'slot',
                    'slot_minutes' => (int) ($s['slot_minutes'] ?? 10),
                    'max_tokens' => $s['max_tokens'] ?? null,
                    'online_quota' => $s['online_quota'] ?? null,
                ]);
            }
        });
    }
}
