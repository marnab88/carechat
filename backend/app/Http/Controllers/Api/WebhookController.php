<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\ProcessWhatsAppWebhook;
use App\Models\Payment;
use App\Models\Tenant;
use App\Services\PaymentService;
use App\Support\CurrentTenant;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class WebhookController extends Controller
{
    /** Meta verification handshake (GET). */
    public function verify(Request $request)
    {
        if ($request->query('hub_mode') === 'subscribe'
            && hash_equals((string) config('services.whatsapp.verify_token'), (string) $request->query('hub_verify_token'))) {
            return response((string) $request->query('hub_challenge'), 200);
        }

        return response('Forbidden', 403);
    }

    /** Inbound messages and statuses (POST). Answer 200 fast; process on the queue. */
    public function receive(Request $request)
    {
        $secret = config('services.whatsapp.app_secret');
        if ($secret) {
            $expected = 'sha256='.hash_hmac('sha256', $request->getContent(), $secret);
            if (! hash_equals($expected, (string) $request->header('X-Hub-Signature-256'))) {
                Log::warning('WhatsApp webhook signature mismatch');

                return response('Invalid signature', 401);
            }
        }

        ProcessWhatsAppWebhook::dispatch($request->all());

        return response()->json(['ok' => true]);
    }

    public function razorpay(Request $request, PaymentService $payments)
    {
        if (! $payments->verifyWebhook($request->getContent(), $request->header('X-Razorpay-Signature'))) {
            return response('Invalid signature', 401);
        }

        $event = $request->input('event');
        if (in_array($event, ['payment_link.paid', 'order.paid'], true)) {
            $notes = $request->input('payload.payment.entity.notes', []);
            $tenant = Tenant::find($notes['tenant_id'] ?? 0);
            if ($tenant) {
                CurrentTenant::run($tenant, function () use ($notes, $request, $payments) {
                    $payment = Payment::find($notes['payment_id'] ?? 0);
                    if ($payment && $payment->status !== 'paid') {
                        $payments->markPaid(
                            $payment,
                            $request->input('payload.payment.entity.id'),
                            $request->input('payload.payment.entity.method'),
                        );
                    }
                });
            }
        }

        return response()->json(['ok' => true]);
    }
}
