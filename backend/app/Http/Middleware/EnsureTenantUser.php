<?php

namespace App\Http\Middleware;

use App\Support\CurrentTenant;
use Closure;
use Illuminate\Http\Request;

/** Scopes every API request to the signed-in user's clinic. */
class EnsureTenantUser
{
    public function handle(Request $request, Closure $next, string ...$roles)
    {
        $user = $request->user();
        if (! $user || ! $user->tenant) {
            abort(403, 'No clinic is linked to this account.');
        }
        if ($user->tenant->status !== 'active') {
            abort(403, 'This clinic account is suspended.');
        }
        if ($roles && ! $user->hasRole(...$roles)) {
            abort(403, 'You do not have permission for this action.');
        }

        CurrentTenant::set($user->tenant);

        return $next($request);
    }
}
