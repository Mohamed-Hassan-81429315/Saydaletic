<?php

namespace Tests\Feature;

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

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
            ->assertJsonPath('data.0.name', 'Alpha Cold');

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
            ->assertJsonPath('data.name', 'Scanned');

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

    public function test_multi_item_invoice_preserves_entry_order_and_is_visible_only_with_sales_view(): void
    {
        Schema::create('sales', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('pharmacy_id');
            $table->unsignedBigInteger('cashier_id')->nullable();
            $table->string('client_ref', 64);
            $table->string('payment_method', 10);
            $table->decimal('subtotal', 12, 2);
            $table->decimal('discount', 12, 2);
            $table->decimal('total', 12, 2);
            $table->decimal('paid', 12, 2);
            $table->timestamp('refunded_at')->nullable();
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

        $this->seedMedicine($this->pharmacyId, ['name' => 'First entered', 'barcode' => 'ORDER-1']);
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
        $response = $this->withToken('invoice-staff-token')->postJson($salesUrl, [
            'client_ref' => 'ordered-invoice-test',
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
            ->getJson($salesUrl)
            ->assertOk()
            ->assertJsonCount(1, 'data.sales');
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
