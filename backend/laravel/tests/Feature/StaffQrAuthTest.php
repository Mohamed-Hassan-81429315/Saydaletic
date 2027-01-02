<?php

namespace Tests\Feature;

use App\Models\Pharmacy;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class StaffQrAuthTest extends TestCase
{
    private string $ownerToken = 'staff-qr-owner-token';

    private User $owner;

    private Pharmacy $pharmacy;
    
    protected function tearDown(): void
{
    CarbonImmutable::setTestNow();

    parent::tearDown();
}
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
            $table->json('weekly_schedule')->nullable();
            $table->decimal('late_deduction_amount', 10, 2)->default(0);
            $table->timestamp('created_at')->useCurrent();
        });
        Schema::create('staff_qr_badges', function (Blueprint $table): void {
            $table->unsignedBigInteger('user_id')->primary();
            $table->unsignedBigInteger('pharmacy_id');
            $table->string('token_hash', 64)->unique();
            $table->text('credential_encrypted')->nullable();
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
        $encryptedCredential = DB::table('staff_qr_badges')->where('user_id', $staffId)->value('credential_encrypted');
        $this->assertNotNull($encryptedCredential);
        $this->assertNotSame($oldCredential, $encryptedCredential);
        $this->assertSame($oldCredential, Crypt::decryptString($encryptedCredential));
        $this->assertGreaterThan(now()->addDays(89)->timestamp, strtotime($created->json('data.badge.expires_at')));
        $this->withToken($this->ownerToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff")
            ->assertOk()
            ->assertJsonPath('data.0.email', 'shift-pharmacist-123@gmail.com')
            ->assertJsonPath('data.0.notification_count', 0);
        $this->withToken($this->ownerToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff/{$staffId}/qr-badge")
            ->assertOk()
            ->assertJsonPath('data.badge.credential', $oldCredential);
        $this->assertDatabaseHas('staff_qr_badges', ['user_id' => $staffId, 'token_hash' => $oldHash]);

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
        $this->assertNull(DB::table('staff_qr_badges')->where('user_id', $staffId)->value('credential_encrypted'));
        $this->withToken($this->ownerToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff/{$staffId}/qr-badge")
            ->assertNotFound();
        $this->postJson('/api/v1/auth/staff/qr', ['credential' => $replacement])->assertUnauthorized();
        $this->withToken($newLogin)->getJson('/api/v1/me')->assertUnauthorized();
    }

    public function test_legacy_badge_without_a_recoverable_credential_requires_reissue(): void
    {
        $created = $this->withToken($this->ownerToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff", [
                'name' => 'Legacy Badge Staff',
                'phone' => '+15550000043',
                'email' => 'legacy-badge-123@gmail.com',
            ])
            ->assertCreated();
        $staffId = $created->json('data.user.id');
        DB::table('staff_qr_badges')->where('user_id', $staffId)->update(['credential_encrypted' => null]);

        $this->withToken($this->ownerToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff/{$staffId}/qr-badge")
            ->assertStatus(409)
            ->assertJsonPath('code', 'badge_credential_unavailable');
    }

    public function test_pharmacist_cannot_view_staff_badges_from_another_pharmacy(): void
    {
        $created = $this->withToken($this->ownerToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff", [
                'name' => 'Scoped Badge Staff',
                'phone' => '+15550000044',
                'email' => 'scoped-badge-123@gmail.com',
            ])
            ->assertCreated();
        $staffId = $created->json('data.user.id');
        $otherPharmacy = Pharmacy::query()->create([
            'owner_id' => $this->owner->id,
            'name' => 'Another Pharmacy',
            'status' => 'active',
        ]);

        $this->withToken($this->ownerToken)
            ->getJson("/api/v1/pharmacies/{$otherPharmacy->id}/staff/{$staffId}/qr-badge")
            ->assertNotFound();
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

    public function test_staff_login_heartbeat_and_logout_record_attendance(): void
    {
        $created = $this->withToken($this->ownerToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff", [
                'name' => 'Attendance Staff',
                'phone' => '+15550000039',
                'email' => 'attendance-staff-123@gmail.com',
            ])
            ->assertCreated();
        $staffId = $created->json('data.user.id');
        $credential = $created->json('data.badge.credential');
        $token = $this->postJson('/api/v1/auth/staff/qr', ['credential' => $credential])
            ->assertOk()
            ->json('data.token');

        $session = DB::table('staff_attendance_sessions')->where('user_id', $staffId)->first();
        $this->assertNotNull($session);
        $this->assertNull($session->ended_at);
        $now = CarbonImmutable::now('UTC');
        DB::table('staff_attendance_sessions')->where('id', $session->id)->update([
            'started_at' => $now->subMinute(),
            'last_seen_at' => $now,
        ]);
        $this->withToken($this->ownerToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacy->id}/attendance?timezone=UTC")
            ->assertOk()
            ->assertJsonPath('data.today.staff.0.is_clocked_in', true);

        $this->withToken($token)->postJson('/api/v1/attendance/heartbeat')->assertOk();
        $this->withToken($token)->postJson('/api/v1/auth/logout')->assertOk();

        $session = DB::table('staff_attendance_sessions')->where('id', $session->id)->first();
        $this->assertNotNull($session->ended_at);
        $this->assertDatabaseMissing('api_tokens', ['token_hash' => hash('sha256', $token)]);

        $this->withToken($this->ownerToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacy->id}/attendance?timezone=UTC")
            ->assertOk()
            ->assertHeader('Cache-Control', 'no-store, private')
            ->assertJsonPath('data.today.staff.0.is_clocked_in', false);
    }

    public function test_staff_can_view_only_their_own_today_and_month_attendance_summary(): void
    {
        $created = $this->withToken($this->ownerToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff", [
                'name' => 'Summary Staff',
                'phone' => '+15550000043',
                'email' => 'summary-staff-123@gmail.com',
            ])
            ->assertCreated();
        $staffId = $created->json('data.user.id');

        $now = CarbonImmutable::now('UTC')
            ->startOfMonth()
            ->addDays(14)
            ->setTime(12, 0);

        CarbonImmutable::setTestNow($now);

        // Keep the owner's test token valid under the frozen clock.
        DB::table('api_tokens')
            ->where('token_hash', hash('sha256', $this->ownerToken))
            ->update(['expires_at' => $now->addDay()]);

        $token = $this->postJson('/api/v1/auth/staff/qr', [
            'credential' => $created->json('data.badge.credential'),
        ])->assertOk()->json('data.token');

        // Simulate today's four-hour shift (08:00–12:00).
        $todayStart = $now->startOfDay()->addHours(8);
        $apiTokenId = DB::table('api_tokens')
            ->where('token_hash', hash('sha256', $token))
            ->value('id');

        DB::table('staff_attendance_sessions')
            ->where('api_token_id', $apiTokenId)
            ->update([
                'started_at' => $todayStart,
                'last_seen_at' => $now,
                'updated_at' => $now,
            ]);

        $previousWorkDay = $now->startOfDay()->subDay()->addHours(8);
        DB::table('staff_attendance_sessions')->insert([
            'user_id' => $staffId,
            'pharmacy_id' => $this->pharmacy->id,
            'api_token_id' => 999998,
            'started_at' => $previousWorkDay,
            'last_seen_at' => $previousWorkDay->addHours(4),
            'ended_at' => $previousWorkDay->addHours(4),
            'created_at' => $previousWorkDay,
            'updated_at' => $previousWorkDay->addHours(4),
        ]);

        $summary = $this->withToken($token)
            ->getJson('/api/v1/attendance/me?timezone=UTC')
            ->assertOk()
            ->assertHeader('Cache-Control', 'no-store, private')
            ->json('data');

        $this->assertSame($staffId, $summary['today']['user_id']);
        $this->assertSame(1, $summary['today']['work_days']);
        $this->assertEquals(2, $summary['month']['work_days']);
        $this->assertEquals(
            round(($summary['today']['total_hours'] + 4) / 2, 2),
            $summary['month']['average_hours_per_work_day']
        );

        $this->withToken($this->ownerToken)
            ->getJson('/api/v1/attendance/me?timezone=UTC')
            ->assertForbidden();
        $this->withToken($token)
            ->getJson("/api/v1/pharmacies/{$this->pharmacy->id}/attendance?timezone=UTC")
            ->assertNotFound();
        $this->withToken($token)
            ->getJson('/api/v1/attendance/me')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['timezone']);
    }

    public function test_inactive_staff_session_is_automatically_closed_and_token_revoked(): void
    {
        $created = $this->withToken($this->ownerToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff", [
                'name' => 'Inactive Attendance Staff',
                'phone' => '+15550000040',
                'email' => 'inactive-attendance-123@gmail.com',
            ])
            ->assertCreated();
        $staffId = $created->json('data.user.id');
        $token = $this->postJson('/api/v1/auth/staff/qr', [
            'credential' => $created->json('data.badge.credential'),
        ])->assertOk()->json('data.token');
        $session = DB::table('staff_attendance_sessions')->where('user_id', $staffId)->first();
        $lastSeenAt = CarbonImmutable::now('UTC')->subMinutes(16);
        DB::table('staff_attendance_sessions')->where('id', $session->id)->update([
            'last_seen_at' => $lastSeenAt,
        ]);

        $this->withToken($token)->getJson('/api/v1/me')->assertUnauthorized();

        $session = DB::table('staff_attendance_sessions')->where('id', $session->id)->first();
        $this->assertSame(
            $lastSeenAt->addMinutes(15)->format('Y-m-d H:i:s'),
            CarbonImmutable::parse($session->ended_at, 'UTC')->format('Y-m-d H:i:s')
        );
        $this->assertDatabaseMissing('api_tokens', ['token_hash' => hash('sha256', $token)]);
    }

    public function test_attendance_report_merges_overlapping_sessions_and_calculates_workday_average(): void
    {
        $created = $this->withToken($this->ownerToken)
            ->postJson("/api/v1/pharmacies/{$this->pharmacy->id}/staff", [
                'name' => 'Report Attendance Staff',
                'phone' => '+15550000041',
                'email' => 'report-attendance-123@gmail.com',
            ])
            ->assertCreated();
        $staffId = $created->json('data.user.id');
        $this->postJson('/api/v1/auth/staff/qr', [
            'credential' => $created->json('data.badge.credential'),
        ])->assertOk();
        $session = DB::table('staff_attendance_sessions')->where('user_id', $staffId)->first();
        $reportDay = CarbonImmutable::now('UTC')->subDay()->startOfDay();
        $firstStart = $reportDay->addHours(8);
        $firstEnd = $reportDay->addHours(12);
        DB::table('staff_attendance_sessions')->where('id', $session->id)->update([
            'started_at' => $firstStart,
            'last_seen_at' => $firstEnd,
            'ended_at' => $firstEnd,
        ]);
        DB::table('staff_attendance_sessions')->insert([
            'user_id' => $staffId,
            'pharmacy_id' => $this->pharmacy->id,
            'api_token_id' => 999999,
            'started_at' => $reportDay->addHours(10),
            'last_seen_at' => $reportDay->addHours(14),
            'ended_at' => $reportDay->addHours(14),
            'created_at' => $firstStart,
            'updated_at' => $firstEnd,
        ]);

        $report = $this->withToken($this->ownerToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacy->id}/attendance?from={$reportDay->toDateString()}&to={$reportDay->toDateString()}&timezone=UTC")
            ->assertOk()
            ->json('data.period.staff.0');

        $this->assertSame($staffId, $report['user_id']);
        $this->assertSame(1, $report['work_days']);
        $this->assertEquals(6, $report['total_hours']);
        $this->assertEquals(6, $report['average_hours_per_work_day']);
        $this->assertSame($firstStart->toIso8601String(), $report['first_login_at']);
    }

    public function test_attendance_report_requires_a_complete_period_and_pharmacy_ownership(): void
    {
        $this->withToken($this->ownerToken)
            ->getJson("/api/v1/pharmacies/{$this->pharmacy->id}/attendance?from=2026-01-01&timezone=UTC")
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['period']);

        $otherOwner = User::query()->create([
            'name' => 'Other Owner',
            'email' => 'attendance-other@example.test',
            'phone' => '+15550000042',
            'password' => Hash::make('owner-password'),
            'role' => 'pharmacist',
        ]);
        DB::table('api_tokens')->insert([
            'user_id' => $otherOwner->id,
            'token_hash' => hash('sha256', 'attendance-other-owner-token'),
            'name' => 'test',
            'expires_at' => now()->addDay(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        $this->withToken('attendance-other-owner-token')
            ->getJson("/api/v1/pharmacies/{$this->pharmacy->id}/attendance?timezone=UTC")
            ->assertNotFound();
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
