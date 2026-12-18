<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\Contact;
use App\Models\Conversation;
use App\Models\Doctor;
use App\Models\Message;
use App\Models\Patient;
use App\Models\ScheduleSession;
use App\Models\Tenant;
use App\Models\User;
use App\Services\Ai\RedFlagDetector;
use App\Services\BookingService;
use App\Services\QueueService;
use App\Support\CurrentTenant;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class ClinicFlowTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenant;

    private Doctor $doctor;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow(Carbon::parse('next monday 08:00', 'Asia/Kolkata'));
        $this->tenant = Tenant::create(['name' => 'Test Clinic', 'slug' => 'test', 'wa_phone_number_id' => 'PHONE1']);
        CurrentTenant::set($this->tenant);
        $this->doctor = Doctor::create(['name' => 'Dr. Test', 'fee' => 500]);
        ScheduleSession::create(['doctor_id' => $this->doctor->id, 'weekday' => 1, 'start_time' => '10:00', 'end_time' => '11:00', 'mode' => 'slot', 'slot_minutes' => 10]);
        ScheduleSession::create(['doctor_id' => $this->doctor->id, 'weekday' => 1, 'start_time' => '17:00', 'end_time' => '18:00', 'mode' => 'token', 'max_tokens' => 2]);
    }

    public function test_slot_cannot_be_double_booked(): void
    {
        $booking = app(BookingService::class);
        $p1 = Patient::create(['name' => 'A']);
        $p2 = Patient::create(['name' => 'B']);
        $session = ScheduleSession::where('mode', 'slot')->first();

        $booking->book($this->doctor, $p1, today(), $session->id, '10:00');

        $this->expectException(ValidationException::class);
        $booking->book($this->doctor, $p2, today(), $session->id, '10:00');
    }

    public function test_token_session_respects_capacity_and_numbers_tokens(): void
    {
        $booking = app(BookingService::class);
        $session = ScheduleSession::where('mode', 'token')->first();
        $a = $booking->book($this->doctor, Patient::create(['name' => 'A']), today(), $session->id);
        $b = $booking->book($this->doctor, Patient::create(['name' => 'B']), today(), $session->id);
        $this->assertSame([1, 2], [$a->token_no, $b->token_no]);

        $this->expectException(ValidationException::class);
        $booking->book($this->doctor, Patient::create(['name' => 'C']), today(), $session->id);
    }

    public function test_queue_call_next_and_eta(): void
    {
        $booking = app(BookingService::class);
        $queue = app(QueueService::class);
        $session = ScheduleSession::where('mode', 'slot')->first();
        $appts = collect(['A', 'B', 'C'])->map(fn ($n, $i) => $booking->book($this->doctor, Patient::create(['name' => $n]), today(), $session->id, '10:'.($i + 1).'0'));

        $queue->arrive($appts[0]);
        $queue->arrive($appts[1]);
        $called = $queue->callNext($this->doctor);
        $this->assertSame($appts[0]->id, $called->id);

        $status = $queue->status($appts[2]->fresh());
        $this->assertSame(1, $status['ahead']);           // B (arrived) is ahead of C
        $this->assertSame(2 * $this->doctor->avg_consult_min, $status['eta_minutes']); // A in consult + B
    }

    public function test_tenant_isolation_on_api(): void
    {
        $other = Tenant::create(['name' => 'Other', 'slug' => 'other']);
        $otherAppt = CurrentTenant::run($other, function () {
            $d = Doctor::create(['name' => 'Dr. Other']);
            $s = ScheduleSession::create(['doctor_id' => $d->id, 'weekday' => 1, 'start_time' => '10:00', 'end_time' => '11:00']);

            return app(BookingService::class)->book($d, Patient::create(['name' => 'X']), today(), $s->id, '10:00');
        });
        CurrentTenant::set(null);

        $user = User::create(['tenant_id' => $this->tenant->id, 'name' => 'R', 'email' => 'r@test.in', 'role' => 'reception', 'password' => 'secret123']);
        $this->actingAs($user, 'sanctum')->getJson("/api/appointments/{$otherAppt->id}")->assertNotFound();
    }

    public function test_whatsapp_webhook_asks_consent_then_shows_menu(): void
    {
        CurrentTenant::set(null);
        $payload = fn ($id, $msg) => ['entry' => [['changes' => [['value' => [
            'metadata' => ['phone_number_id' => 'PHONE1'],
            'contacts' => [['wa_id' => '919999999999', 'profile' => ['name' => 'Ravi']]],
            'messages' => [array_merge(['id' => $id, 'from' => '919999999999'], $msg)],
        ]]]]]];

        $this->postJson('/api/webhooks/whatsapp', $payload('m1', ['type' => 'text', 'text' => ['body' => 'hi']]))->assertOk();
        $this->postJson('/api/webhooks/whatsapp', $payload('m2', ['type' => 'interactive', 'interactive' => ['type' => 'button_reply', 'button_reply' => ['id' => 'consent:yes', 'title' => 'I agree']]]))->assertOk();

        CurrentTenant::set($this->tenant);
        $contact = Contact::where('phone', '919999999999')->first();
        $this->assertSame('opted_in', $contact->opt_in_status);
        $conv = Conversation::where('contact_id', $contact->id)->first();
        $this->assertGreaterThanOrEqual(2, Message::where('conversation_id', $conv->id)->where('direction', 'out')->count());
    }

    public function test_red_flags_detected_without_false_positives(): void
    {
        $d = new RedFlagDetector;
        $this->assertSame('emergency', $d->check('my father has chest pain')['type']);
        $this->assertSame('emergency', $d->check('papa behosh ho gaye')['type']);
        $this->assertNull($d->check('what are the benefits of the health package?'));
        $this->assertNull($d->check('I want appointment for tooth pain'));
    }
}
