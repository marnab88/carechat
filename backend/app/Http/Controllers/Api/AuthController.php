<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /** Sign up: creates the clinic (tenant, 14-day trial) and its owner account. */
    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160', 'unique:users,email'],
            'phone' => ['required', 'string', 'max:20'],
            'password' => ['required', Password::min(8)->letters()->numbers()],
            'clinic' => ['required', 'string', 'max:160'],
            'type' => ['required', 'string', 'max:40'],
            'city' => ['required', 'string', 'max:80'],
        ]);

        $user = DB::transaction(function () use ($data) {
            $tenant = Tenant::create([
                'name' => $data['clinic'],
                'slug' => Str::slug($data['clinic']).'-'.Str::lower(Str::random(5)),
                'type' => $data['type'],
                'city' => $data['city'],
                'phone' => $data['phone'],
                'email' => strtolower($data['email']),
                'plan' => 'trial',
                'trial_ends_at' => now()->addDays(14),
                'languages' => ['en', 'hi'],
            ]);

            return User::create([
                'tenant_id' => $tenant->id,
                'name' => $data['name'],
                'email' => strtolower($data['email']),
                'phone' => $data['phone'],
                'role' => 'owner',
                'password' => $data['password'],
                'last_login_at' => now(),
            ]);
        });

        $token = $user->createToken('web', [$user->role])->plainTextToken;

        return response()->json(['token' => $token, 'user' => $this->present($user->load('tenant'))], 201);
    }

    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'device' => ['nullable', 'string', 'max:60'],
        ]);

        $key = 'login:'.strtolower($data['email']).'|'.$request->ip();
        if (RateLimiter::tooManyAttempts($key, 5)) {
            throw ValidationException::withMessages(['email' => 'Too many attempts. Try again in a minute.']);
        }

        $user = User::with('tenant')->where('email', strtolower($data['email']))->first();
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            RateLimiter::hit($key, 60);
            throw ValidationException::withMessages(['email' => 'These credentials do not match our records.']);
        }
        RateLimiter::clear($key);

        $user->update(['last_login_at' => now()]);
        $token = $user->createToken($data['device'] ?? 'web', [$user->role])->plainTextToken;

        return response()->json(['token' => $token, 'user' => $this->present($user)]);
    }

    /** Emails a 6-digit reset code (valid 15 minutes). Always answers the same way, so emails can't be probed. */
    public function forgotPassword(Request $request)
    {
        $email = strtolower($request->validate(['email' => ['required', 'email']])['email']);
        $key = 'forgot:'.$email;
        if (RateLimiter::tooManyAttempts($key, 3)) {
            throw ValidationException::withMessages(['email' => 'Too many requests. Try again in a few minutes.']);
        }
        RateLimiter::hit($key, 300);

        if (User::where('email', $email)->exists()) {
            $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
            DB::table('password_reset_tokens')->updateOrInsert(['email' => $email], ['token' => Hash::make($code), 'created_at' => now()]);
            try {
                Mail::raw("Your CareChat password reset code is {$code}. It expires in 15 minutes. If you didn't ask for this, you can ignore this email.",
                    fn ($m) => $m->to($email)->subject('Your CareChat reset code'));
            } catch (\Throwable $e) {
                Log::error('Reset email failed: '.$e->getMessage());
            }
        }

        return response()->json(['ok' => true, 'message' => 'If an account exists for this email, a code has been sent.']);
    }

    public function resetPassword(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'code' => ['required', 'digits:6'],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ]);
        $email = strtolower($data['email']);
        $row = DB::table('password_reset_tokens')->where('email', $email)->first();

        if (! $row || now()->diffInMinutes($row->created_at, true) > 15 || ! Hash::check($data['code'], $row->token)) {
            throw ValidationException::withMessages(['code' => 'This code is wrong or has expired. Request a new one.']);
        }

        $user = User::where('email', $email)->firstOrFail();
        $user->update(['password' => $data['password']]);
        $user->tokens()->delete(); // sign out everywhere
        DB::table('password_reset_tokens')->where('email', $email)->delete();

        return response()->json(['ok' => true]);
    }

    public function me(Request $request)
    {
        return response()->json(['user' => $this->present($request->user()->load('tenant'))]);
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160', 'unique:users,email,'.$user->id],
            'phone' => ['nullable', 'string', 'max:20'],
        ]);
        $user->update(array_merge($data, ['email' => strtolower($data['email'])]));

        return response()->json(['user' => $this->present($user->load('tenant'))]);
    }

    public function changePassword(Request $request)
    {
        $data = $request->validate([
            'current_password' => ['required', 'current_password:sanctum'],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ], ['current_password.current_password' => 'Your current password is not correct.']);

        $user = $request->user();
        $user->update(['password' => $data['password']]);
        $user->tokens()->where('id', '!=', $user->currentAccessToken()?->id)->delete();

        return response()->json(['ok' => true]);
    }

    /** Owners delete the whole clinic; anyone else removes only their own login. */
    public function deleteAccount(Request $request)
    {
        $request->validate(['password' => ['required', 'current_password:sanctum']], ['password.current_password' => 'Password is not correct.']);
        $user = $request->user();

        DB::transaction(function () use ($user) {
            $user->tokens()->delete();
            if ($user->role === 'owner' && $user->tenant) {
                $user->tenant->delete(); // cascades to all clinic data and staff
            } else {
                $user->delete();
            }
        });

        return response()->json(['ok' => true]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['ok' => true]);
    }

    private function present(User $user): array
    {
        $t = $user->tenant;

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'role' => $user->role,
            'doctor_id' => $user->doctor_id,
            'created_at' => $user->created_at,
            'tenant' => $t ? [
                'id' => $t->id,
                'name' => $t->name,
                'slug' => $t->slug,
                'type' => $t->type,
                'plan' => $t->plan,
                'city' => $t->city,
                'wa_display_number' => $t->wa_display_number,
                'trial_ends_at' => $t->trial_ends_at,
                'onboarded' => (bool) $t->onboarded_at,
            ] : null,
        ];
    }
}
