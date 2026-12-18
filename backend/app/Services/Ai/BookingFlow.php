<?php

namespace App\Services\Ai;

use App\Models\Appointment;
use App\Models\Contact;
use App\Models\Conversation;
use App\Models\Department;
use App\Models\Doctor;
use App\Models\Patient;
use App\Services\BookingService;
use App\Services\NotificationService;
use App\Services\PaymentService;
use App\Services\QueueService;
use App\Services\SlotService;
use App\Services\WhatsAppService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Deterministic, button-driven conversation flows. These run with or without the LLM,
 * so the patient can always finish a booking even if the AI provider is down.
 *
 * Reply ids:  menu:* | pt:{id} | pt:new | dept:{id} | doc:{id} | date:{Y-m-d}
 *             slot:{sessionId}|{HH:MM} | tok:{sessionId} | appt:{id}:{action} | rebook:{doctorId} | staff
 */
class BookingFlow
{
    public function __construct(
        private WhatsAppService $wa,
        private SlotService $slots,
        private BookingService $booking,
        private QueueService $queue,
        private NotificationService $notify,
        private PaymentService $payments,
    ) {}

    // ------------------------------------------------------------------ entry points

    public function menu(Conversation $c, ?string $greeting = null): void
    {
        $this->reset($c);
        $contact = $c->contact;
        $tenant = $c->tenant;
        $name = $contact->name ? ' '.Str::before($contact->name, ' ') : '';
        $body = $greeting ?? "Hello{$name}! 👋 I'm {$tenant->setting('ai_persona_name')}, the virtual assistant of *{$tenant->name}*.\nHow can I help you today?";

        $this->wa->list($c, $body, 'Choose an option', [
            ['id' => 'menu:book', 'title' => '📅 Book appointment', 'description' => 'See a doctor — pick a time or token'],
            ['id' => 'menu:mine', 'title' => '🗂 My bookings', 'description' => 'View, reschedule or cancel'],
            ['id' => 'menu:status', 'title' => '⏱ Live queue status', 'description' => 'Your token and waiting time'],
            ['id' => 'menu:info', 'title' => 'ℹ️ Timings & address', 'description' => 'Clinic hours, location, fees'],
            ['id' => 'staff', 'title' => '🙋 Talk to staff', 'description' => 'Chat with our reception team'],
        ], 'How can we help?');
    }

    /** Handle a tapped button / list row. Returns false if the id is unknown. */
    public function handleReply(Conversation $c, string $id): bool
    {
        [$kind, $rest] = array_pad(explode(':', $id, 2), 2, null);

        match ($kind) {
            'menu' => match ($rest) {
                'book' => $this->startBooking($c),
                'mine' => $this->myBookings($c),
                'status' => $this->queueStatus($c),
                'info' => $this->clinicInfo($c),
                default => $this->menu($c),
            },
            'pt' => $rest === 'new' ? $this->askName($c) : $this->patientChosen($c, (int) $rest),
            'dept' => $this->departmentChosen($c, (int) $rest),
            'doc' => $this->doctorChosen($c, (int) $rest),
            'date' => $this->dateChosen($c, $rest),
            'slot', 'tok' => $this->slotChosen($c, $kind, $rest),
            'appt' => $this->appointmentAction($c, $rest),
            'rebook' => $this->startBooking($c, doctorId: (int) $rest),
            'staff' => $this->handoff($c, 'requested'),
            default => null,
        };

        return in_array($kind, ['menu', 'pt', 'dept', 'doc', 'date', 'slot', 'tok', 'appt', 'rebook', 'staff'], true);
    }

