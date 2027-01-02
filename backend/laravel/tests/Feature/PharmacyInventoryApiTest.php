<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class PharmacyInventoryApiTest extends TestCase
{
    protected string $pharmacistToken = 'inventory-pharmacist-token';

    protected int $pharmacyId;

    protected function setUp(): void
    {
        parent::setUp();

        Schema::create('users', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 120);
            $table->string('email', 190)->nullable()->unique();
            $table->string('phone', 32)->unique();
            $table->string('password');
            $table->string('role')->default('pharmacist');
            $table->boolean('is_active')->default(true);
            $table->timestamp('email_verified_at')->nullable();
            $table->rememberToken();
            $table->timestamps();
        });
        Schema::create('pharmacies', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('owner_id');
            $table->string('name', 160);
            $table->string('status')->default('active');
            $table->timestamps();
        });
        Schema::create('api_tokens', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('user_id');
            $table->string('token_hash', 64)->unique();
            $table->string('name', 80);
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('expires_at');
            $table->timestamps();
        });
        Schema::create('pharmacy_staff', function (Blueprint $table): void {
            $table->unsignedBigInteger('user_id')->primary();
            $table->unsignedBigInteger('pharmacy_id');
            $table->unsignedBigInteger('created_by')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
        Schema::create('staff_qr_badges', function (Blueprint $table): void {
            $table->unsignedBigInteger('user_id')->primary();
            $table->unsignedBigInteger('pharmacy_id');
            $table->string('token_hash', 64)->unique();
            $table->text('credential_encrypted')->nullable();
            $table->timestamp('expires_at');
            $table->timestamp('revoked_at')->nullable();
        });
        Schema::create('pharmacy_medicines', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('pharmacy_id');
            $table->unsignedBigInteger('created_by')->nullable();
            $table->string('name', 160);
            $table->string('generic_name', 160)->nullable();
            $table->string('barcode', 64)->nullable();
            $table->string('batch_number', 80)->nullable();
            $table->unsignedInteger('quantity')->default(0);
            $table->unsignedInteger('minimum_stock')->default(5);
            $table->timestamp('low_stock_notified_at')->nullable();
            $table->unsignedBigInteger('low_stock_notification_id')->nullable();
            $table->string('unit', 32)->default('piece');
            $table->date('expiration_date')->nullable();
            $table->decimal('purchase_price', 10, 2)->default(0);
            $table->decimal('selling_price', 10, 2)->default(0);
            $table->string('supplier', 160)->nullable();
            $table->boolean('requires_prescription')->default(false);
            $table->timestamps();
            $table->unique(['pharmacy_id', 'barcode']);
        });
        Schema::create('activity_logs', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('actor_id')->nullable();
            $table->unsignedBigInteger('pharmacy_id')->nullable();
            $table->string('action', 80);
            $table->json('metadata')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
        Schema::create('account_notifications', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('recipient_id');
            $table->unsignedBigInteger('sender_id')->nullable();
            $table->string('title', 160);
            $table->text('body');
            $table->string('status', 20)->default('active');
            $table->timestamp('email_sent_at')->nullable();
            $table->timestamp('read_at')->nullable();
            $table->timestamps();
        });
        Schema::create('expiration_notification_runs', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('pharmacy_id');
            $table->date('run_date');
            $table->timestamp('created_at');
            $table->unique(['pharmacy_id', 'run_date']);
        });
        Schema::create('pos_cart_reservations', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('pharmacy_id');
            $table->unsignedBigInteger('actor_id');
            $table->unsignedBigInteger('medicine_id');
            $table->uuid('cart_id');
            $table->unsignedInteger('quantity');
            $table->timestamp('expires_at');
            $table->timestamps();
            $table->unique(['cart_id', 'medicine_id']);
        });
        Schema::create('messages', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('pharmacy_id')->nullable();
            $table->unsignedBigInteger('sender_id')->nullable();
            $table->unsignedBigInteger('recipient_id')->nullable();
            $table->string('title', 160);
            $table->text('body');
            $table->timestamps();
        });
        Schema::create('staff_permissions', function (Blueprint $table): void {
            $table->unsignedBigInteger('user_id');
            $table->string('permission', 40);
            $table->unsignedBigInteger('granted_by')->nullable();
            $table->timestamp('created_at')->nullable();
        });
        Schema::create('staff_attendance_sessions', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('user_id');
            $table->unsignedBigInteger('pharmacy_id');
            $table->unsignedBigInteger('api_token_id')->unique();
            $table->timestamp('started_at');
            $table->timestamp('last_seen_at');
            $table->timestamp('ended_at')->nullable();
            $table->timestamps();
        });

        $pharmacist = User::query()->create([
            'name' => 'Inventory Pharmacist',
            'email' => 'inventory@example.test',
            'phone' => '+15550000401',
            'password' => Hash::make('test-password'),
            'role' => 'pharmacist',
        ]);
        $otherPharmacist = User::query()->create([
            'name' => 'Other Pharmacist',
            'email' => 'other@example.test',
            'phone' => '+15550000402',
            'password' => Hash::make('test-password'),
            'role' => 'pharmacist',
        ]);

        $this->pharmacyId = DB::table('pharmacies')->insertGetId([
            'owner_id' => $pharmacist->id,
            'name' => 'Inventory Pharmacy',
            'status' => 'active',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        DB::table('pharmacies')->insert([
            'owner_id' => $otherPharmacist->id,
            'name' => 'Other Pharmacy',
            'status' => 'active',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        DB::table('api_tokens')->insert([
            'user_id' => $pharmacist->id,
            'token_hash' => hash('sha256', $this->pharmacistToken),
            'name' => 'test',
            'expires_at' => now()->addDay(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function test_pharmacy_dashboard_counts_inventory_and_hides_other_pharmacies(): void
    {
        DB::table('pharmacy_medicines')->insert([
            [
                'pharmacy_id' => $this->pharmacyId,
                'name' => 'Low stock medicine',
                'quantity' => 3,
                'minimum_stock' => 5,
                'expiration_date' => today()->addDays(30),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'pharmacy_id' => $this->pharmacyId,
                'name' => 'Healthy stock medicine',
                'quantity' => 12,
                'minimum_stock' => 5,
                'expiration_date' => today()->addDays(120),
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);

        $this->getJson("/api/v1/pharmacies/{$this->pharmacyId}/dashboard")
            ->assertUnauthorized();

        $this->withToken($this->pharmacistToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacyId}/dashboard")
            ->assertOk()
            ->assertJsonPath('data.medicine_count', 2)
            ->assertJsonPath('data.units_in_stock', 15)
            ->assertJsonPath('data.low_stock_count', 1)
            ->assertJsonPath('data.expiring_soon_count', 1)
            ->assertJsonPath('data.staff_count', 0);

        $this->withToken($this->pharmacistToken)
            ->getJson('/api/v1/pharmacies/2/dashboard')
            ->assertNotFound();
    }

    public function test_expiration_notifications_only_include_in_stock_medicines_within_three_months_and_are_daily(): void
    {
        DB::table('pharmacy_medicines')->insert([
            [
                'pharmacy_id' => $this->pharmacyId,
                'name' => 'Expiring medicine',
                'barcode' => 'EXPIRING-1',
                'quantity' => 8,
                'minimum_stock' => 2,
                'unit' => 'box',
                'expiration_date' => today()->addMonths(2)->toDateString(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'pharmacy_id' => $this->pharmacyId,
                'name' => 'Not expiring yet',
                'barcode' => 'EXPIRING-2',
                'quantity' => 8,
                'minimum_stock' => 2,
                'unit' => 'box',
                'expiration_date' => today()->addMonths(4)->toDateString(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'pharmacy_id' => $this->pharmacyId,
                'name' => 'Out of stock expiry',
                'barcode' => 'EXPIRING-3',
                'quantity' => 0,
                'minimum_stock' => 2,
                'unit' => 'box',
                'expiration_date' => today()->addMonth()->toDateString(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);

        $url = "/api/v1/pharmacies/{$this->pharmacyId}/inventory/expiration-notifications";
        $this->withToken($this->pharmacistToken)
            ->postJson($url)
            ->assertCreated()
            ->assertJsonPath('data.notification_sent', true)
            ->assertJsonPath('data.medicine_count', 1);

        $ownerId = DB::table('pharmacies')->where('id', $this->pharmacyId)->value('owner_id');
        $this->assertDatabaseHas('account_notifications', [
            'recipient_id' => $ownerId,
            'title' => 'Upcoming medicine expiries | أدوية تقترب من انتهاء الصلاحية',
        ]);
        $notification = DB::table('account_notifications')->where('recipient_id', $ownerId)->first();
        $this->assertStringContainsString('Expiring medicine', $notification->body);
        $this->assertStringNotContainsString('Not expiring yet', $notification->body);
        $this->assertStringNotContainsString('Out of stock expiry', $notification->body);

        $this->withToken($this->pharmacistToken)
            ->postJson($url)
            ->assertOk()
            ->assertJsonPath('data.already_notified', true);
        $this->assertDatabaseCount('account_notifications', 1);
        $this->assertDatabaseCount('expiration_notification_runs', 1);
    }

    public function test_pharmacist_can_alert_only_staff_assigned_to_their_pharmacy(): void
    {
        Mail::fake();

        $pharmacist = User::query()->where('role', 'pharmacist')->firstOrFail();
        $staff = User::query()->create([
            'name' => 'Assigned Staff',
            'email' => 'assigned-staff-123@gmail.com',
            'phone' => '+15550000403',
            'password' => Hash::make('test-password'),
            'role' => 'staff',
        ]);
        DB::table('pharmacy_staff')->insert([
            'user_id' => $staff->id,
            'pharmacy_id' => $this->pharmacyId,
            'created_by' => $pharmacist->id,
            'created_at' => now(),
        ]);
        $this->withToken($this->pharmacistToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacyId}/staff")
            ->assertOk()
            ->assertJsonPath('data.0.notification_count', 0)
            ->assertJsonPath('data.0.read_notification_count', 0)
            ->assertJsonPath('data.0.unread_notification_count', 0);

        $sentNotification = $this->withToken($this->pharmacistToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacyId}/staff/{$staff->id}/notifications", [
                'title' => 'Shift update',
                'body' => 'Please review the updated shift schedule.',
            ])
            ->assertCreated()
            ->assertJsonPath('data.email_sent', false)
            ->assertJsonPath('data.in_app_sent', true);

        $this->assertDatabaseHas('account_notifications', [
            'recipient_id' => $staff->id,
            'sender_id' => $pharmacist->id,
            'title' => 'Shift update',
        ]);
        $this->assertDatabaseMissing('messages', [
            'pharmacy_id' => $this->pharmacyId,
            'sender_id' => $pharmacist->id,
            'recipient_id' => $staff->id,
            'title' => 'Shift update',
            'body' => 'Please review the updated shift schedule.',
        ]);
        $this->withToken($this->pharmacistToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacyId}/staff")
            ->assertOk()
            ->assertJsonPath('data.0.notification_count', 1)
            ->assertJsonPath('data.0.read_notification_count', 0)
            ->assertJsonPath('data.0.unread_notification_count', 1);
        $this->assertDatabaseHas('activity_logs', [
            'actor_id' => $pharmacist->id,
            'pharmacy_id' => $this->pharmacyId,
            'action' => 'account.notification_sent',
        ]);
        DB::table('api_tokens')->insert([
            'user_id' => $staff->id,
            'token_hash' => hash('sha256', 'inventory-staff-token'),
            'name' => 'test',
            'expires_at' => now()->addDay(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        $this->withToken('inventory-staff-token')
            ->getJson('/api/v1/notifications')
            ->assertOk()
            ->assertJsonPath('data.0.title', 'Shift update')
            ->assertJsonPath('data.0.body', 'Please review the updated shift schedule.');
        $notificationId = $sentNotification->json('data.notification_id');
        $this->withToken('inventory-staff-token')
            ->patchJson("/api/v1/notifications/{$notificationId}/read")
            ->assertOk();
        DB::table('staff_permissions')->insert([
            'user_id' => $staff->id,
            'permission' => 'messages.send',
            'granted_by' => $pharmacist->id,
            'created_at' => now(),
        ]);
        $this->withToken('inventory-staff-token')
            ->postJson("/api/v1/pharmacies/{$this->pharmacyId}/messages", [
                'recipient_id' => $pharmacist->id,
                'title' => 'Stock check',
                'body' => 'Please review the incoming delivery.',
            ])
            ->assertCreated();
        $this->assertDatabaseHas('messages', [
            'pharmacy_id' => $this->pharmacyId,
            'sender_id' => $staff->id,
            'recipient_id' => $pharmacist->id,
            'title' => 'Stock check',
            'body' => 'Please review the incoming delivery.',
        ]);
        $this->withToken($this->pharmacistToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacyId}/staff")
            ->assertOk()
            ->assertJsonPath('data.0.read_notification_count', 1)
            ->assertJsonPath('data.0.unread_notification_count', 0);
        $this->withToken($this->pharmacistToken)
            ->postJson("/api/v1/accounts/{$staff->id}/notifications", [
                'title' => 'Global alert',
                'body' => 'A pharmacist cannot send alerts through the global account route.',
            ])
            ->assertForbidden();

        $otherPharmacyId = (int) DB::table('pharmacies')
            ->where('owner_id', '<>', $pharmacist->id)
            ->value('id');
        $otherStaff = User::query()->create([
            'name' => 'Other Pharmacy Staff',
            'email' => 'other-staff-123@gmail.com',
            'phone' => '+15550000404',
            'password' => Hash::make('test-password'),
            'role' => 'staff',
        ]);
        DB::table('pharmacy_staff')->insert([
            'user_id' => $otherStaff->id,
            'pharmacy_id' => $otherPharmacyId,
            'created_by' => $pharmacist->id,
            'created_at' => now(),
        ]);

        $this->withToken($this->pharmacistToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacyId}/staff/{$otherStaff->id}/notifications", [
                'title' => 'Unauthorized alert',
                'body' => 'This alert must not be sent.',
            ])
            ->assertNotFound();

        $this->withToken($this->pharmacistToken)
            ->postJson("/api/v1/pharmacies/{$otherPharmacyId}/staff/{$staff->id}/notifications", [
                'title' => 'Unauthorized alert',
                'body' => 'This alert must not be sent.',
            ])
            ->assertNotFound();

        $owner = User::query()->create([
            'name' => 'Platform Owner',
            'email' => 'owner@example.test',
            'phone' => '+15550000405',
            'password' => Hash::make('test-password'),
            'role' => 'owner',
        ]);
        DB::table('api_tokens')->insert([
            'user_id' => $owner->id,
            'token_hash' => hash('sha256', 'inventory-owner-token'),
            'name' => 'test',
            'expires_at' => now()->addDay(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        $this->withToken('inventory-owner-token')
            ->postJson("/api/v1/pharmacies/{$this->pharmacyId}/staff/{$staff->id}/notifications", [
                'title' => 'Owner alert',
                'body' => 'Only the pharmacist can use the staff alert endpoint.',
            ])
            ->assertForbidden();

        Mail::assertNothingSent();
        $this->assertDatabaseCount('account_notifications', 2);
        $this->assertDatabaseCount('messages', 1);
        $this->assertDatabaseCount('staff_attendance_sessions', 1);
    }

    public function test_pharmacist_can_add_valid_medicine_and_invalid_stock_is_rejected(): void
    {
        $this->withToken($this->pharmacistToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacyId}/inventory", [
                'name' => '  Example medicine  ',
                'generic_name' => 'Example ingredient',
                'barcode' => '1234567890123',
                'batch_number' => 'BATCH-42',
                'quantity' => 18,
                'minimum_stock' => 4,
                'unit' => 'box',
                'expiration_date' => today()->addYear()->toDateString(),
                'purchase_price' => 12.50,
                'selling_price' => 20,
                'supplier' => 'Example supplier',
            ])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Example medicine')
            ->assertJsonPath('data.quantity', 18)
            ->assertJsonPath('data.unit', 'box');

        $this->assertDatabaseHas('pharmacy_medicines', [
            'pharmacy_id' => $this->pharmacyId,
            'name' => 'Example medicine',
            'barcode' => '1234567890123',
        ]);
        $this->assertDatabaseHas('activity_logs', [
            'pharmacy_id' => $this->pharmacyId,
            'action' => 'medicine.created',
        ]);

        $this->withToken($this->pharmacistToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacyId}/inventory", [
                'name' => 'Invalid medicine',
                'quantity' => -1,
                'minimum_stock' => 0,
                'unit' => 'piece',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['quantity']);
    }

    public function test_medicine_requires_barcode_expiry_positive_stock_and_profitable_prices(): void
    {
        $validMedicine = [
            'name' => 'Validation medicine',
            'barcode' => 'VALID-123',
            'quantity' => 10,
            'minimum_stock' => 5,
            'unit' => 'box',
            'expiration_date' => today()->addYear()->toDateString(),
            'purchase_price' => 1.50,
            'selling_price' => 2.00,
        ];
        $invalidCases = [
            'barcode' => [['barcode' => null], 'barcode'],
            'expiration date' => [['expiration_date' => null], 'expiration_date'],
            'zero quantity' => [['quantity' => 0], 'quantity'],
            'zero reorder point' => [['minimum_stock' => 0], 'minimum_stock'],
            'reorder point not below quantity' => [['minimum_stock' => 10], 'minimum_stock'],
            'zero purchase price' => [['purchase_price' => 0], 'purchase_price'],
            'zero selling price' => [['selling_price' => 0], 'selling_price'],
            'selling price not above purchase price' => [['selling_price' => 1.50], 'selling_price'],
        ];

        foreach ($invalidCases as [$overrides, $invalidField]) {
            $this->withToken($this->pharmacistToken)
                ->postJson(
                    "/api/v1/pharmacies/{$this->pharmacyId}/inventory",
                    array_replace($validMedicine, $overrides),
                )
                ->assertUnprocessable()
                ->assertJsonValidationErrors([$invalidField]);
        }

        $this->assertDatabaseCount('pharmacy_medicines', 0);
    }

    public function test_inventory_cannot_be_added_before_pharmacy_approval(): void
    {
        DB::table('pharmacies')->where('id', $this->pharmacyId)->update(['status' => 'review']);

        $this->withToken($this->pharmacistToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacyId}/inventory", [
                'name' => 'Unapproved medicine',
                'quantity' => 5,
                'minimum_stock' => 1,
                'unit' => 'piece',
            ])
            ->assertStatus(409)
            ->assertJsonPath('message', 'Inventory is available after the pharmacy is approved.');

        $this->assertDatabaseCount('pharmacy_medicines', 0);
    }

    public function test_staff_can_use_the_inventory_only_after_being_granted_permission(): void
    {
        $staffId = DB::table('users')->insertGetId([
            'name' => 'Permission Staff', 'email' => 'perm@example.test', 'phone' => '+15550000499', 'password' => 'x', 'role' => 'staff',
        ]);
        DB::table('pharmacy_staff')->insert(['user_id' => $staffId, 'pharmacy_id' => $this->pharmacyId, 'created_at' => now()]);
        DB::table('api_tokens')->insert([
            'user_id' => $staffId, 'token_hash' => hash('sha256', 'perm-token'), 'name' => 'test',
            'expires_at' => now()->addDay(), 'created_at' => now(), 'updated_at' => now(),
        ]);
        $inventory = "/api/v1/pharmacies/{$this->pharmacyId}/inventory";

        $this->withToken('perm-token')->getJson($inventory)->assertNotFound();

        $this->withToken($this->pharmacistToken)
            ->putJson("/api/v1/pharmacies/{$this->pharmacyId}/staff/{$staffId}/permissions", ['permissions' => ['medicines.add']])
            ->assertOk()
            ->assertJsonPath('data.permissions', ['medicines.add', 'medicines.view']);

        $this->withToken('perm-token')->getJson($inventory)->assertOk();
    }
}
