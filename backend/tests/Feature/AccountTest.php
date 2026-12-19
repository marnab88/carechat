<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\CurrentTenant;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class AccountTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        CurrentTenant::set(null);
    }

    private function signup(): array
    {
        return $this->postJson('/api/auth/register', [
            'name' => 'Dr. Sameer Kar', 'email' => 'sameer@kareye.in', 'phone' => '9876543210',
            'password' => 'Clinic123', 'clinic' => 'Kar Eye Care', 'type' => 'clinic', 'city' => 'Cuttack',
        ])->assertCreated()->json();
    }

    public function test_signup_creates_clinic_and_owner_on_trial(): void
    {
        $res = $this->signup();
        $this->assertSame('owner', $res['user']['role']);
        $this->assertSame('Kar Eye Care', $res['user']['tenant']['name']);
        $this->assertFalse($res['user']['tenant']['onboarded']);

        $this->withToken($res['token'])->postJson('/api/onboarding/complete')->assertOk();
        $this->withToken($res['token'])->getJson('/api/auth/me')->assertJsonPath('user.tenant.onboarded', true);
    }

    public function test_duplicate_email_is_rejected(): void
    {
        $this->signup();
        $this->postJson('/api/auth/register', [
            'name' => 'X', 'email' => 'sameer@kareye.in', 'phone' => '9876543210', 'password' => 'Clinic123',
            'clinic' => 'Other', 'type' => 'clinic', 'city' => 'Puri',
        ])->assertJsonValidationErrors('email');
    }

    public function test_forgot_and_reset_password_with_code(): void
    {
        Mail::fake();
        $this->signup();
        $this->postJson('/api/auth/forgot-password', ['email' => 'sameer@kareye.in'])->assertOk();

        // Replace the emailed code with a known one for the test
        DB::table('password_reset_tokens')->where('email', 'sameer@kareye.in')->update(['token' => Hash::make('123456')]);

        $this->postJson('/api/auth/reset-password', ['email' => 'sameer@kareye.in', 'code' => '000000', 'password' => 'NewPass123', 'password_confirmation' => 'NewPass123'])
            ->assertJsonValidationErrors('code');
        $this->postJson('/api/auth/reset-password', ['email' => 'sameer@kareye.in', 'code' => '123456', 'password' => 'NewPass123', 'password_confirmation' => 'NewPass123'])
            ->assertOk();
        $this->postJson('/api/auth/login', ['email' => 'sameer@kareye.in', 'password' => 'NewPass123'])->assertOk();
    }

    public function test_profile_password_and_delete(): void
    {
        $res = $this->signup();
        $t = $res['token'];
        $this->withToken($t)->putJson('/api/auth/profile', ['name' => 'Sameer Kar', 'email' => 'dr@kareye.in', 'phone' => '9000000000'])
            ->assertJsonPath('user.email', 'dr@kareye.in');
        $this->withToken($t)->putJson('/api/auth/password', ['current_password' => 'wrong', 'password' => 'Better123', 'password_confirmation' => 'Better123'])
            ->assertJsonValidationErrors('current_password');
        $this->withToken($t)->putJson('/api/auth/password', ['current_password' => 'Clinic123', 'password' => 'Better123', 'password_confirmation' => 'Better123'])
            ->assertOk();
        $this->withToken($t)->deleteJson('/api/auth/account', ['password' => 'Better123'])->assertOk();
        $this->assertSame(0, User::count());
    }
}
