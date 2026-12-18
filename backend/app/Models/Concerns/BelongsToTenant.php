<?php

namespace App\Models\Concerns;

use App\Models\Tenant;
use App\Support\CurrentTenant;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Strict multi-tenant isolation: every query is filtered by the current tenant,
 * and new rows are stamped with it automatically.
 */
trait BelongsToTenant
{
    public static function bootBelongsToTenant(): void
    {
        static::addGlobalScope('tenant', function (Builder $builder) {
            if ($id = CurrentTenant::id()) {
                $builder->where($builder->getModel()->getTable().'.tenant_id', $id);
            }
        });

        static::creating(function ($model) {
            if (empty($model->tenant_id) && ($id = CurrentTenant::id())) {
                $model->tenant_id = $id;
            }
        });
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }
}
