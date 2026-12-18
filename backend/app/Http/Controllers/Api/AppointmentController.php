<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Contact;
use App\Models\Doctor;
use App\Models\Patient;
use App\Services\BookingService;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class AppointmentController extends Controller
{
    public function index(Request $request)
    {
        $q = Appointment::with('doctor:id,name,color,speciality', 'patient:id,name,age,gender,contact_id', 'patient.contact:id,phone')
            ->whereNot('status', 'held');

        if ($request->filled('date')) {
            $q->whereDate('date', $request->query('date'));
        } elseif ($request->filled('from')) {
            $q->whereDate('date', '>=', $request->query('from'))->whereDate('date', '<=', $request->query('to', $request->query('from')));
        } else {
            $q->whereDate('date', today());
        }
        foreach (['doctor_id', 'status', 'source'] as $f) {
            if ($request->filled($f)) {
                $q->where($f, $request->query($f));
            }
        }
        if ($s = $request->query('search')) {
            $q->where(fn ($w) => $w->where('booking_code', 'ilike', "%{$s}%")
                ->orWhereHas('patient', fn ($p) => $p->where('name', 'ilike', "%{$s}%"))
                ->orWhereHas('patient.contact', fn ($p) => $p->where('phone', 'like', "%{$s}%")));
        }

        return $q->orderBy('date')->orderBy('slot_time')->orderBy('token_no')->paginate($request->integer('per_page', 50));
    }

    /** Reception books for a phone caller or walk-in. Creates the patient if needed. */
    public function store(Request $request, BookingService $booking, NotificationService $notify)
    {
        $data = $request->validate([
            'doctor_id' => ['required', 'integer'],
            'date' => ['required', 'date'],
            'session_id' => ['required', 'integer'],
            'slot_time' => ['nullable', 'date_format:H:i'],
            'patient_id' => ['nullable', 'integer'],
            'name' => ['required_without:patient_id', 'nullable', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:15'],
            'age' => ['nullable', 'integer', 'min:0', 'max:120'],
            'gender' => ['nullable', 'in:male,female,other'],
            'reason' => ['nullable', 'string', 'max:300'],
            'source' => ['nullable', 'in:walk_in,reception,website'],
            'notify' => ['sometimes', 'boolean'],
        ]);

        $doctor = Doctor::findOrFail($data['doctor_id']);
        if (! empty($data['patient_id'])) {
            $patient = Patient::findOrFail($data['patient_id']);
        } else {
            $contact = null;
            if (! empty($data['phone'])) {
                $phone = preg_replace('/\D/', '', $data['phone']);
                $phone = strlen($phone) === 10 ? '91'.$phone : $phone;
                $contact = Contact::firstOrCreate(['phone' => $phone], ['name' => $data['name'], 'source' => 'walk_in']);
            }
            $patient = Patient::create([
                'contact_id' => $contact?->id,
                'name' => $data['name'],
                'age' => $data['age'] ?? null,
                'gender' => $data['gender'] ?? null,
            ]);
        }

        $source = $data['source'] ?? 'reception';
        $appt = $booking->book($doctor, $patient, Carbon::parse($data['date']), $data['session_id'], $data['slot_time'] ?? null, [
            'source' => $source,
            'reason' => $data['reason'] ?? null,
            'status' => $source === 'walk_in' ? 'arrived' : 'booked',
            'arrived_at' => $source === 'walk_in' ? now() : null,
        ]);

        if (($data['notify'] ?? true) && $patient->contact_id && $patient->contact?->opt_in_status === 'opted_in') {
            $notify->bookingConfirmed($appt);
        }

        return response()->json($appt->load('doctor', 'patient'), 201);
    }

    public function show(Appointment $appointment)
    {
        return $appointment->load('doctor', 'patient.contact', 'payments');
    }

    public function update(Request $request, Appointment $appointment)
    {
        $data = $request->validate([
            'reason' => ['sometimes', 'nullable', 'string', 'max:300'],
            'followup_date' => ['sometimes', 'nullable', 'date'],
        ]);
        $appointment->update($data);

        return $appointment;
    }

    public function reschedule(Request $request, Appointment $appointment, BookingService $booking, NotificationService $notify)
    {
        $data = $request->validate([
            'date' => ['required', 'date'],
            'session_id' => ['required', 'integer'],
            'slot_time' => ['nullable', 'date_format:H:i'],
        ]);
        $new = $booking->reschedule($appointment, Carbon::parse($data['date']), $data['session_id'], $data['slot_time'] ?? null);
        $notify->bookingConfirmed($new);

        return $new->load('doctor', 'patient');
    }

    public function cancel(Request $request, Appointment $appointment, BookingService $booking)
    {
        $booking->cancel($appointment, $request->input('reason', 'Cancelled by clinic'));

        return $appointment;
    }
}
