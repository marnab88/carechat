<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\KbArticle;
use App\Models\Tenant;
use App\Models\User;
use App\Support\CurrentTenant;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SettingsController extends Controller
{
    public function show()
    {
        $t = CurrentTenant::get();

        return [
            'clinic' => $t->only(['id', 'name', 'type', 'phone', 'email', 'address', 'maps_url', 'languages', 'plan', 'trial_ends_at']),
            'whatsapp' => [
                'connected' => (bool) $t->wa_phone_number_id,
                'display_number' => $t->wa_display_number,
                'waba_id' => $t->waba_id,
            ],
            'settings' => array_merge(Tenant::DEFAULT_SETTINGS, $t->settings ?? []),
            'departments' => Department::orderBy('name')->get(),
            'kb' => KbArticle::orderBy('category')->get(),
            'staff' => User::where('tenant_id', $t->id)->get(['id', 'name', 'email', 'phone', 'role', 'last_login_at']),
        ];
    }

    public function update(Request $request)
    {
        $t = CurrentTenant::get();
        $data = $request->validate([
            'clinic.name' => ['sometimes', 'string', 'max:120'],
            'clinic.phone' => ['sometimes', 'nullable', 'string', 'max:20'],
            'clinic.email' => ['sometimes', 'nullable', 'email'],
            'clinic.address' => ['sometimes', 'nullable', 'string', 'max:500'],
            'clinic.maps_url' => ['sometimes', 'nullable', 'url'],
            'clinic.languages' => ['sometimes', 'array'],
            'settings' => ['sometimes', 'array'],
            'settings.advance_fee_enabled' => ['sometimes', 'boolean'],
            'settings.advance_fee_amount' => ['sometimes', 'integer', 'min:0'],
            'settings.reminder_hours_before' => ['sometimes', 'integer', 'min:1', 'max:72'],
            'settings.owner_numbers' => ['sometimes', 'array'],
            'settings.ai_persona_name' => ['sometimes', 'string', 'max:30'],
        ]);

        if (isset($data['clinic'])) {
            $t->update($data['clinic']);
        }
        if (isset($data['settings'])) {
            $allowed = array_intersect_key($data['settings'], Tenant::DEFAULT_SETTINGS);
            $t->update(['settings' => array_merge($t->settings ?? [], $allowed)]);
        }

        return $this->show();
    }

    /** Store WhatsApp Cloud API credentials returned by Meta Embedded Signup. */
    public function connectWhatsApp(Request $request)
    {
        $data = $request->validate([
            'waba_id' => ['required', 'string'],
            'phone_number_id' => ['required', 'string', Rule::unique('tenants', 'wa_phone_number_id')->ignore(CurrentTenant::id())],
            'display_number' => ['nullable', 'string'],
            'access_token' => ['required', 'string'],
        ]);
        CurrentTenant::get()->update([
            'waba_id' => $data['waba_id'],
            'wa_phone_number_id' => $data['phone_number_id'],
            'wa_display_number' => $data['display_number'] ?? null,
            'wa_access_token' => $data['access_token'],
        ]);

        return ['connected' => true];
    }

    public function saveKb(Request $request)
    {
        $data = $request->validate([
            'id' => ['nullable', 'integer'],
            'question' => ['required', 'string', 'max:255'],
            'answer' => ['required', 'string', 'max:3000'],
            'category' => ['nullable', 'string', 'max:60'],
        ]);
        $article = KbArticle::updateOrCreate(['id' => $data['id'] ?? null], $data);

        return response()->json($article, 201);
    }

    public function deleteKb(KbArticle $article)
    {
        $article->delete();

        return ['ok' => true];
    }

    public function saveStaff(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:20'],
            'role' => ['required', Rule::in(['admin', 'reception', 'doctor', 'accounts'])],
            'doctor_id' => ['nullable', 'integer'],
            'password' => ['required', 'string', 'min:8'],
        ]);
        $user = User::create(array_merge($data, ['tenant_id' => CurrentTenant::id(), 'email' => strtolower($data['email'])]));

        return response()->json($user, 201);
    }

    public function deleteStaff(User $user)
    {
        abort_if($user->tenant_id !== CurrentTenant::id() || $user->role === 'owner', 404);
        $user->tokens()->delete();
        $user->delete();

        return ['ok' => true];
    }

    /** Marks the set-up wizard as finished. */
    public function completeOnboarding()
    {
        CurrentTenant::get()->update(['onboarded_at' => now()]);

        return ['ok' => true];
    }
}
