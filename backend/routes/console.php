<?php

use Illuminate\Support\Facades\Schedule;

// Run `php artisan schedule:work` (dev) or a cron calling `php artisan schedule:run` every minute (prod).
Schedule::command('appointments:expire-holds')->everyMinute()->withoutOverlapping();
Schedule::command('appointments:remind')->everyFiveMinutes()->withoutOverlapping();
Schedule::command('appointments:post-visit')->hourly()->withoutOverlapping();
Schedule::command('owner:brief morning')->dailyAt('08:00');
Schedule::command('owner:brief evening')->dailyAt('21:00');
