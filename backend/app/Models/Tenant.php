<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Arr;

class Tenant extends Model
{
    protected $guarded = ['id'];

    protected $hidden = ['wa_access_token'];

    protected function casts(): array
    {
        return [
            'languages' => 'array',
            'settings' => 'array',
            'wa_access_token' => 'encrypted',
            'trial_ends_at' => 'datetime',
            'onboarded_at' => 'datetime',
        ];
    }

    /** Default clinic policies; anything saved in `settings` overrides these. */
    public const DEFAULT_SETTINGS = [
        'advance_fee_enabled' => false,
        'advance_fee_amount' => 100,
        'slot_hold_minutes' => 5,
        'cancel_cutoff_minutes' => 60,
        'reminder_hours_before' => 24,
        'second_nudge_hours_before' => 2,
        'near_turn_patients_ahead' => 3,
        'no_show_requires_prepay_after' => 2,
        'booking_window_days' => 14,
        'owner_numbers' => [],
        'owner_brief_times' => ['08:00', '21:00'],
        'handoff_hours' => ['09:00', '21:00'],
        'review_link' => null,
        'ai_persona_name' => 'Asha',
        'consent_version' => 'v1',
        'privacy_url' => null,
    ];

    public function setting(string $key, mixed $default = null): mixed
    {
        return Arr::get(array_merge(self::DEFAULT_SETTINGS, $this->settings ?? []), $key, $default);
    }

    public function doctors(): HasMany
    {
        return $this->hasMany(Doctor::class);
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }
}
