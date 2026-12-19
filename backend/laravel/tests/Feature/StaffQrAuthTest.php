<?php

namespace Tests\Feature;

use App\Models\Pharmacy;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class StaffQrAuthTest extends TestCase
{
    private string $ownerToken = 'staff-qr-owner-token';

    private User $owner;

    private Pharmacy $pharmacy;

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
            $table->string('status')->default('review');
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
            $table->unsignedBigInteger('issued_by')->nullable();
            $table->timestamp('expires_at');
            $table->timestamp('revoked_at')->nullable();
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
        Schema::create('sessions', function (Blueprint $table): void {
            $table->string('id')->primary();
            $table->unsignedBigInteger('user_id')->nullable();
        });
        Schema::create('password_reset_codes', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('user_id')->nullable();
        });
        Schema::create('password_reset_tokens', function (Blueprint $table): void {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });
        Schema::create('activity_logs', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('actor_id')->nullable();
            $table->unsignedBigInteger('pharmacy_id')->nullable();
            $table->string('action', 80);
            $table->json('metadata')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });

        $this->owner = User::query()->create([
            'name' => 'Pharmacy Owner',
            'email' => 'owner@example.test',
            'phone' => '+15550000031',
            'password' => Hash::make('owner-password'),
            'role' => 'pharmacist',
        ]);
        $this->pharmacy = Pharmacy::query()->create([
            'owner_id' => $this->owner->id,
            'name' => 'Active Pharmacy',
            'status' => 'active',
        ]);
        DB::table('api_tokens')->insert([
            'user_id' => $this->owner->id,
            'token_hash' => hash('sha256', $this->ownerToken),
            'name' => 'test',
            'expires_at' => now()->addDay(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function test_owner_can_issue_login_reissue_and_revoke_a_hashed_staff_badge(): void
    {
        $created = $this->withToken($this->ownerToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff", [
                'name' => 'Shift Pharmacist',
                'phone' => '+15550000032',
                'email' => 'shift-pharmacist-123@gmail.com',
            ])
            ->assertCreated()
            ->assertJsonPath('data.user.role', 'staff')
            ->assertJsonPath('data.user.email', 'shift-pharmacist-123@gmail.com');

        $staffId = $created->json('data.user.id');
        $oldCredential = $created->json('data.badge.credential');
        $oldHash = hash('sha256', substr($oldCredential, strlen('Pharmora-STAFF:v1:')));
        $this->assertDatabaseHas('staff_qr_badges', ['user_id' => $staffId, 'token_hash' => $oldHash]);
        $this->assertDatabaseMissing('staff_qr_badges', ['token_hash' => $oldCredential]);
        $this->assertGreaterThan(now()->addDays(89)->timestamp, strtotime($created->json('data.badge.expires_at')));
        $this->withToken($this->ownerToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff")
            ->assertOk()
            ->assertJsonPath('data.0.email', 'shift-pharmacist-123@gmail.com');

        $login = $this->postJson('/api/v1/auth/staff/qr', ['credential' => $oldCredential])
            ->assertOk()
            ->assertJsonPath('data.user.role', 'staff');
        $oldSessionToken = $login->json('data.token');

        $replacement = $this->withToken($this->ownerToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff/{$staffId}/qr-badge")
            ->assertOk()
            ->json('data.badge.credential');
        $this->assertDatabaseCount('api_tokens', 1);
        $this->postJson('/api/v1/auth/staff/qr', ['credential' => $oldCredential])->assertUnauthorized();

        $newLogin = $this->postJson('/api/v1/auth/staff/qr', ['credential' => $replacement])
            ->assertOk()
            ->json('data.token');
        $this->assertNotSame($oldSessionToken, $newLogin);

        $this->withToken($this->ownerToken)
            ->deleteJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff/{$staffId}/qr-badge")
            ->assertOk();
        $this->assertDatabaseCount('api_tokens', 1);
        $this->assertNotNull(DB::table('staff_qr_badges')->where('user_id', $staffId)->value('revoked_at'));
        $this->postJson('/api/v1/auth/staff/qr', ['credential' => $replacement])->assertUnauthorized();
        $this->withToken($newLogin)->getJson('/api/v1/me')->assertUnauthorized();
    }

    public function test_owner_can_permanently_delete_staff_and_revoke_all_access(): void
    {
        $created = $this->withToken($this->ownerToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff", [
                'name' => 'Staff Member To Remove',
                'phone' => '+15550000037',
                'email' => 'staff-remove-123@gmail.com',
            ])
            ->assertCreated();
        $staffId = $created->json('data.user.id');
        $credential = $created->json('data.badge.credential');
        $staffToken = $this->postJson('/api/v1/auth/staff/qr', ['credential' => $credential])
            ->assertOk()
            ->json('data.token');
        DB::table('sessions')->insert(['id' => 'staff-session', 'user_id' => $staffId]);
        DB::table('password_reset_codes')->insert(['user_id' => $staffId]);
        DB::table('password_reset_tokens')->insert([
            'email' => 'staff-remove-123@gmail.com',
            'token' => 'temporary-reset-token',
            'created_at' => now(),
        ]);

        $this->withToken($this->ownerToken)
            ->deleteJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff/{$staffId}")
            ->assertOk()
            ->assertJsonPath('message', 'Staff account permanently deleted.');

        $this->assertDatabaseMissing('users', ['id' => $staffId]);
        $this->assertDatabaseMissing('pharmacy_staff', ['user_id' => $staffId]);
        $this->assertDatabaseMissing('staff_qr_badges', ['user_id' => $staffId]);
        $this->assertDatabaseMissing('api_tokens', ['user_id' => $staffId]);
        $this->assertDatabaseMissing('sessions', ['user_id' => $staffId]);
        $this->assertDatabaseMissing('password_reset_codes', ['user_id' => $staffId]);
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => 'staff-remove-123@gmail.com']);
        $this->assertDatabaseHas('activity_logs', [
            'actor_id' => $this->owner->id,
            'action' => 'staff.account_deleted',
        ]);
        $this->postJson('/api/v1/auth/staff/qr', ['credential' => $credential])->assertUnauthorized();
        $this->withToken($staffToken)->getJson('/api/v1/me')->assertUnauthorized();
    }

    public function test_owner_cannot_delete_a_staff_member_from_another_pharmacy(): void
    {
        $created = $this->withToken($this->ownerToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff", [
                'name' => 'Protected Staff Member',
                'phone' => '+15550000038',
                'email' => 'protected-member-123@gmail.com',
            ])
            ->assertCreated();
        $staffId = $created->json('data.user.id');
        $otherPharmacy = Pharmacy::query()->create([
            'owner_id' => $this->owner->id,
            'name' => 'Another Pharmacy',
            'status' => 'active',
        ]);

        $this->withToken($this->ownerToken)
            ->deleteJson("/api/v1/pharmacies/{$otherPharmacy->id}/staff/{$staffId}")
            ->assertNotFound();

        $this->assertDatabaseHas('users', ['id' => $staffId, 'role' => 'staff']);
        $this->assertDatabaseHas('pharmacy_staff', [
            'user_id' => $staffId,
            'pharmacy_id' => $this->pharmacy->id,
        ]);
    }

    public function test_staff_email_must_match_generated_name_and_three_digit_gmail_format(): void
    {
        $payload = [
            'name' => 'Generated Alias Staff',
            'phone' => '+15550000036',
        ];

        $this->withToken($this->ownerToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff", $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        $this->withToken($this->ownerToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff", [
                ...$payload,
                'email' => 'generated-alias-staff@gmail.com',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        $this->withToken($this->ownerToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff", [
                ...$payload,
                'email' => 'generated-alias-staff-1234@gmail.com',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        $this->assertDatabaseCount('pharmacy_staff', 0);
    }

    public function test_staff_name_and_phone_must_not_duplicate_existing_staff(): void
    {
        $this->withToken($this->ownerToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff", [
                'name' => 'Existing Staff',
                'phone' => '+15550000037',
                'email' => 'existing-staff-123@gmail.com',
            ])
            ->assertCreated();

        $this->withToken($this->ownerToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff", [
                'name' => ' existing   staff ',
                'phone' => '+15550000038',
                'email' => 'existing-staff-456@gmail.com',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name']);

        $this->withToken($this->ownerToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff", [
                'name' => 'Different Staff',
                'phone' => '+15550000037',
                'email' => 'different-staff-456@gmail.com',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['phone']);

        $this->assertDatabaseCount('pharmacy_staff', 1);
    }

    public function test_staff_badges_cannot_be_created_by_another_pharmacy_or_before_approval(): void
    {
        $otherOwner = User::query()->create([
            'name' => 'Other Owner',
            'email' => 'other@example.test',
            'phone' => '+15550000033',
            'password' => Hash::make('owner-password'),
            'role' => 'pharmacist',
        ]);
        DB::table('api_tokens')->insert([
            'user_id' => $otherOwner->id,
            'token_hash' => hash('sha256', 'other-owner-token'),
            'name' => 'test',
            'expires_at' => now()->addDay(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->withToken('other-owner-token')
            ->postJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff", [
                'name' => 'Unauthorized Staff',
                'phone' => '+15550000034',
            ])
            ->assertNotFound();

        $this->pharmacy->update(['status' => 'review']);
        $this->withToken($this->ownerToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff", [
                'name' => 'Pending Staff',
                'phone' => '+15550000035',
            ])
            ->assertStatus(409);

        $this->assertDatabaseCount('pharmacy_staff', 0);
        $this->assertDatabaseCount('staff_qr_badges', 0);
    }
}