    /** Free text while the flow is waiting for a typed answer. Returns true if consumed. */
    public function handleTypedInput(Conversation $c, string $text): bool
    {
        $step = $c->state['step'] ?? null;

        if ($step === 'await_name') {
            $name = Str::title(Str::limit(trim(preg_replace('/[^\p{L}\s\.]/u', '', $text)), 60, ''));
            if (mb_strlen($name) < 2) {
                $this->wa->text($c, 'Please type the patient\'s full name.');

                return true;
            }
            $this->put($c, ['step' => 'await_age', 'new_name' => $name]);
            $this->wa->text($c, "Thanks. What is {$name}'s age (in years)?");

            return true;
        }

        if ($step === 'await_age') {
            $age = (int) preg_replace('/\D/', '', $text);
            if ($age < 0 || $age > 120 || $text === '') {
                $this->wa->text($c, 'Please type the age as a number, e.g. 34.');

                return true;
            }
            $patient = Patient::create([
                'tenant_id' => $c->tenant_id,
                'contact_id' => $c->contact_id,
                'name' => $c->state['new_name'],
                'age' => $age,
                'relation' => $c->contact->patients()->exists() ? 'family' : 'self',
            ]);
            if (! $c->contact->name) {
                $c->contact->update(['name' => $patient->name]);
            }
            $this->patientChosen($c, $patient->id);

            return true;
        }

        if ($step === 'await_reason') {
            $this->put($c, ['reason' => Str::limit($text, 300)]);
            $this->chooseDepartmentOrDoctor($c, $text);

            return true;
        }

        return false;
    }

    // ------------------------------------------------------------------ booking

    public function startBooking(Conversation $c, ?int $doctorId = null, ?string $reason = null): void
    {
        $this->put($c, ['step' => 'choose_patient', 'flow' => 'book', 'doctor_id' => $doctorId, 'reason' => $reason, 'reschedule_id' => null]);
        $patients = $c->contact->patients()->orderBy('id')->take(8)->get();

        if ($patients->isEmpty()) {
            $this->wa->text($c, 'Let\'s book your appointment. 📝 What is the patient\'s full name?');
            $this->put($c, ['step' => 'await_name']);

            return;
        }

        $rows = $patients->map(fn ($p) => [
            'id' => "pt:{$p->id}",
            'title' => $p->name,
            'description' => trim(($p->relation !== 'self' ? ucfirst($p->relation).' · ' : '').($p->age ? "{$p->age} yrs" : '')),
        ])->push(['id' => 'pt:new', 'title' => '➕ Someone else', 'description' => 'Add a family member'])->all();

        $this->wa->list($c, 'Who is the appointment for?', 'Select patient', $rows, 'Patients on this number');
    }

    private function askName(Conversation $c): void
    {
        $this->put($c, ['step' => 'await_name']);
        $this->wa->text($c, 'Please type the patient\'s full name.');
    }

    private function patientChosen(Conversation $c, int $patientId): void
    {
        $patient = Patient::where('contact_id', $c->contact_id)->find($patientId);
        if (! $patient) {
            $this->startBooking($c);

            return;
        }
        $this->put($c, ['patient_id' => $patient->id]);

        if ($doctorId = $c->state['doctor_id'] ?? null) {
            $this->doctorChosen($c, $doctorId);

            return;
        }
        if (! empty($c->state['reason'])) {
            $this->chooseDepartmentOrDoctor($c, $c->state['reason']);

            return;
        }

        // Follow-up shortcut: last doctor within follow-up validity.
        $last = Appointment::where('patient_id', $patient->id)->where('status', 'done')->latest('date')->with('doctor')->first();
        $this->put($c, ['step' => 'await_reason']);
        $hint = $last && $last->date->gte(today()->subDays($last->doctor->followup_days))
            ? "\n\nFor a follow-up with {$last->doctor->name}, just type *follow up*."
            : '';
        $this->wa->text($c, "What is the reason for the visit? (e.g. fever, tooth pain, check-up, child vaccination){$hint}");
    }

