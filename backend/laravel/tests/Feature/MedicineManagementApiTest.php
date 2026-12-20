<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;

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
