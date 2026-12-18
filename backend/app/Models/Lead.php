<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** A clinic that asked for a CareChat demo or trial (not tenant data). */
class Lead extends Model
{
    protected $guarded = ['id'];
}
