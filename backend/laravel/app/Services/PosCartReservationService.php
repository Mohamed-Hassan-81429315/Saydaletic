<?php

namespace App\Services;

use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class PosCartReservationService
{
    private const RESERVATION_MINUTES = 30;

    public function __construct(private readonly InventoryNotificationService $notifications) {}

    public function addItem(int $pharmacyId, int $actorId, string $cartId, string $barcode): array
    {
        return DB::transaction(function () use ($pharmacyId, $actorId, $cartId, $barcode): array {
            $this->lockPharmacy($pharmacyId);
            $this->assertCartOwner($cartId, $pharmacyId, $actorId);
            $this->releaseExpiredLocked($pharmacyId);

            $medicine = DB::table('pharmacy_medicines')
                ->where('pharmacy_id', $pharmacyId)
                ->where('barcode', $barcode)
                ->lockForUpdate()
                ->first();
            abort_if($medicine === null, 404, 'Medicine not found.');
            abort_if($medicine->expiration_date && substr($medicine->expiration_date, 0, 10) < today()->toDateString(), 422, "{$medicine->name} is expired.");
            abort_if((int) $medicine->quantity < 1, 422, "No stock remains for {$medicine->name}.");

            $reservation = DB::table('pos_cart_reservations')
                ->where('cart_id', $cartId)
                ->where('pharmacy_id', $pharmacyId)
                ->where('medicine_id', $medicine->id)
                ->lockForUpdate()
                ->first();
            $now = now();
            if ($reservation === null) {
                DB::table('pos_cart_reservations')->insert([
                    'pharmacy_id' => $pharmacyId,
                    'actor_id' => $actorId,
                    'cart_id' => $cartId,
                    'medicine_id' => $medicine->id,
                    'quantity' => 1,
                    'expires_at' => $now->copy()->addMinutes(self::RESERVATION_MINUTES),
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            } else {
                abort_if((int) $reservation->actor_id !== $actorId, 403, 'This cart belongs to another user.');
                DB::table('pos_cart_reservations')->where('id', $reservation->id)->update([
                    'quantity' => (int) $reservation->quantity + 1,
                    'expires_at' => $now->copy()->addMinutes(self::RESERVATION_MINUTES),
                    'updated_at' => $now,
                ]);
            }
            $newStock = (int) $medicine->quantity - 1;
            DB::table('pharmacy_medicines')->where('id', $medicine->id)->update([
                'quantity' => $newStock,
                'updated_at' => $now,
            ] + $this->notifications->syncLowStockAlert($pharmacyId, $medicine, $newStock));
            $this->touchCart($cartId, $pharmacyId, $actorId, $now);

            return $this->itemState($pharmacyId, $actorId, $cartId, (int) $medicine->id)
                + ['cart_items' => $this->cartItemsFor($pharmacyId, $actorId, $cartId)];
        });
    }

    public function updateItem(int $pharmacyId, int $actorId, string $cartId, string $barcode, int $quantity): array
    {
        return DB::transaction(function () use ($pharmacyId, $actorId, $cartId, $barcode, $quantity): array {
            $this->lockPharmacy($pharmacyId);
            $this->assertCartOwner($cartId, $pharmacyId, $actorId);
            $this->releaseExpiredLocked($pharmacyId);

            $medicine = DB::table('pharmacy_medicines')
                ->where('pharmacy_id', $pharmacyId)
                ->where('barcode', $barcode)
                ->lockForUpdate()
                ->first();
            abort_if($medicine === null, 404, 'Medicine not found.');
            $reservation = DB::table('pos_cart_reservations')
                ->where('cart_id', $cartId)
                ->where('actor_id', $actorId)
                ->where('pharmacy_id', $pharmacyId)
                ->where('medicine_id', $medicine->id)
                ->lockForUpdate()
                ->first();
            abort_if($reservation === null, 404, 'This cart item is no longer reserved. Reload the cart and try again.');

            $difference = $quantity - (int) $reservation->quantity;
            abort_if($difference > (int) $medicine->quantity, 422, "Only {$medicine->quantity} additional units of {$medicine->name} are available.");

            $now = now();
            $newStock = (int) $medicine->quantity - $difference;
            DB::table('pharmacy_medicines')->where('id', $medicine->id)->update([
                'quantity' => $newStock,
                'updated_at' => $now,
            ] + $this->notifications->syncLowStockAlert($pharmacyId, $medicine, $newStock));
            DB::table('pos_cart_reservations')->where('id', $reservation->id)->update([
                'quantity' => $quantity,
                'expires_at' => $now->copy()->addMinutes(self::RESERVATION_MINUTES),
                'updated_at' => $now,
            ]);
            $this->touchCart($cartId, $pharmacyId, $actorId, $now);

            return $this->itemState($pharmacyId, $actorId, $cartId, (int) $medicine->id)
                + ['cart_items' => $this->cartItemsFor($pharmacyId, $actorId, $cartId)];
        });
    }

    public function removeItem(int $pharmacyId, int $actorId, string $cartId, string $barcode): int
    {
        return DB::transaction(function () use ($pharmacyId, $actorId, $cartId, $barcode): int {
            $this->lockPharmacy($pharmacyId);
            $this->assertCartOwner($cartId, $pharmacyId, $actorId);
            $this->releaseExpiredLocked($pharmacyId);

            $reservation = DB::table('pos_cart_reservations')
                ->join('pharmacy_medicines', 'pharmacy_medicines.id', '=', 'pos_cart_reservations.medicine_id')
                ->where('pos_cart_reservations.cart_id', $cartId)
                ->where('pos_cart_reservations.actor_id', $actorId)
                ->where('pos_cart_reservations.pharmacy_id', $pharmacyId)
                ->where('pharmacy_medicines.barcode', $barcode)
                ->lockForUpdate()
                ->first([
                    'pos_cart_reservations.id',
                    'pos_cart_reservations.medicine_id',
                    'pos_cart_reservations.quantity as reserved_quantity',
                ]);
            if ($reservation === null) {
                return 0;
            }

            $this->restoreReservedQuantity($pharmacyId, (int) $reservation->medicine_id, (int) $reservation->reserved_quantity);
            DB::table('pos_cart_reservations')->where('id', $reservation->id)->delete();

            return (int) DB::table('pharmacy_medicines')->where('id', $reservation->medicine_id)->value('quantity');
        });
    }

    public function clearCart(int $pharmacyId, int $actorId, string $cartId): void
    {
        DB::transaction(function () use ($pharmacyId, $actorId, $cartId): void {
            $this->lockPharmacy($pharmacyId);
            $this->assertCartOwner($cartId, $pharmacyId, $actorId);
            $this->releaseExpiredLocked($pharmacyId);
            $this->releaseCartLocked($pharmacyId, $actorId, $cartId);
        });
    }

    public function cartItems(int $pharmacyId, int $actorId, string $cartId): Collection
    {
        return DB::transaction(function () use ($pharmacyId, $actorId, $cartId): Collection {
            $this->lockPharmacy($pharmacyId);
            $this->assertCartOwner($cartId, $pharmacyId, $actorId);
            $this->releaseExpiredLocked($pharmacyId);

            $items = $this->cartItemsFor($pharmacyId, $actorId, $cartId);
            if ($items->isNotEmpty()) {
                $this->touchCart($cartId, $pharmacyId, $actorId, now());
            }

            return $items;
        });
    }

    public function heartbeat(int $pharmacyId, int $actorId, string $cartId): void
    {
        DB::transaction(function () use ($pharmacyId, $actorId, $cartId): void {
            $this->lockPharmacy($pharmacyId);
            $this->assertCartOwner($cartId, $pharmacyId, $actorId);
            $this->releaseExpiredLocked($pharmacyId);
            $activeReservations = DB::table('pos_cart_reservations')
                ->where('cart_id', $cartId)
                ->where('pharmacy_id', $pharmacyId)
                ->where('actor_id', $actorId)
                ->count();
            abort_if($activeReservations === 0, 409, 'This cart reservation has expired. Reload the cart and scan the items again.');
            $this->touchCart($cartId, $pharmacyId, $actorId, now());
        });
    }

    public function reservationsForSale(int $pharmacyId, int $actorId, string $cartId): Collection
    {
        return DB::table('pos_cart_reservations')
            ->join('pharmacy_medicines', 'pharmacy_medicines.id', '=', 'pos_cart_reservations.medicine_id')
            ->where('pos_cart_reservations.cart_id', $cartId)
            ->where('pos_cart_reservations.actor_id', $actorId)
            ->where('pos_cart_reservations.pharmacy_id', $pharmacyId)
            ->where('pos_cart_reservations.expires_at', '>', now())
            ->orderBy('pos_cart_reservations.id')
            ->lockForUpdate()
            ->get([
                'pharmacy_medicines.barcode',
                'pos_cart_reservations.quantity',
            ]);
    }

    public function finalizeCart(int $pharmacyId, int $actorId, string $cartId): void
    {
        DB::table('pos_cart_reservations')
            ->where('cart_id', $cartId)
            ->where('actor_id', $actorId)
            ->where('pharmacy_id', $pharmacyId)
            ->delete();
    }

    public function releaseExpiredReservations(): int
    {
        $pharmacyIds = DB::table('pos_cart_reservations')
            ->where('expires_at', '<=', now())
            ->distinct()
            ->orderBy('pharmacy_id')
            ->pluck('pharmacy_id');
        $released = 0;
        foreach ($pharmacyIds as $pharmacyId) {
            $released += DB::transaction(function () use ($pharmacyId): int {
                $this->lockPharmacy((int) $pharmacyId);

                return $this->releaseExpiredLocked((int) $pharmacyId);
            });
        }

        return $released;
    }

    public function releaseExpiredForPharmacy(int $pharmacyId): int
    {
        return DB::transaction(function () use ($pharmacyId): int {
            $this->lockPharmacy($pharmacyId);

            return $this->releaseExpiredLocked($pharmacyId);
        });
    }

    private function itemState(int $pharmacyId, int $actorId, string $cartId, int $medicineId): array
    {
        $medicine = DB::table('pharmacy_medicines')->where('id', $medicineId)->first([
            'barcode', 'name', 'selling_price', 'quantity', 'expiration_date', 'requires_prescription',
        ]);
        $reservation = DB::table('pos_cart_reservations')
            ->where('cart_id', $cartId)
            ->where('actor_id', $actorId)
            ->where('pharmacy_id', $pharmacyId)
            ->where('medicine_id', $medicineId)
            ->first(['quantity']);

        return [
            'medicine' => $medicine,
            'available_quantity' => (int) $medicine->quantity,
            'reserved_quantity' => (int) $reservation->quantity,
        ];
    }

    private function cartItemsFor(int $pharmacyId, int $actorId, string $cartId): Collection
    {
        return DB::table('pos_cart_reservations')
            ->join('pharmacy_medicines', 'pharmacy_medicines.id', '=', 'pos_cart_reservations.medicine_id')
            ->where('pos_cart_reservations.cart_id', $cartId)
            ->where('pos_cart_reservations.actor_id', $actorId)
            ->where('pos_cart_reservations.pharmacy_id', $pharmacyId)
            ->orderBy('pos_cart_reservations.created_at')
            ->orderBy('pos_cart_reservations.id')
            ->get([
                'pharmacy_medicines.barcode',
                'pharmacy_medicines.name',
                'pharmacy_medicines.selling_price',
                'pharmacy_medicines.quantity as available_quantity',
                'pharmacy_medicines.expiration_date',
                'pharmacy_medicines.requires_prescription',
                'pos_cart_reservations.quantity as reserved_quantity',
            ]);
    }

    private function touchCart(string $cartId, int $pharmacyId, int $actorId, Carbon $now): void
    {
        DB::table('pos_cart_reservations')
            ->where('cart_id', $cartId)
            ->where('pharmacy_id', $pharmacyId)
            ->where('actor_id', $actorId)
            ->update([
                'expires_at' => $now->copy()->addMinutes(self::RESERVATION_MINUTES),
                'updated_at' => $now,
            ]);
    }

    private function releaseExpiredLocked(int $pharmacyId): int
    {
        $expired = DB::table('pos_cart_reservations')
            ->where('pharmacy_id', $pharmacyId)
            ->where('expires_at', '<=', now())
            ->orderBy('medicine_id')
            ->orderBy('id')
            ->lockForUpdate()
            ->get();

        foreach ($expired as $reservation) {
            $this->restoreReservedQuantity($pharmacyId, (int) $reservation->medicine_id, (int) $reservation->quantity);
            DB::table('pos_cart_reservations')->where('id', $reservation->id)->delete();
        }

        return $expired->count();
    }

    private function releaseCartLocked(int $pharmacyId, int $actorId, string $cartId): void
    {
        $reservations = DB::table('pos_cart_reservations')
            ->where('pharmacy_id', $pharmacyId)
            ->where('actor_id', $actorId)
            ->where('cart_id', $cartId)
            ->orderBy('medicine_id')
            ->lockForUpdate()
            ->get();

        foreach ($reservations as $reservation) {
            $this->restoreReservedQuantity($pharmacyId, (int) $reservation->medicine_id, (int) $reservation->quantity);
        }

        DB::table('pos_cart_reservations')
            ->where('pharmacy_id', $pharmacyId)
            ->where('actor_id', $actorId)
            ->where('cart_id', $cartId)
            ->delete();
    }

    private function lockPharmacy(int $pharmacyId): void
    {
        DB::table('pharmacies')->where('id', $pharmacyId)->lockForUpdate()->first();
    }

    private function restoreReservedQuantity(int $pharmacyId, int $medicineId, int $quantity): void
    {
        $medicine = DB::table('pharmacy_medicines')
            ->where('pharmacy_id', $pharmacyId)
            ->where('id', $medicineId)
            ->lockForUpdate()
            ->first();
        if ($medicine === null) {
            return;
        }

        $newStock = (int) $medicine->quantity + $quantity;
        DB::table('pharmacy_medicines')->where('id', $medicineId)->update([
            'quantity' => $newStock,
            'updated_at' => now(),
        ] + $this->notifications->syncLowStockAlert($pharmacyId, $medicine, $newStock));
    }

    private function assertCartOwner(string $cartId, int $pharmacyId, int $actorId): void
    {
        $ownerId = DB::table('pos_cart_reservations')
            ->where('cart_id', $cartId)
            ->where('pharmacy_id', $pharmacyId)
            ->value('actor_id');
        abort_if($ownerId !== null && (int) $ownerId !== $actorId, 403, 'This cart belongs to another user.');
    }
}
