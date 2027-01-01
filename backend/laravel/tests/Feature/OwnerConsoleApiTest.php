<?php

namespace Tests\Feature;

use App\Models\Pharmacy;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class OwnerConsoleApiTest extends TestCase
{
    private string $ownerToken = 'owner-console-test-token';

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
            $table->string('city', 120)->nullable();
            $table->string('phone', 32)->nullable();
            $table->string('license_number', 100)->nullable();
            $table->date('license_expires_at')->nullable();
            $table->string('plan', 40)->default('Basic');
            $table->string('status')->default('review');
            $table->unsignedSmallInteger('employees')->default(0);
            $table->unsignedInteger('orders_this_month')->default(0);
            $table->decimal('rating', 3, 2)->nullable();
            $table->timestamps();
        });
        Schema::create('pharmacy_staff', function (Blueprint $table): void {
            $table->unsignedBigInteger('user_id')->primary();
            $table->unsignedBigInteger('pharmacy_id');
            $table->unsignedBigInteger('created_by')->nullable();
            $table->timestamp('created_at')->useCurrent();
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
        Schema::create('activity_logs', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('actor_id')->nullable();
            $table->unsignedBigInteger('pharmacy_id')->nullable();
            $table->string('action', 80);
            $table->json('metadata')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
        Schema::create('staff_qr_badges', function (Blueprint $table): void {
            $table->unsignedBigInteger('user_id')->primary();
            $table->unsignedBigInteger('pharmacy_id');
            $table->string('token_hash', 64)->unique();
            $table->text('credential_encrypted')->nullable();
            $table->timestamp('revoked_at')->nullable();
            $table->timestamp('updated_at')->nullable();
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

        $owner = User::query()->create([
            'name' => 'Console Owner',
            'email' => 'owner@example.test',
            'phone' => '+15550000101',
            'password' => Hash::make('test-password'),
            'role' => 'owner',
        ]);
        $pharmacist = User::query()->create([
            'name' => 'Pharmacist',
            'email' => 'pharmacist@example.test',
            'phone' => '+15550000102',
            'password' => Hash::make('test-password'),
            'role' => 'pharmacist',
        ]);

        DB::table('api_tokens')->insert([
            [
                'user_id' => $owner->id,
                'token_hash' => hash('sha256', $this->ownerToken),
                'name' => 'test',
                'expires_at' => now()->addDay(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'user_id' => $pharmacist->id,
                'token_hash' => hash('sha256', 'pharmacist-test-token'),
                'name' => 'test',
                'expires_at' => now()->addDay(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);

        Pharmacy::query()->create([
            'owner_id' => $owner->id,
            'name' => 'Review Pharmacy',
            'city' => 'Cairo',
            'license_number' => 'LIC-100',
            'license_expires_at' => today()->addDays(14),
            'status' => 'review',
        ]);
        Pharmacy::query()->create([
            'owner_id' => $owner->id,
            'name' => 'Active Pharmacy',
            'city' => 'Giza',
            'license_expires_at' => today()->addDays(45),
            'status' => 'active',
        ]);
        Pharmacy::query()->create([
            'owner_id' => $owner->id,
            'name' => 'Suspended Pharmacy',
            'city' => 'Alexandria',
            'status' => 'suspended',
        ]);
    }

    public function test_owner_console_reads_database_and_persists_review_actions(): void
    {
        $this->getJson('/api/v1/dashboard/summary')->assertUnauthorized();
        $this->withToken('pharmacist-test-token')
            ->getJson('/api/v1/dashboard/summary')
            ->assertForbidden();

        $this->withToken($this->ownerToken)
            ->getJson('/api/v1/dashboard/summary')
            ->assertOk()
            ->assertJsonPath('data.total', 3)
            ->assertJsonPath('data.active', 1)
            ->assertJsonPath('data.pending', 1)
            ->assertJsonPath('data.suspended', 1)
            ->assertJsonPath('data.licenses_expiring_30_days', 1)
            ->assertJsonPath('data.licenses_expiring_60_days', 2);

        $this->withToken($this->ownerToken)
            ->getJson('/api/v1/pharmacies?status=review&page=1&limit=10')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.owner_name', 'Console Owner');

        $this->withToken($this->ownerToken)
            ->getJson('/api/v1/pharmacies?license_within_days=60')
            ->assertOk()
            ->assertJsonPath('meta.total', 2);

        $this->withToken($this->ownerToken)
            ->getJson('/api/v1/pharmacies/1')
            ->assertOk()
            ->assertJsonPath('data.license_number', 'LIC-100');

        $this->withToken($this->ownerToken)
            ->patchJson('/api/v1/pharmacies/1/review', ['action' => 'reject'])
            ->assertOk()
            ->assertJsonPath('data.status', 'rejected');

        $this->assertDatabaseHas('pharmacies', ['id' => 1, 'status' => 'rejected']);
        $this->assertDatabaseHas('activity_logs', [
            'pharmacy_id' => 1,
            'action' => 'pharmacy.rejected',
        ]);
    }

    public function test_platform_owner_uses_a_separate_login_from_regular_accounts(): void
    {
        $ownerCredentials = [
            'identifier' => 'owner@example.test',
            'password' => 'test-password',
        ];
        $pharmacistCredentials = [
            'identifier' => 'pharmacist@example.test',
            'password' => 'test-password',
        ];

        $this->postJson('/api/v1/auth/login', $ownerCredentials)
            ->assertUnauthorized()
            ->assertJsonPath('message', 'The provided credentials are incorrect.');
        $this->postJson('/api/v1/auth/platform-login', $ownerCredentials)
            ->assertOk()
            ->assertJsonPath('data.user.role', 'owner');
        $this->postJson('/api/v1/auth/platform-login', $pharmacistCredentials)
            ->assertUnauthorized();
        $this->postJson('/api/v1/auth/login', $pharmacistCredentials)
            ->assertOk()
            ->assertJsonPath('data.user.role', 'pharmacist');
    }

    public function test_owner_lists_new_pharmacies_registered_by_other_accounts(): void
    {
        $pharmacist = User::query()->where('role', 'pharmacist')->firstOrFail();
        $newPharmacy = Pharmacy::query()->create([
            'owner_id' => $pharmacist->id,
            'name' => 'Newly Registered Pharmacy',
            'city' => 'Mansoura',
            'status' => 'review',
        ]);

        $this->withToken($this->ownerToken)
            ->getJson('/api/v1/pharmacies?page=1&limit=100')
            ->assertOk()
            ->assertJsonPath('meta.total', 4)
            ->assertJsonFragment([
                'id' => $newPharmacy->id,
                'name' => 'Newly Registered Pharmacy',
                'owner_name' => 'Pharmacist',
            ]);

        $this->withToken('pharmacist-test-token')
            ->getJson('/api/v1/pharmacies?page=1&limit=100')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.name', 'Newly Registered Pharmacy');
    }

    public function test_owner_can_filter_accounts_by_role(): void
    {
        User::query()->create([
            'name' => 'Staff account',
            'email' => 'staff@example.test',
            'phone' => '+15550000105',
            'password' => Hash::make('test-password'),
            'role' => 'staff',
        ]);

        $this->withToken($this->ownerToken)
            ->getJson('/api/v1/accounts')
            ->assertOk()
            ->assertJsonPath('meta.total', 2)
            ->assertJsonMissing(['role' => 'staff']);

        $this->withToken($this->ownerToken)
            ->getJson('/api/v1/accounts?role=pharmacist')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.role', 'pharmacist')
            ->assertJsonPath('data.0.name', 'Pharmacist');

        $this->withToken($this->ownerToken)
            ->getJson('/api/v1/accounts?role=staff')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['role']);

        $this->withToken($this->ownerToken)
            ->getJson('/api/v1/accounts?role=invalid')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['role']);
    }

    public function test_pharmacy_employee_count_matches_linked_staff_and_identifies_its_pharmacist(): void
    {
        $pharmacist = User::query()->where('role', 'pharmacist')->firstOrFail();
        $pharmacy = Pharmacy::query()->create([
            'owner_id' => $pharmacist->id,
            'name' => 'Pharmacist Pharmacy',
            'city' => 'Mansoura',
            'status' => 'active',
        ]);
        $staff = User::query()->create([
            'name' => 'Assigned Staff',
            'email' => 'assigned-staff@example.test',
            'phone' => '+15550000106',
            'password' => Hash::make('test-password'),
            'role' => 'staff',
        ]);
        DB::table('pharmacy_staff')->insert([
            'user_id' => $staff->id,
            'pharmacy_id' => $pharmacy->id,
            'created_by' => $pharmacist->id,
            'created_at' => now(),
        ]);

        $this->withToken($this->ownerToken)
            ->getJson("/api/v1/pharmacies/{$pharmacy->id}")
            ->assertOk()
            ->assertJsonPath('data.employees', 1)
            ->assertJsonPath('data.owner_name', 'Pharmacist')
            ->assertJsonPath('data.owner_email', 'pharmacist@example.test');

        $pharmacyList = $this->withToken($this->ownerToken)
            ->getJson('/api/v1/pharmacies?limit=100')
            ->assertOk()
            ->json('data');
        $listedPharmacy = collect($pharmacyList)->firstWhere('id', $pharmacy->id);

        $this->assertNotNull($listedPharmacy);
        $this->assertSame(1, $listedPharmacy['employees']);
        $this->assertSame('Pharmacist', $listedPharmacy['owner_name']);
    }

    public function test_owner_cannot_deactivate_the_last_active_platform_owner(): void
    {
        $this->withToken($this->ownerToken)
            ->patchJson('/api/v1/accounts/1', ['is_active' => false])
            ->assertStatus(409)
            ->assertJsonPath('message', 'The last active platform owner cannot be deactivated.');

        $this->assertDatabaseHas('users', ['id' => 1, 'is_active' => true]);
    }

    public function test_owner_can_deactivate_and_reactivate_accounts_but_not_the_last_owner(): void
    {
        $this->withToken('pharmacist-test-token')
            ->getJson('/api/v1/accounts')
            ->assertForbidden();

        $this->withToken($this->ownerToken)
            ->getJson('/api/v1/accounts?search=Pharmacist')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.role', 'pharmacist')
            ->assertJsonPath('data.0.is_active', true);

        $this->withToken($this->ownerToken)
            ->patchJson('/api/v1/accounts/2', ['is_active' => false])
            ->assertOk()
            ->assertJsonPath('data.is_active', false);

        $this->assertDatabaseHas('users', ['id' => 2, 'is_active' => false]);
        $this->assertDatabaseMissing('api_tokens', ['user_id' => 2]);
        $this->withToken('pharmacist-test-token')
            ->getJson('/api/v1/me')
            ->assertUnauthorized();
        $this->postJson('/api/v1/auth/login', [
            'identifier' => 'pharmacist@example.test',
            'password' => 'test-password',
        ])->assertForbidden();

        $this->withToken($this->ownerToken)
            ->patchJson('/api/v1/accounts/2', ['is_active' => true])
            ->assertOk()
            ->assertJsonPath('data.is_active', true);
        $this->postJson('/api/v1/auth/login', [
            'identifier' => 'pharmacist@example.test',
            'password' => 'test-password',
        ])->assertOk();

        $this->withToken($this->ownerToken)
            ->patchJson('/api/v1/accounts/1', ['is_active' => false])
            ->assertStatus(409)
            ->assertJsonPath('message', 'The last active platform owner cannot be deactivated.');

        $this->assertDatabaseHas('activity_logs', ['action' => 'account.deactivated']);
        $this->assertDatabaseHas('activity_logs', ['action' => 'account.reactivated']);
    }

    public function test_owner_sends_in_app_only_notification_to_selected_account(): void
    {
        Mail::fake();

        $this->withToken($this->ownerToken)
            ->postJson('/api/v1/accounts/2/notifications', [
                'title' => 'Pharmacy update',
                'body' => 'Your account has an important update.',
            ])
            ->assertCreated()
            ->assertJsonPath('data.email_sent', false);

        Mail::assertNothingSent();

        $this->withToken('pharmacist-test-token')
            ->getJson('/api/v1/notifications')
            ->assertOk()
            ->assertJsonPath('meta.total_count', 1)
            ->assertJsonPath('data.0.title', 'Pharmacy update')
            ->assertJsonPath('data.0.body', 'Your account has an important update.')
            ->assertJsonPath('data.0.email_sent_at', null);

        $this->withToken('pharmacist-test-token')
            ->patchJson('/api/v1/notifications/1/read')
            ->assertOk();

        $this->withToken('pharmacist-test-token')
            ->getJson('/api/v1/notifications')
            ->assertOk()
            ->assertJsonPath('meta.total_count', 1)
            ->assertJsonPath('data.0.read_at', fn ($value): bool => is_string($value));
    }

    public function test_accounts_without_email_receive_in_app_notifications(): void
    {
        $recipient = User::query()->create([
            'name' => 'Staff without email',
            'email' => null,
            'phone' => '+15550000103',
            'password' => Hash::make('test-password'),
            'role' => 'staff',
        ]);

        $this->withToken($this->ownerToken)
            ->postJson("/api/v1/accounts/{$recipient->id}/notifications", [
                'title' => 'Update',
                'body' => 'Account update.',
            ])
            ->assertCreated()
            ->assertJsonPath('data.in_app_sent', true);

        $this->assertDatabaseCount('account_notifications', 1);
    }

    public function test_generated_staff_alias_notifications_are_in_app_only(): void
    {
        Mail::fake();
        $staff = User::query()->create([
            'name' => 'Generated Alias Staff',
            'email' => 'generated-staff-123@gmail.com',
            'phone' => '+15550000104',
            'password' => Hash::make('test-password'),
            'role' => 'staff',
        ]);
        DB::table('pharmacy_staff')->insert([
            'user_id' => $staff->id,
            'pharmacy_id' => DB::table('pharmacies')->where('status', 'active')->value('id'),
            'created_at' => now(),
        ]);
        DB::table('api_tokens')->insert([
            'user_id' => $staff->id,
            'token_hash' => hash('sha256', 'generated-alias-staff-token'),
            'name' => 'test',
            'expires_at' => now()->addDay(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->withToken($this->ownerToken)
            ->postJson("/api/v1/accounts/{$staff->id}/notifications", [
                'title' => 'Staff update',
                'body' => 'Please check the pharmacy dashboard.',
            ])
            ->assertCreated()
            ->assertJsonPath('data.email_sent', false)
            ->assertJsonPath('data.in_app_sent', true);

        Mail::assertNothingSent();
        $this->withToken('generated-alias-staff-token')
            ->getJson('/api/v1/notifications')
            ->assertOk()
            ->assertJsonPath('data.0.title', 'Staff update');
    }

    public function test_deleted_notifications_are_hidden_from_recipient_but_still_counted_for_owner(): void
    {
        $this->withToken($this->ownerToken)
            ->postJson('/api/v1/accounts/2/notifications', ['title' => 'Hello', 'body' => 'Test'])
            ->assertCreated();

        $this->withToken('pharmacist-test-token')
            ->deleteJson('/api/v1/notifications')
            ->assertOk()
            ->assertJsonPath('data.deleted', 1);

        $this->withToken('pharmacist-test-token')
            ->getJson('/api/v1/notifications')
            ->assertOk()
            ->assertJsonPath('meta.total_count', 0);

        $this->assertDatabaseHas('account_notifications', ['recipient_id' => 2, 'status' => 'deleted']);

        $this->withToken($this->ownerToken)
            ->getJson('/api/v1/accounts/notification-stats')
            ->assertOk()
            ->assertJsonPath('data.2.sent', 1);
    }
}