    /** Map plain-language reason to a department/doctor. No diagnosis — routing only. */
    private function chooseDepartmentOrDoctor(Conversation $c, string $reason): void
    {
        $r = Str::lower($reason);
        if (Str::contains($r, ['follow up', 'followup', 'follow-up'])) {
            $last = Appointment::where('patient_id', $c->state['patient_id'] ?? 0)->where('status', 'done')->latest('date')->first();
            if ($last) {
                $this->doctorChosen($c, $last->doctor_id);

                return;
            }
        }

        $doctorQuery = Doctor::where('is_active', true);
        $dept = Department::get()->first(function ($d) use ($r) {
            return Str::contains($r, Str::lower($d->name)) || collect($d->keywords ?? [])->contains(fn ($k) => Str::contains($r, Str::lower($k)));
        });
        if ($dept) {
            $doctorQuery->where('department_id', $dept->id);
        }
        $doctors = $doctorQuery->with('department')->orderBy('name')->take(10)->get();
        if ($doctors->isEmpty()) {
            $doctors = Doctor::where('is_active', true)->with('department')->orderBy('name')->take(10)->get();
        }
        if ($doctors->count() === 1) {
            $this->doctorChosen($c, $doctors->first()->id);

            return;
        }

        $this->put($c, ['step' => 'choose_doctor']);
        $this->wa->list($c, $dept ? "These doctors can help with that ({$dept->name}). Please choose:" : 'Please choose a doctor:', 'Choose doctor',
            $doctors->map(fn ($d) => [
                'id' => "doc:{$d->id}",
                'title' => $d->name,
                'description' => trim(($d->speciality ?? $d->department?->name ?? '').($d->fee ? " · ₹{$d->fee}" : '')),
            ])->all(), 'Doctors');
    }

    private function departmentChosen(Conversation $c, int $deptId): void
    {
        $dept = Department::find($deptId);
        $this->chooseDepartmentOrDoctor($c, $dept?->name ?? '');
    }

    public function doctorChosen(Conversation $c, int $doctorId): void
    {
        $doctor = Doctor::where('is_active', true)->find($doctorId);
        if (! $doctor) {
            $this->chooseDepartmentOrDoctor($c, '');

            return;
        }
        if (empty($c->state['patient_id'])) {
            $this->startBooking($c, $doctor->id);

            return;
        }
        $this->put($c, ['doctor_id' => $doctor->id, 'step' => 'choose_date']);
        $dates = $this->slots->availableDates($doctor, (int) $c->tenant->setting('booking_window_days', 14));

        if ($dates->isEmpty()) {
            $this->wa->buttons($c, "Sorry, {$doctor->name} has no free time in the next two weeks.", ['menu:book' => 'Another doctor', 'staff' => 'Talk to staff']);

            return;
        }

        $this->wa->list($c, "📅 Choose a date for *{$doctor->name}*:", 'Choose date',
            $dates->map(fn ($d) => [
                'id' => "date:{$d['date']}",
                'title' => $d['label'],
                'description' => $d['free'].' '.Str::plural('opening', $d['free']),
            ])->all(), 'Available dates');
    }

    private function dateChosen(Conversation $c, string $date): void
    {
        $doctor = Doctor::find($c->state['doctor_id'] ?? 0);
        if (! $doctor) {
            $this->startBooking($c);

            return;
        }
        $day = Carbon::parse($date);
        $this->put($c, ['date' => $day->toDateString(), 'step' => 'choose_slot']);
        $sessions = $this->slots->sessionsFor($doctor, $day);

        $rows = [];
        foreach ($sessions as $s) {
            if ($s['mode'] === 'token') {
                $rows[] = [
                    'id' => "tok:{$s['session_id']}",
                    'title' => Str::limit($s['label'], 24, ''),
                    'description' => "Token system · {$s['tokens_left']} tokens left",
                ];
            } else {
                foreach ($s['slots'] as $time) {
                    $rows[] = [
                        'id' => "slot:{$s['session_id']}|{$time}",
                        'title' => Carbon::parse($time)->format('g:i A'),
                        'description' => $s['label'],
                    ];
                }
            }
        }

        if (! $rows) {
            $this->doctorChosen($c, $doctor->id);

            return;
        }

        // Spread choices across the day when there are more than 10 slots.
        if (count($rows) > 10) {
            $step = count($rows) / 10;
            $rows = array_map(fn ($i) => $rows[(int) floor($i * $step)], range(0, 9));
        }

        $this->wa->list($c, "⏰ {$day->format('D, d M')} — choose a time:", 'Choose time', $rows, 'Openings');
    }

