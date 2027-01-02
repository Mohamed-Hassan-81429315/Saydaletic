<?php

use App\Services\InventoryNotificationService;
use App\Services\PosCartReservationService;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('inventory:notify-expiring', function (InventoryNotificationService $notifications): void {
    $sent = 0;
    foreach (DB::table('pharmacies')->where('status', 'active')->orderBy('id')->pluck('id') as $pharmacyId) {
        if ($notifications->notifyExpiringMedicines((int) $pharmacyId)['notification_sent']) {
            $sent++;
        }
    }

    $this->info("Sent {$sent} medicine-expiry notification(s).");
})->purpose('Notify pharmacists about medicines expiring within three months');

Schedule::command('inventory:notify-expiring')->dailyAt('09:00')->withoutOverlapping();

Artisan::command('inventory:release-expired-pos-carts', function (PosCartReservationService $reservations): void {
    $released = $reservations->releaseExpiredReservations();
    $this->info("Released {$released} expired cart reservation(s).");
})->purpose('Return inventory held by abandoned point-of-sale carts');

Schedule::command('inventory:release-expired-pos-carts')->everyFiveMinutes()->withoutOverlapping();
