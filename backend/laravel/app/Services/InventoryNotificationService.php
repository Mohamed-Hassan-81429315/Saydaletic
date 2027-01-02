<?php

namespace App\Services;

use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class InventoryNotificationService
{
    /**
     * @param  array<int, array{medicine_id: int, name: string, quantity: int, minimum_stock: int, unit: string}>  $medicines
     * @return array<int, int>
     */
    public function notifyLowStock(int $pharmacyId, array $medicines): array
    {
        if ($medicines === []) {
            return [];
        }

        $ownerId = DB::table('pharmacies')->where('id', $pharmacyId)->value('owner_id');
        if ($ownerId === null) {
            throw new \RuntimeException("Pharmacy {$pharmacyId} has no owner for its inventory alert.");
        }

        $notificationIds = [];
        foreach ($medicines as $medicine) {
            $body = "Available stock for {$medicine['name']} is {$medicine['quantity']} {$medicine['unit']}, at or below its reorder level of {$medicine['minimum_stock']}.\n"
                ."المتاح من {$medicine['name']} هو {$medicine['quantity']} {$medicine['unit']}، وهو عند حد الطلب أو أقل ({$medicine['minimum_stock']}).\n\n"
                .'Please review stock and plan replenishment. يرجى مراجعة المخزون والتخطيط لإعادة التوريد.';
            $notificationIds[$medicine['medicine_id']] = $this->createAccountNotification(
                (int) $ownerId,
                'Low stock alert | تنبيه انخفاض المخزون',
                $body,
            );
        }

        return $notificationIds;
    }

    /**
     * @return array{low_stock_notified_at: mixed, low_stock_notification_id: int|null}|array{}
     */
    public function syncLowStockAlert(int $pharmacyId, object $medicine, int $availableQuantity, ?int $minimumStock = null): array
    {
        $threshold = $minimumStock ?? (int) $medicine->minimum_stock;
        $notifiedAt = $medicine->low_stock_notified_at;
        $notificationId = $medicine->low_stock_notification_id;

        if ($availableQuantity <= $threshold && $notifiedAt === null) {
            $notificationIds = $this->notifyLowStock($pharmacyId, [[
                'medicine_id' => (int) $medicine->id,
                'name' => (string) $medicine->name,
                'quantity' => $availableQuantity,
                'minimum_stock' => $threshold,
                'unit' => (string) $medicine->unit,
            ]]);

            return [
                'low_stock_notified_at' => now(),
                'low_stock_notification_id' => $notificationIds[(int) $medicine->id],
            ];
        }

        if ($availableQuantity > $threshold && $notifiedAt !== null) {
            if ($notificationId !== null) {
                $this->resolveLowStockAlert(
                    (int) $notificationId,
                    (string) $medicine->name,
                    $availableQuantity,
                    $threshold,
                    (string) $medicine->unit,
                );
            }

            return ['low_stock_notified_at' => null, 'low_stock_notification_id' => null];
        }

        return [];
    }

    private function resolveLowStockAlert(int $notificationId, string $name, int $quantity, int $minimumStock, string $unit): void
    {
        DB::table('account_notifications')->where('id', $notificationId)->where('status', '!=', 'deleted')->update([
            'title' => 'Stock restored | تمت استعادة المخزون',
            'body' => "{$name} is now above its reorder level: {$quantity} {$unit} available (reorder level: {$minimumStock}).\n"
                ."عاد مخزون {$name} إلى مستوى أعلى من حد الطلب: المتاح {$quantity} {$unit} (حد الطلب: {$minimumStock}).",
            'updated_at' => now(),
        ]);
    }

    /**
     * @return array{notification_sent: bool, medicine_count: int, already_notified: bool}
     */
    public function notifyExpiringMedicines(int $pharmacyId): array
    {
        return DB::transaction(function () use ($pharmacyId): array {
            $pharmacy = DB::table('pharmacies')->where('id', $pharmacyId)->lockForUpdate()->first(['owner_id']);
            if ($pharmacy === null) {
                return ['notification_sent' => false, 'medicine_count' => 0, 'already_notified' => false];
            }

            $today = today();
            $medicines = DB::table('pharmacy_medicines')
                ->where('pharmacy_id', $pharmacyId)
                ->where('quantity', '>', 0)
                ->whereNotNull('expiration_date')
                ->whereDate('expiration_date', '>=', $today)
                ->whereDate('expiration_date', '<=', $today->copy()->addMonths(3))
                ->orderBy('expiration_date')
                ->orderBy('name')
                ->get(['name', 'quantity', 'unit', 'expiration_date']);

            if ($medicines->isEmpty()) {
                return ['notification_sent' => false, 'medicine_count' => 0, 'already_notified' => false];
            }

            $runDate = $today->toDateString();
            $inserted = DB::table('expiration_notification_runs')->insertOrIgnore([
                'pharmacy_id' => $pharmacyId,
                'run_date' => $runDate,
                'created_at' => now(),
            ]);
            if ($inserted === 0) {
                return [
                    'notification_sent' => false,
                    'medicine_count' => $medicines->count(),
                    'already_notified' => true,
                ];
            }

            $lines = $medicines->map(function (object $medicine): string {
                $expiryDate = Carbon::parse($medicine->expiration_date)->format('Y-m-d');

                return sprintf(
                    '• %s — expires %s (%d %s in stock).'."\n  ينتهي في %s — المتاح %d %s.",
                    $medicine->name,
                    $expiryDate,
                    $medicine->quantity,
                    $medicine->unit,
                    $expiryDate,
                    $medicine->quantity,
                    $medicine->unit,
                );
            })->all();
            $body = "These in-stock medicines are due to expire within the next three months:\n"
                .implode("\n", $lines)
                ."\n\nPlease review these batches and plan appropriate action.\nيرجى مراجعة هذه التشغيلات واتخاذ الإجراء المناسب.";

            $this->createAccountNotification(
                (int) $pharmacy->owner_id,
                'Upcoming medicine expiries | أدوية تقترب من انتهاء الصلاحية',
                $body,
            );

            return [
                'notification_sent' => true,
                'medicine_count' => $medicines->count(),
                'already_notified' => false,
            ];
        });
    }

    private function createAccountNotification(int $recipientId, string $title, string $body): int
    {
        $now = now();

        return DB::table('account_notifications')->insertGetId([
            'recipient_id' => $recipientId,
            'sender_id' => null,
            'title' => $title,
            'body' => $body,
            'email_sent_at' => null,
            'read_at' => null,
            'created_at' => $now,
            'updated_at' => $now,
        ]);
    }
}