    private function slotChosen(Conversation $c, string $kind, string $value): void
    {
        $state = $c->state;
        $doctor = Doctor::find($state['doctor_id'] ?? 0);
        $patient = Patient::find($state['patient_id'] ?? 0);
        if (! $doctor || ! $patient || empty($state['date'])) {
            $this->startBooking($c);

            return;
        }
        [$sessionId, $time] = array_pad(explode('|', $value), 2, null);
        $tenant = $c->tenant;
        $contact = $c->contact;
        $needsPayment = $doctor->fee > 0 && (
            $tenant->setting('advance_fee_enabled')
            || $contact->no_show_count >= (int) $tenant->setting('no_show_requires_prepay_after', 2)
        );

        try {
            if (! empty($state['reschedule_id']) && ($old = Appointment::find($state['reschedule_id']))) {
                $appt = $this->booking->reschedule($old, Carbon::parse($state['date']), (int) $sessionId, $time);
            } else {
                $appt = $this->booking->book($doctor, $patient, Carbon::parse($state['date']), (int) $sessionId, $time, [
                    'source' => 'whatsapp',
                    'reason' => $state['reason'] ?? null,
                ], hold: $needsPayment);
            }
        } catch (ValidationException) {
            $this->wa->text($c, '😕 That time was just taken. Here are the latest openings:');
            $this->dateChosen($c, $state['date']);

            return;
        }

        $this->reset($c);

        if ($appt->status === 'held') {
            $payment = $this->payments->createLink($appt);
            $this->notify->paymentRequest($appt, $payment->meta['short_url'] ?? '');

            return;
        }

        $this->notify->bookingConfirmed($appt);
    }

    // ------------------------------------------------------------------ manage bookings

    public function myBookings(Conversation $c): void
    {
        $appts = $this->upcoming($c->contact);
        if ($appts->isEmpty()) {
            $this->wa->buttons($c, 'You have no upcoming appointments.', ['menu:book' => 'Book now', 'menu:main' => 'Main menu']);

            return;
        }
        $this->wa->list($c, 'Your upcoming appointments — tap one to manage it:', 'View bookings', $appts->map(fn ($a) => [
            'id' => "appt:{$a->id}:view",
            'title' => Str::limit($a->patient->name, 24, ''),
            'description' => "{$a->doctor->name} · {$a->label()}",
        ])->all(), 'Upcoming');
    }

    public function queueStatus(Conversation $c): void
    {
        $today = $this->upcoming($c->contact)->filter(fn ($a) => $a->date->isToday());
        if ($today->isEmpty()) {
            $this->wa->buttons($c, 'You have no appointment today.', ['menu:mine' => 'My bookings', 'menu:book' => 'Book now']);

            return;
        }
        $lines = $today->map(function ($a) {
            $s = $this->queue->status($a);
            if ($a->status === 'in_consult') {
                return "🩺 {$a->patient->name}: it's your turn now — please go in.";
            }
            $serving = $s['now_serving'] ? "Now serving token {$s['now_serving']}. " : '';

            return "🎟 {$a->patient->name} — Token *{$a->token_no}* with {$a->doctor->name}\n{$serving}{$s['ahead']} ahead · approx. *{$s['eta_minutes']} min*";
        })->implode("\n\n");

        $this->wa->buttons($c, $lines."\n\nWe'll message you when your turn is near.", ['menu:status' => 'Refresh', 'menu:main' => 'Main menu']);
    }

