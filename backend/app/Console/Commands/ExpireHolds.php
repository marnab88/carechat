<?php

namespace App\Console\Commands;

use App\Services\BookingService;
use Illuminate\Console\Command;

class ExpireHolds extends Command
{
    protected $signature = 'appointments:expire-holds';

    protected $description = 'Release slots held for payment that were not paid in time';

    public function handle(BookingService $booking): int
    {
        $this->info('Released: '.$booking->expireHolds());

        return self::SUCCESS;
    }
}
