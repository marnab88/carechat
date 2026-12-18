<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\Conversation;
use App\Models\Document;
use Illuminate\Support\Facades\Storage;

/**
 * Patient-facing transactional messages. Inside the 24-hour window we send rich
 * interactive messages; outside it we fall back to approved utility templates.
 */
class NotificationService
{
    public function __construct(private WhatsAppService $wa) {}

    public function bookingConfirmed(Appointment $a): void
    {
        $c = $this->conv($a);
        if (! $c) {
            return;
        }
        $a->loadMissing('doctor', 'patient', 'tenant');
        $tenant = $a->tenant;
        $body = "✅ *Appointment confirmed*\n\n"
            ."👤 {$a->patient->name}\n"
            ."🩺 {$a->doctor->name}".($a->doctor->speciality ? " ({$a->doctor->speciality})" : '')."\n"
            .'📅 '.$a->label()."\n"
            .($a->fee ? "💳 Fee: ₹{$a->fee}".($a->payment_status === 'paid' ? ' (paid)' : ' (pay at clinic)')."\n" : '')
            ."🔖 Booking ID: {$a->booking_code}\n"
            .($tenant->address ? "\n📍 {$tenant->address}" : '')
            .($tenant->maps_url ? "\n{$tenant->maps_url}" : '')
            ."\n\nReply *STATUS* on the day to see your live queue position.";

        if ($this->wa->windowOpen($c)) {
            $this->wa->buttons($c, $body, [
                "appt:{$a->id}:resched" => 'Reschedule',
                "appt:{$a->id}:cancel" => 'Cancel',
            ]);
        } else {
            $this->wa->template($c, 'booking_confirmed', [
                $a->patient->name, $a->doctor->name, $a->label(), $a->booking_code,
            ], preview: $body);
        }
    }

    public function reminder(Appointment $a): void
    {
        if (! $c = $this->conv($a)) {
            return;
        }
        $a->loadMissing('doctor', 'patient');
        $body = "⏰ Reminder: {$a->patient->name} has an appointment with {$a->doctor->name} on {$a->label()}.\nPlease confirm you are coming.";
        if ($this->wa->windowOpen($c)) {
            $this->wa->buttons($c, $body, [
                "appt:{$a->id}:confirm" => 'Confirm',
                "appt:{$a->id}:resched" => 'Reschedule',
                "appt:{$a->id}:cancel" => 'Cancel',
            ]);
        } else {
            $this->wa->template($c, 'appointment_reminder', [$a->patient->name, $a->doctor->name, $a->label()], preview: $body);
        }
    }

    public function nearTurn(Appointment $a, array $status): void
    {
        if (! $c = $this->conv($a)) {
            return;
        }
        $body = "🚶 Your turn is near! Token *{$a->token_no}* — {$status['ahead']} patient(s) ahead, about {$status['eta_minutes']} min. Please reach the clinic now.";
        $this->wa->windowOpen($c)
            ? $this->wa->text($c, $body, 'system')
            : $this->wa->template($c, 'queue_near_turn', [$a->token_no, $status['ahead'], $status['eta_minutes']], preview: $body);
    }

    public function doctorDelay(Appointment $a, int $minutes): void
    {
        if (! $c = $this->conv($a)) {
            return;
        }
        $a->loadMissing('doctor');
        $body = "🙏 {$a->doctor->name} is running about {$minutes} minutes late today. Your booking ({$a->label()}) is safe — please plan to arrive a little later.";
        if ($this->wa->windowOpen($c)) {
            $this->wa->buttons($c, $body, ["appt:{$a->id}:ok" => 'OK', "appt:{$a->id}:resched" => 'Reschedule']);
        } else {
            $this->wa->template($c, 'doctor_delay', [$a->doctor->name, $minutes, $a->label()], preview: $body);
        }
    }

    public function sessionCancelled(Appointment $a, ?string $reason = null): void
    {
        if (! $c = $this->conv($a)) {
            return;
        }
        $a->loadMissing('doctor');
        $body = "⚠️ Sorry — {$a->doctor->name} is unavailable on {$a->date->format('D, d M')}".($reason ? " ({$reason})" : '').'. Your booking has been cancelled'
            .($a->payment_status === 'paid' ? ' and your payment will be refunded' : '').'. Tap below to pick a new time.';
        if ($this->wa->windowOpen($c)) {
            $this->wa->buttons($c, $body, ["rebook:{$a->doctor_id}" => 'Pick new time', 'staff' => 'Talk to staff']);
        } else {
            $this->wa->template($c, 'session_cancelled', [$a->doctor->name, $a->date->format('D, d M')], preview: $body);
        }
    }

    public function paymentRequest(Appointment $a, string $url): void
    {
        if (! $c = $this->conv($a)) {
            return;
        }
        $minutes = (int) $a->tenant->setting('slot_hold_minutes', 5);
        $this->wa->ctaUrl($c, "Your slot is held for {$minutes} minutes. Pay ₹{$a->fee} by UPI to confirm the booking.", 'Pay now', $url);
    }

    public function documentReady(Document $d): void
    {
        $d->loadMissing('patient.contact');
        $contact = $d->patient->contact;
        if (! $contact) {
            return;
        }
        $c = WhatsAppService::conversationFor($contact);
        $url = Storage::disk('public')->url($d->path);
        $label = ['prescription' => 'prescription', 'report' => 'report', 'bill' => 'bill'][$d->type] ?? 'document';
        if ($this->wa->windowOpen($c)) {
            $this->wa->document($c, $url, ($d->title ?: ucfirst($label)).'.pdf', "📄 Your {$label} for {$d->patient->name}");
        } else {
            $this->wa->template($c, 'document_ready', [$d->patient->name, $label, $url], preview: "📄 Your {$label} is ready: {$url}");
        }
        $d->update(['sent_at' => now()]);
    }

    public function feedbackRequest(Appointment $a): void
    {
        if (! $c = $this->conv($a)) {
            return;
        }
        $this->wa->template($c, 'feedback_request', [$a->patient->name, $a->doctor->name],
            preview: "How was your visit with {$a->doctor->name}? Reply 1–5.");
    }

    public function noShowFollowup(Appointment $a): void
    {
        if (! $c = $this->conv($a)) {
            return;
        }
        $this->wa->template($c, 'missed_appointment', [$a->patient->name, $a->doctor->name],
            preview: "We missed you today, {$a->patient->name}. Reply BOOK to choose a new time.");
    }

    private function conv(Appointment $a): ?Conversation
    {
        $a->loadMissing('patient.contact');
        $contact = $a->patient?->contact;
        if (! $contact || $contact->opt_in_status === 'opted_out') {
            return null;
        }

        return WhatsAppService::conversationFor($contact);
    }
}
