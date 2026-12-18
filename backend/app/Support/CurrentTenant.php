<?php

namespace App\Support;

use App\Models\Tenant;

/**
 * Holds the tenant (clinic) for the current request or job.
 * Set from the authenticated user (API) or from the WhatsApp phone_number_id (webhooks).
 */
class CurrentTenant
{
    private static ?Tenant $tenant = null;

    public static function set(?Tenant $tenant): void
    {
        self::$tenant = $tenant;
    }

    public static function get(): ?Tenant
    {
        return self::$tenant;
    }

    public static function id(): ?int
    {
        return self::$tenant?->id;
    }

    /** Run a callback scoped to a tenant and restore the previous one afterwards. */
    public static function run(Tenant $tenant, callable $callback): mixed
    {
        $previous = self::$tenant;
        self::$tenant = $tenant;
        try {
            return $callback();
        } finally {
            self::$tenant = $previous;
        }
    }
}
