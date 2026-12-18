<?php

namespace App\Console\Commands;

use App\Models\Contact;
use App\Models\Tenant;
use App\Services\ReportService;
use App\Services\WhatsAppService;
use App\Support\CurrentTenant;
use Illuminate\Console\Command;

/** Morning / evening WhatsApp brief to the clinic owner (PRD flow F12). */
class SendOwnerBrief extends Command
{
    protected $signature = 'owner:brief {period=evening : morning|evening}';

    protected $description = 'Send the daily WhatsApp summary to clinic owners';

    public function handle(ReportService $reports, WhatsAppService $wa): int
    {
        $period = $this->argument('period');

        Tenant::where('status', 'active')->each(function (Tenant $tenant) use ($reports, $wa, $period) {
            CurrentTenant::run($tenant, function () use ($tenant, $reports, $wa, $period) {
                $text = $reports->ownerBrief($tenant, $period);
                foreach ((array) $tenant->setting('owner_numbers', []) as $phone) {
                    $contact = Contact::firstOrCreate(['phone' => preg_replace('/\D/', '', $phone)], ['name' => 'Owner', 'opt_in_status' => 'opted_in']);
                    $conv = WhatsAppService::conversationFor($contact);
                    $wa->windowOpen($conv)
                        ? $wa->text($conv, $text, 'system')
                        : $wa->template($conv, 'owner_daily_brief', [$tenant->name, $text], preview: $text);
                }
                $this->line("[{$tenant->name}]\n{$text}\n");
            });
        });

        return self::SUCCESS;
    }
}
