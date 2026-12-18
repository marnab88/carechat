<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Global (tenant_id = null) or clinic-specific WhatsApp template. */
class MessageTemplate extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['buttons' => 'array'];
    }
}
