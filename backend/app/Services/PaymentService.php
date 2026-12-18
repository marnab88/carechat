<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\Payment;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/**
 * Razorpay payment links for advance booking fees (UPI / card).
 * Money settles to the clinic's own Razorpay account; we never hold funds.
 */
class PaymentService
{
    public function createLink(Appointment $a): Payment
    {
        $a->loadMissing('patient.contact', 'doctor', 'tenant');
        $payment = Payment::create([
            'tenant_id' => $a->tenant_id,
            'appointment_id' => $a->id,
            'amount' => $a->fee,
            'status' => 'created',
        ]);

        $keyId = config('services.razorpay.key_id');
        if (! $keyId) {
            // Development: a fake link so the flow can be tested end to end.
            $payment->update(['order_id' => 'test_'.Str::random(10), 'meta' => ['short_url' => config('app.url').'/pay/test/'.$payment->id]]);

            return $payment;
        }

        $res = Http::withBasicAuth($keyId, config('services.razorpay.key_secret'))
            ->post('https://api.razorpay.com/v1/payment_links', [
                'amount' => $a->fee * 100,
                'currency' => 'INR',
                'description' => "Consultation – {$a->doctor->name} – {$a->booking_code}",
                'reference_id' => 'appt_'.$a->id.'_'.$payment->id,
                'expire_by' => now()->addMinutes(20)->timestamp,
                'customer' => ['name' => $a->patient->name, 'contact' => '+'.$a->patient->contact?->phone],
                'notify' => ['sms' => false, 'email' => false],
                'notes' => ['tenant_id' => $a->tenant_id, 'appointment_id' => $a->id, 'payment_id' => $payment->id],
                'upi_link' => false,
            ])->throw()->json();

        $payment->update(['order_id' => $res['id'], 'meta' => ['short_url' => $res['short_url']]]);

        return $payment;
    }

    public function verifyWebhook(string $payload, ?string $signature): bool
    {
        $secret = config('services.razorpay.webhook_secret');
        if (! $secret || ! $signature) {
            return false;
        }

        return hash_equals(hash_hmac('sha256', $payload, $secret), $signature);
    }

    public function markPaid(Payment $payment, ?string $gatewayPaymentId = null, ?string $method = null): void
    {
        $payment->update(['status' => 'paid', 'payment_id' => $gatewayPaymentId, 'method' => $method, 'paid_at' => now()]);
        $appointment = $payment->appointment;
        if ($appointment) {
            $appointment->update(['payment_status' => 'paid']);
            if ($appointment->status === 'held') {
                app(BookingService::class)->confirmHold($appointment);
                app(NotificationService::class)->bookingConfirmed($appointment->fresh());
            }
        }
    }
}
