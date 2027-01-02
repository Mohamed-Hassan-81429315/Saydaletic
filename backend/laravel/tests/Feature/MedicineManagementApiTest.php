<?php

namespace Tests\Feature;

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * Reuses the schema/users seeded by PharmacyInventoryApiTest::setUp().
 */
class MedicineManagementApiTest extends PharmacyInventoryApiTest
{
    private function seedMedicine(int $pharmacyId, array $overrides = []): int
    {
        static $counter = 0;
        $counter++;

        return DB::table('pharmacy_medicines')->insertGetId($overrides + [
            'pharmacy_id' => $pharmacyId,
            'name' => 'Medicine '.$counter,
            'barcode' => 'BC-'.$counter,
            'quantity' => 20,
            'minimum_stock' => 5,
            'unit' => 'box',
            'expiration_date' => today()->addYear()->toDateString(),
            'purchase_price' => 10,
            'selling_price' => 15,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    private function otherPharmacyId(): int
    {
        return (int) DB::table('pharmacies')->where('name', 'Other Pharmacy')->value('id');
    }

    public function test_inventory_is_paginated_searchable_and_filterable(): void
    {
        $this->seedMedicine($this->pharmacyId, ['name' => 'Alpha Cold', 'barcode' => 'A1']);
        $this->seedMedicine($this->pharmacyId, ['name' => 'Beta Pain', 'barcode' => 'B1', 'quantity' => 2]);
        $this->seedMedicine($this->pharmacyId, ['name' => 'Old Syrup', 'barcode' => 'C1', 'expiration_date' => today()->subDay()->toDateString()]);
        $this->seedMedicine($this->otherPharmacyId(), ['name' => 'Alpha Foreign', 'barcode' => 'A1']);

        $this->withToken($this->pharmacistToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacyId}/inventory?per_page=2")
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.last_page', 2);

        $this->withToken($this->pharmacistToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacyId}/inventory?search=alpha")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Alpha Cold')
            ->assertJsonMissingPath('data.0.low_stock_notified_at')
            ->assertJsonMissingPath('data.0.low_stock_notification_id');

        $this->withToken($this->pharmacistToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacyId}/inventory?search=%25")
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->withToken($this->pharmacistToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacyId}/inventory?status=low_stock")
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Beta Pain');

        $this->withToken($this->pharmacistToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacyId}/inventory?status=expired")
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Old Syrup');

        $this->withToken($this->pharmacistToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacyId}/inventory?per_page=500")
            ->assertStatus(422);
    }

    public function test_barcode_lookup_returns_the_medicine_or_404(): void
    {
        $this->seedMedicine($this->pharmacyId, ['name' => 'Scanned', 'barcode' => '6221234567890']);

        $this->withToken($this->pharmacistToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacyId}/inventory/lookup?barcode=6221234567890")
            ->assertOk()
            ->assertJsonPath('data.name', 'Scanned')
            ->assertJsonMissingPath('data.low_stock_notified_at')
            ->assertJsonMissingPath('data.low_stock_notification_id');

        $this->withToken($this->pharmacistToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacyId}/inventory/lookup?barcode=missing")
            ->assertNotFound();
    }

    public function test_pos_barcode_lookup_uses_sales_permission_and_hides_cost_data(): void
    {
        $this->seedMedicine($this->pharmacyId, [
            'name' => 'POS scanned medicine',
            'barcode' => 'POS-ONLY-622',
            'purchase_price' => 7.25,
            'supplier' => 'Private supplier',
        ]);
        $staffId = DB::table('users')->insertGetId([
            'name' => 'POS Staff',
            'email' => 'pos-staff@example.test',
            'phone' => '+15550000501',
            'password' => 'x',
            'role' => 'staff',
        ]);
        DB::table('pharmacy_staff')->insert([
            'user_id' => $staffId,
            'pharmacy_id' => $this->pharmacyId,
            'created_at' => now(),
        ]);
        DB::table('api_tokens')->insert([
            'user_id' => $staffId,
            'token_hash' => hash('sha256', 'pos-lookup-token'),
            'name' => 'test',
            'expires_at' => now()->addDay(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        $url = "/api/v1/pharmacies/{$this->pharmacyId}/pos/inventory/lookup?barcode=POS-ONLY-622";

        $this->withToken('pos-lookup-token')->getJson($url)->assertForbidden();

        DB::table('staff_permissions')->insert([
            'user_id' => $staffId,
            'permission' => 'pos.sell',
            'granted_by' => null,
            'created_at' => now(),
        ]);

        $this->withToken('pos-lookup-token')
            ->getJson($url)
            ->assertOk()
            ->assertJsonPath('data.name', 'POS scanned medicine')
            ->assertJsonPath('data.selling_price', 15)
            ->assertJsonMissingPath('data.purchase_price')
            ->assertJsonMissingPath('data.supplier');
    }

    public function test_pos_cart_reservations_deduct_and_restore_stock_when_quantity_changes_or_item_is_removed(): void
    {
        $this->seedMedicine($this->pharmacyId, ['barcode' => 'RESERVE-1', 'quantity' => 20]);
        $cartId = (string) Str::uuid();
        $url = "/api/v1/pharmacies/{$this->pharmacyId}/pos/cart/items";

        $this->withToken($this->pharmacistToken)
            ->postJson($url, ['cart_id' => $cartId, 'barcode' => 'RESERVE-1'])
            ->assertOk()
            ->assertJsonPath('data.available_quantity', 19)
            ->assertJsonPath('data.reserved_quantity', 1)
            ->assertJsonCount(1, 'data.cart_items');
        $this->assertDatabaseHas('pharmacy_medicines', ['barcode' => 'RESERVE-1', 'quantity' => 19]);

        $this->withToken($this->pharmacistToken)
            ->patchJson($url, ['cart_id' => $cartId, 'barcode' => 'RESERVE-1', 'quantity' => 3])
            ->assertOk()
            ->assertJsonPath('data.available_quantity', 17)
            ->assertJsonPath('data.reserved_quantity', 3)
            ->assertJsonCount(1, 'data.cart_items');
        $this->withToken($this->pharmacistToken)
            ->patchJson($url, ['cart_id' => $cartId, 'barcode' => 'RESERVE-1', 'quantity' => 1])
            ->assertOk()
            ->assertJsonPath('data.available_quantity', 19)
            ->assertJsonPath('data.reserved_quantity', 1);

        $this->withToken($this->pharmacistToken)
            ->deleteJson($url, ['cart_id' => $cartId, 'barcode' => 'RESERVE-1'])
            ->assertOk()
            ->assertJsonPath('data.available_quantity', 20);
        $this->assertDatabaseHas('pharmacy_medicines', ['barcode' => 'RESERVE-1', 'quantity' => 20]);
        $this->assertDatabaseCount('pos_cart_reservations', 0);

        $this->seedMedicine($this->pharmacyId, [
            'barcode' => 'RESERVE-LOW',
            'quantity' => 6,
            'minimum_stock' => 5,
        ]);
        $lowCartId = (string) Str::uuid();
        $this->withToken($this->pharmacistToken)
            ->postJson($url, ['cart_id' => $lowCartId, 'barcode' => 'RESERVE-LOW'])
            ->assertOk()
            ->assertJsonPath('data.available_quantity', 5);
        $this->assertDatabaseHas('account_notifications', [
            'recipient_id' => DB::table('pharmacies')->where('id', $this->pharmacyId)->value('owner_id'),
            'title' => 'Low stock alert | تنبيه انخفاض المخزون',
        ]);
        $lowNotificationId = DB::table('account_notifications')->where('title', 'Low stock alert | تنبيه انخفاض المخزون')->value('id');
        $this->assertDatabaseHas('pharmacy_medicines', [
            'barcode' => 'RESERVE-LOW',
            'low_stock_notification_id' => $lowNotificationId,
        ]);

        $this->withToken($this->pharmacistToken)
            ->deleteJson($url, ['cart_id' => $lowCartId, 'barcode' => 'RESERVE-LOW'])
            ->assertOk()
            ->assertJsonPath('data.available_quantity', 6);
        $this->assertDatabaseHas('account_notifications', [
            'id' => $lowNotificationId,
            'title' => 'Stock restored | تمت استعادة المخزون',
        ]);
        $this->assertDatabaseHas('pharmacy_medicines', [
            'barcode' => 'RESERVE-LOW',
            'low_stock_notified_at' => null,
            'low_stock_notification_id' => null,
        ]);
    }

    public function test_abandoned_pos_cart_reservations_are_released_by_the_scheduled_command(): void
    {
        $this->seedMedicine($this->pharmacyId, ['barcode' => 'RESERVE-EXPIRED', 'quantity' => 20]);
        $cartId = (string) Str::uuid();
        $url = "/api/v1/pharmacies/{$this->pharmacyId}/pos/cart/items";
        $this->withToken($this->pharmacistToken)
            ->postJson($url, ['cart_id' => $cartId, 'barcode' => 'RESERVE-EXPIRED'])
            ->assertOk();

        DB::table('pos_cart_reservations')->where('cart_id', $cartId)->update(['expires_at' => now()->subMinute()]);
        $this->artisan('inventory:release-expired-pos-carts')->assertExitCode(0);

        $this->assertDatabaseHas('pharmacy_medicines', ['barcode' => 'RESERVE-EXPIRED', 'quantity' => 20]);
        $this->assertDatabaseCount('pos_cart_reservations', 0);
    }

    public function test_multi_item_invoice_preserves_entry_order_and_is_visible_only_with_sales_view(): void
    {
        Schema::create('sales', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('pharmacy_id');
            $table->unsignedBigInteger('cashier_id')->nullable();
            $table->string('cashier_name', 120)->nullable();
            $table->string('cashier_role', 32)->nullable();
            $table->string('client_ref', 64);
            $table->string('payment_method', 10);
            $table->decimal('subtotal', 12, 2);
            $table->decimal('discount', 12, 2);
            $table->decimal('total', 12, 2);
            $table->decimal('paid', 12, 2);
            $table->timestamp('refunded_at')->nullable();
            $table->unsignedBigInteger('restored_by_id')->nullable();
            $table->string('restored_by_name', 120)->nullable();
            $table->timestamp('restored_at')->nullable();
            $table->timestamps();
        });
        Schema::create('sale_items', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('sale_id');
            $table->unsignedBigInteger('medicine_id');
            $table->string('name', 160);
            $table->string('barcode', 64);
            $table->unsignedInteger('quantity');
            $table->decimal('unit_price', 10, 2);
        });

        $this->seedMedicine($this->pharmacyId, [
            'name' => 'First entered',
            'barcode' => 'ORDER-1',
            'quantity' => 6,
            'minimum_stock' => 5,
        ]);
        $this->seedMedicine($this->pharmacyId, ['name' => 'Second entered', 'barcode' => 'ORDER-2']);
        $staffId = DB::table('users')->insertGetId([
            'name' => 'Invoice Staff',
            'email' => 'invoice-staff@example.test',
            'phone' => '+15550000502',
            'password' => 'x',
            'role' => 'staff',
        ]);
        DB::table('pharmacy_staff')->insert([
            'user_id' => $staffId,
            'pharmacy_id' => $this->pharmacyId,
            'created_at' => now(),
        ]);
        DB::table('api_tokens')->insert([
            'user_id' => $staffId,
            'token_hash' => hash('sha256', 'invoice-staff-token'),
            'name' => 'test',
            'expires_at' => now()->addDay(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        DB::table('staff_permissions')->insert([
            'user_id' => $staffId,
            'permission' => 'pos.sell',
            'created_at' => now(),
        ]);

        $salesUrl = "/api/v1/pharmacies/{$this->pharmacyId}/sales";
        $cartId = (string) Str::uuid();
        $cartUrl = "/api/v1/pharmacies/{$this->pharmacyId}/pos/cart/items";
        foreach (['ORDER-2', 'ORDER-1'] as $barcode) {
            $this->withToken('invoice-staff-token')
                ->postJson($cartUrl, ['cart_id' => $cartId, 'barcode' => $barcode])
                ->assertOk();
        }
        $response = $this->withToken('invoice-staff-token')->postJson($salesUrl, [
            'client_ref' => 'ordered-invoice-test',
            'cart_id' => $cartId,
            'payment_method' => 'cash',
            'paid' => 30,
            'items' => [
                ['barcode' => 'ORDER-2', 'quantity' => 1],
                ['barcode' => 'ORDER-1', 'quantity' => 1],
            ],
        ])->assertCreated()
            ->assertJsonCount(2, 'data.items')
            ->assertJsonPath('data.items.0.barcode', 'ORDER-2')
            ->assertJsonPath('data.items.1.barcode', 'ORDER-1');

        $saleId = $response->json('data.sale.id');
        $this->assertSame(1, DB::table('sales')->count());
        $this->assertSame(2, DB::table('sale_items')->where('sale_id', $saleId)->count());
        $this->assertDatabaseCount('pos_cart_reservations', 0);
        $this->assertDatabaseHas('pharmacy_medicines', ['barcode' => 'ORDER-1', 'quantity' => 5]);
        $this->assertDatabaseHas('pharmacy_medicines', ['barcode' => 'ORDER-2', 'quantity' => 19]);
        $this->assertDatabaseHas('account_notifications', [
            'recipient_id' => DB::table('pharmacies')->where('id', $this->pharmacyId)->value('owner_id'),
            'title' => 'Low stock alert | تنبيه انخفاض المخزون',
        ]);
        $notification = DB::table('account_notifications')->where('title', 'Low stock alert | تنبيه انخفاض المخزون')->first();
        $this->assertStringContainsString('Available stock for First entered is 5 box, at or below its reorder level of 5.', $notification->body);
        $this->assertNotNull(DB::table('pharmacy_medicines')->where('barcode', 'ORDER-1')->value('low_stock_notified_at'));
        $yesterday = today()->subDay()->addHours(12);
        DB::table('sales')->insert([
            'pharmacy_id' => $this->pharmacyId,
            'cashier_id' => DB::table('users')->where('email', 'inventory@example.test')->value('id'),
            'cashier_name' => 'Inventory Pharmacist',
            'cashier_role' => 'pharmacist',
            'client_ref' => 'historical-invoice-test',
            'payment_method' => 'cash',
            'subtotal' => 12.50,
            'discount' => 0,
            'total' => 12.50,
            'paid' => 12.50,
            'created_at' => $yesterday,
            'updated_at' => $yesterday,
        ]);
        $historicalSaleId = (int) DB::table('sales')->where('client_ref', 'historical-invoice-test')->value('id');
        $otherStaffId = DB::table('users')->insertGetId([
            'name' => 'Other Invoice Staff',
            'email' => 'other-invoice-staff@example.test',
            'phone' => '+15550000503',
            'password' => 'x',
            'role' => 'staff',
        ]);
        DB::table('pharmacy_staff')->insert([
            'user_id' => $otherStaffId,
            'pharmacy_id' => $this->pharmacyId,
            'created_at' => now(),
        ]);
        DB::table('api_tokens')->insert([
            'user_id' => $otherStaffId,
            'token_hash' => hash('sha256', 'other-invoice-staff-token'),
            'name' => 'test',
            'expires_at' => now()->addDay(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        DB::table('staff_permissions')->insert([
            'user_id' => $otherStaffId,
            'permission' => 'pos.sell',
            'created_at' => now(),
        ]);
        $otherSaleId = $this->withToken('other-invoice-staff-token')->postJson($salesUrl, [
            'client_ref' => 'other-staff-invoice-test',
            'payment_method' => 'card',
            'paid' => 15,
            'items' => [['barcode' => 'ORDER-1', 'quantity' => 1]],
        ])->assertCreated()->json('data.sale.id');
        $this->assertDatabaseCount('account_notifications', 1);
        $this->withToken('invoice-staff-token')->getJson("{$salesUrl}/{$saleId}")->assertForbidden();
        $this->withToken('invoice-staff-token')->getJson($salesUrl)->assertForbidden();

        DB::table('staff_permissions')->insert([
            'user_id' => $staffId,
            'permission' => 'sales.view',
            'created_at' => now(),
        ]);

        $this->withToken('invoice-staff-token')
            ->getJson("{$salesUrl}/{$saleId}")
            ->assertOk()
            ->assertJsonPath('data.items.0.barcode', 'ORDER-2')
            ->assertJsonPath('data.items.1.barcode', 'ORDER-1');
        $this->withToken('invoice-staff-token')
            ->getJson("{$salesUrl}?period=all")
            ->assertOk()
            ->assertJsonCount(2, 'data.sales')
            ->assertJsonPath('data.total', 45)
            ->assertJsonPath('data.filtered_total', 45);
        $this->withToken('invoice-staff-token')
            ->getJson("{$salesUrl}?period=all&payment_method=card")
            ->assertOk()
            ->assertJsonCount(1, 'data.sales')
            ->assertJsonPath('data.sales.0.id', $otherSaleId)
            ->assertJsonPath('data.total', 45)
            ->assertJsonPath('data.filtered_total', 15);
        $this->withToken('invoice-staff-token')
            ->getJson("{$salesUrl}/{$otherSaleId}")
            ->assertOk()
            ->assertJsonPath('data.sale.cashier_name', 'Other Invoice Staff');
        $this->withToken('invoice-staff-token')
            ->getJson("{$salesUrl}/{$historicalSaleId}")
            ->assertNotFound();
        $this->withToken('invoice-staff-token')
            ->getJson("{$salesUrl}/safe")
            ->assertForbidden();

        DB::table('staff_permissions')->insert([
            'user_id' => $staffId,
            'permission' => 'sales.refund',
            'created_at' => now(),
        ]);
        $this->withToken('invoice-staff-token')
            ->postJson("{$salesUrl}/{$saleId}/restore")
            ->assertOk()
            ->assertJsonPath('message', 'Invoice restored.');
        $this->assertDatabaseHas('pharmacy_medicines', ['barcode' => 'ORDER-1', 'quantity' => 5]);
        $this->assertDatabaseHas('pharmacy_medicines', ['barcode' => 'ORDER-2', 'quantity' => 20]);
        $this->assertDatabaseHas('sales', [
            'id' => $saleId,
            'restored_by_id' => $staffId,
            'restored_by_name' => 'Invoice Staff',
        ]);
        $this->assertDatabaseHas('activity_logs', [
            'actor_id' => $staffId,
            'pharmacy_id' => $this->pharmacyId,
            'action' => 'sale.restored',
        ]);
        $this->withToken('invoice-staff-token')
            ->getJson("{$salesUrl}?view=sales&period=all")
            ->assertOk()
            ->assertJsonCount(1, 'data.sales')
            ->assertJsonPath('data.sales.0.id', $otherSaleId)
            ->assertJsonPath('data.filtered_total', 15);
        $this->withToken('invoice-staff-token')
            ->getJson("{$salesUrl}?view=restored&period=all")
            ->assertOk()
            ->assertJsonCount(1, 'data.sales')
            ->assertJsonPath('data.sales.0.restored_by_name', 'Invoice Staff')
            ->assertJsonPath('data.filtered_total', 30);
        $this->withToken('invoice-staff-token')
            ->postJson("{$salesUrl}/{$otherSaleId}/restore")
            ->assertOk();
        $this->assertDatabaseHas('pharmacy_medicines', ['barcode' => 'ORDER-1', 'quantity' => 6]);
        $this->assertNull(DB::table('pharmacy_medicines')->where('barcode', 'ORDER-1')->value('low_stock_notified_at'));
        $this->withToken('invoice-staff-token')
            ->getJson("{$salesUrl}?view=sales&period=all")
            ->assertOk()
            ->assertJsonCount(0, 'data.sales');
        $this->withToken('invoice-staff-token')
            ->getJson("{$salesUrl}?view=restored&period=all")
            ->assertOk()
            ->assertJsonCount(2, 'data.sales')
            ->assertJsonPath('data.filtered_total', 45);
        $this->withToken($this->pharmacistToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacyId}/activity")
            ->assertOk()
            ->assertJsonFragment(['action' => 'sale.restored', 'actor' => 'Invoice Staff', 'subject' => 'Invoice #'.$saleId]);
        $this->withToken($this->pharmacistToken)
            ->getJson("{$salesUrl}/safe")
            ->assertOk()
            ->assertJsonPath('data.today_sales', 0)
            ->assertJsonPath('data.previous_sales', 12.5)
            ->assertJsonPath('data.total_sales', 12.5);
        $this->withToken($this->pharmacistToken)
            ->getJson("{$salesUrl}?view=restored&period=all")
            ->assertOk()
            ->assertJsonCount(2, 'data.sales')
            ->assertJsonPath('data.sales.0.restored_by_name', 'Invoice Staff');
        $this->withToken($this->pharmacistToken)
            ->getJson("{$salesUrl}/{$saleId}")
            ->assertOk()
            ->assertJsonPath('data.items.0.barcode', 'ORDER-2');
    }

    public function test_medicine_can_be_edited_and_stale_edits_conflict(): void
    {
        $id = $this->seedMedicine($this->pharmacyId, ['updated_at' => '2026-01-01 10:00:00']);
        $url = "/api/v1/pharmacies/{$this->pharmacyId}/inventory/{$id}";

        $this->withToken($this->pharmacistToken)
            ->patchJson($url, ['name' => '  Renamed  ', 'quantity' => 0, 'updated_at' => '2026-01-01 10:00:00'])
            ->assertOk()
            ->assertJsonPath('data.name', 'Renamed')
            ->assertJsonPath('data.quantity', 0);

        $this->assertDatabaseHas('activity_logs', ['action' => 'medicine.updated', 'pharmacy_id' => $this->pharmacyId]);

        // The same (now stale) version again must be rejected.
        $this->withToken($this->pharmacistToken)
            ->patchJson($url, ['name' => 'Lost update', 'updated_at' => '2026-01-01 10:00:00'])
            ->assertStatus(409);
        $this->assertDatabaseHas('pharmacy_medicines', ['id' => $id, 'name' => 'Renamed']);
    }

    public function test_edit_validates_prices_and_duplicate_barcodes(): void
    {
        $this->seedMedicine($this->pharmacyId, ['barcode' => 'TAKEN']);
        $id = $this->seedMedicine($this->pharmacyId, ['updated_at' => '2026-01-01 10:00:00']);
        $url = "/api/v1/pharmacies/{$this->pharmacyId}/inventory/{$id}";

        $this->withToken($this->pharmacistToken)
            ->patchJson($url, ['barcode' => 'TAKEN', 'updated_at' => '2026-01-01 10:00:00'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('barcode');

        $this->withToken($this->pharmacistToken)
            ->patchJson($url, ['selling_price' => 5, 'updated_at' => '2026-01-01 10:00:00'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('selling_price');

        $this->withToken($this->pharmacistToken)
            ->patchJson($url, ['name' => 'No version'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('updated_at');
    }

    public function test_medicine_can_be_deleted_and_other_pharmacies_are_untouchable(): void
    {
        $mine = $this->seedMedicine($this->pharmacyId, ['name' => 'Delete me']);
        $foreign = $this->seedMedicine($this->otherPharmacyId(), ['name' => 'Not yours']);

        $this->withToken($this->pharmacistToken)
            ->deleteJson("/api/v1/pharmacies/{$this->pharmacyId}/inventory/{$mine}")
            ->assertOk();
        $this->assertDatabaseMissing('pharmacy_medicines', ['id' => $mine]);
        $this->assertDatabaseHas('activity_logs', ['action' => 'medicine.deleted', 'pharmacy_id' => $this->pharmacyId]);

        $this->withToken($this->pharmacistToken)
            ->deleteJson("/api/v1/pharmacies/{$this->pharmacyId}/inventory/{$foreign}")
            ->assertNotFound();
        $this->withToken($this->pharmacistToken)
            ->deleteJson("/api/v1/pharmacies/{$this->otherPharmacyId()}/inventory/{$foreign}")
            ->assertNotFound();
        $this->assertDatabaseHas('pharmacy_medicines', ['id' => $foreign]);
    }
}