    private function appointmentAction(Conversation $c, string $rest): void
    {
        [$id, $action] = array_pad(explode(':', $rest), 2, 'view');
        $appt = Appointment::with('doctor', 'patient')
            ->whereHas('patient', fn ($q) => $q->where('contact_id', $c->contact_id))
            ->find((int) $id);
        if (! $appt) {
            $this->wa->text($c, 'I could not find that booking.');
            $this->menu($c);

            return;
        }

        $cutoff = (int) $c->tenant->setting('cancel_cutoff_minutes', 60);
        $tooLate = $appt->startsAt()?->lt(now()->addMinutes($cutoff));

        switch ($action) {
            case 'view':
                $this->wa->buttons($c, "🗓 {$appt->patient->name} with {$appt->doctor->name}\n{$appt->label()}\nBooking ID {$appt->booking_code}",
                    ["appt:{$appt->id}:resched" => 'Reschedule', "appt:{$appt->id}:cancel" => 'Cancel', 'menu:main' => 'Main menu']);
                break;
            case 'confirm':
                $appt->update(['status' => $appt->status === 'booked' ? 'confirmed' : $appt->status, 'confirmed_at' => now()]);
                $this->wa->text($c, '👍 Thank you, your visit is confirmed. See you soon!');
                break;
            case 'ok':
                $this->wa->text($c, '🙏 Thank you for your patience.');
                break;
            case 'cancel':
                if ($tooLate) {
                    $this->handoff($c, 'late_change', "It's too close to the appointment to cancel automatically. Our team will help you shortly.");

                    return;
                }
                $this->booking->cancel($appt, 'Cancelled by patient on WhatsApp');
                $this->wa->buttons($c, "❌ Booking {$appt->booking_code} is cancelled.".($appt->payment_status === 'paid' ? ' Your refund has been initiated.' : ''),
                    ["rebook:{$appt->doctor_id}" => 'Book new time', 'menu:main' => 'Main menu']);
                break;
            case 'resched':
                if ($tooLate) {
                    $this->handoff($c, 'late_change', "It's too close to the appointment to change automatically. Our team will help you shortly.");

                    return;
                }
                $this->put($c, ['flow' => 'reschedule', 'reschedule_id' => $appt->id, 'patient_id' => $appt->patient_id]);
                $this->doctorChosen($c, $appt->doctor_id);
                break;
        }
    }

    // ------------------------------------------------------------------ info & handoff

    public function clinicInfo(Conversation $c): void
    {
        $t = $c->tenant;
        $doctors = Doctor::where('is_active', true)->with('sessions')->orderBy('name')->get()->map(function ($d) {
            $days = $d->sessions->groupBy('weekday')->keys()->map(fn ($w) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][$w])->implode(', ');
            $times = $d->sessions->unique(fn ($s) => $s->start_time.$s->end_time)
                ->map(fn ($s) => Carbon::parse($s->start_time)->format('g:i A').'–'.Carbon::parse($s->end_time)->format('g:i A'))->implode(', ');

            return "• *{$d->name}* ({$d->speciality}) — {$days}, {$times}".($d->fee ? " · ₹{$d->fee}" : '');
        })->implode("\n");

        $this->wa->buttons($c, "🏥 *{$t->name}*\n".($t->address ? "📍 {$t->address}\n" : '').($t->maps_url ? "{$t->maps_url}\n" : '').($t->phone ? "📞 {$t->phone}\n" : '')."\n{$doctors}",
            ['menu:book' => 'Book appointment', 'menu:main' => 'Main menu']);
    }

    public function handoff(Conversation $c, string $reason, ?string $message = null): void
    {
        $c->update(['mode' => 'human', 'handoff_reason' => $reason, 'unread_count' => max(1, $c->unread_count)]);
        $hours = $c->tenant->setting('handoff_hours', ['09:00', '21:00']);
        $open = now()->between(Carbon::parse($hours[0]), Carbon::parse($hours[1]));
        $this->wa->text($c, $message ?? ($open
            ? '🙋 Connecting you to our team. A staff member will reply here shortly.'
            : "🙋 Our team is available {$hours[0]}–{$hours[1]}. We've noted your message and will reply first thing."), 'system');
    }

    // ------------------------------------------------------------------ helpers

    private function upcoming(Contact $contact)
    {
        return Appointment::with('doctor', 'patient')
            ->whereHas('patient', fn ($q) => $q->where('contact_id', $contact->id))
            ->whereDate('date', '>=', today()->toDateString())
            ->whereIn('status', ['booked', 'confirmed', 'arrived', 'in_consult'])
            ->orderBy('date')->orderBy('slot_time')->orderBy('token_no')
            ->take(10)->get();
    }

    private function put(Conversation $c, array $values): void
    {
        $c->state = array_merge($c->state ?? [], $values);
        $c->save();
    }

    private function reset(Conversation $c): void
    {
        $c->update(['state' => []]);
    }
}
