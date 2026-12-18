<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

class Appointment extends Model
{
    use BelongsToTenant;

    /** Statuses that occupy a slot / token. */
    public const ACTIVE = ['held', 'booked', 'confirmed', 'arrived', 'in_consult', 'done'];

    /** Statuses still waiting to be seen today. */
    public const WAITING = ['booked', 'confirmed', 'arrived'];

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'date' => 'date',
            'followup_date' => 'date',
            'held_until' => 'datetime',
            'confirmed_at' => 'datetime',
            'arrived_at' => 'datetime',
            'called_at' => 'datetime',
            'completed_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'reminder_24h_sent_at' => 'datetime',
            'reminder_2h_sent_at' => 'datetime',
            'near_turn_sent_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Appointment $a) {
            $a->booking_code ??= strtoupper(Str::random(3)).random_int(1000, 9999);
        });
    }

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(Doctor::class);
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function session(): BelongsTo
    {
        return $this->belongsTo(ScheduleSession::class, 'schedule_session_id');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function scopeOccupying(Builder $q): Builder
    {
        return $q->where(function ($q) {
            $q->whereIn('status', array_diff(self::ACTIVE, ['held']))
                ->orWhere(fn ($h) => $h->where('status', 'held')->where('held_until', '>', now()));
        });
    }

    /** Start time as a Carbon in the clinic timezone (slot time, or session start for token mode). */
    public function startsAt(): ?Carbon
    {
        $time = $this->slot_time ?? $this->session?->start_time;
        if (! $time) {
            return null;
        }

        return Carbon::parse($this->date->toDateString().' '.$time, config('app.timezone'));
    }

    public function label(): string
    {
        $when = $this->date->format('D, d M');
        $at = $this->slot_time ? ' at '.Carbon::parse($this->slot_time)->format('g:i A') : '';
        $token = $this->token_no ? " · Token {$this->token_no}" : '';

        return "{$when}{$at}{$token}";
    }
}
