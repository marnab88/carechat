<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Document;
use App\Models\Patient;
use App\Services\NotificationService;
use Illuminate\Http\Request;

class PatientController extends Controller
{
    public function index(Request $request)
    {
        $q = Patient::with('contact:id,phone,opt_in_status,no_show_count')
            ->withCount(['appointments as visits' => fn ($a) => $a->where('status', 'done')])
            ->withMax('appointments as last_visit', 'date');

        if ($s = $request->query('search')) {
            $q->where(fn ($w) => $w->where('name', 'ilike', "%{$s}%")
                ->orWhereHas('contact', fn ($c) => $c->where('phone', 'like', "%{$s}%")));
        }

        return $q->latest()->paginate($request->integer('per_page', 25));
    }

    public function show(Patient $patient)
    {
        return $patient->load([
            'contact',
            'appointments' => fn ($q) => $q->with('doctor:id,name')->latest('date')->limit(20),
            'documents',
        ]);
    }

    public function update(Request $request, Patient $patient)
    {
        $patient->update($request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'age' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:120'],
            'gender' => ['sometimes', 'nullable', 'in:male,female,other'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ]));

        return $patient;
    }

    /** Upload a prescription / report / bill and send it on WhatsApp. */
    public function uploadDocument(Request $request, Patient $patient, NotificationService $notify)
    {
        $data = $request->validate([
            'file' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:10240'],
            'type' => ['required', 'in:prescription,report,bill'],
            'title' => ['nullable', 'string', 'max:120'],
            'appointment_id' => ['nullable', 'integer'],
            'send' => ['sometimes', 'boolean'],
        ]);

        $path = $request->file('file')->store("tenants/{$patient->tenant_id}/documents", 'public');
        $doc = Document::create([
            'patient_id' => $patient->id,
            'appointment_id' => $data['appointment_id'] ?? null,
            'type' => $data['type'],
            'title' => $data['title'] ?? null,
            'path' => $path,
        ]);

        if ($data['send'] ?? true) {
            $notify->documentReady($doc);
        }

        return response()->json($doc->fresh(), 201);
    }

    /** DPDP: erase a patient's personal data on request (keeps anonymised visit counts). */
    public function erase(Patient $patient)
    {
        $patient->update(['name' => 'Erased patient', 'dob' => null, 'age' => null, 'notes' => null, 'abha_id' => null]);
        $patient->documents()->delete();

        return response()->json(['ok' => true]);
    }
}
