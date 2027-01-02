<?php

namespace Tests\Feature;

use App\Models\Pharmacy;
use App\Models\User;
use App\Services\StaffAttendanceService;
use Carbon\CarbonImmutable;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class PharmacyDashboardReportsApiTest extends TestCase
{
    private string $managerToken = 'dashboard-reports-manager-token';

    private User $manager;

    private Pharmacy $pharmacy;

    protected function setUp(): void
    {
        parent::setUp();
        CarbonImmutable::setTestNow(CarbonImmutable::parse('2027-03-31 12:00:00', 'UTC'));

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
            $table->json('weekly_schedule')->nullable();
            $table->decimal('late_deduction_amount', 10, 2)->default(0);
            $table->timestamp('created_at')->useCurrent();
        });
        Schema::create('pharmacy_medicines', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('pharmacy_id');
            $table->string('name', 160);
            $table->string('barcode', 64)->nullable();
            $table->string('batch_number', 80)->nullable();
            $table->unsignedInteger('quantity')->default(0);
            $table->date('expiration_date')->nullable();
        });
        Schema::create('sales', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('pharmacy_id');
            $table->unsignedBigInteger('cashier_id')->nullable();
            $table->string('client_ref', 64);
            $table->string('cashier_name', 120)->nullable();
            $table->string('cashier_role', 32)->nullable();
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
        Schema::create('pharmacy_attendance_settings', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('pharmacy_id')->unique();
            $table->unsignedSmallInteger('grace_minutes')->default(10);
            $table->string('timezone', 64)->default('UTC');
            $table->timestamps();
        });
        Schema::create('staff_late_deductions', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('pharmacy_id');
            $table->unsignedBigInteger('user_id');
            $table->date('attendance_date');
            $table->time('scheduled_start');
            $table->timestamp('actual_started_at');
            $table->unsignedSmallInteger('late_minutes');
            $table->unsignedSmallInteger('grace_minutes');
            $table->string('timezone', 64);
            $table->decimal('amount', 10, 2);
            $table->timestamps();
            $table->unique(['pharmacy_id', 'user_id', 'attendance_date']);
        });
        Schema::create('activity_logs', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('actor_id')->nullable();
            $table->unsignedBigInteger('pharmacy_id')->nullable();
            $table->string('action', 80);
            $table->json('metadata')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });

        $this->manager = $this->createUser('Pharmacy Manager', 'manager@example.test', '+15550000101', 'pharmacist');
        $this->pharmacy = Pharmacy::query()->create([
            'owner_id' => $this->manager->id,
            'name' => 'Test Pharmacy',
            'status' => 'active',
        ]);
        DB::table('api_tokens')->insert([
            'user_id' => $this->manager->id,
            'token_hash' => hash('sha256', $this->managerToken),
            'name' => 'test',
            'expires_at' => now()->addDay(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    protected function tearDown(): void
    {
        CarbonImmutable::setTestNow();
        parent::tearDown();
    }

    public function test_reports_exclude_restored_invoices_and_include_calendar_month_expiries(): void
    {
        $staff = $this->createUser('Sales Staff', 'staff@example.test', '+15550000102', 'staff');
        DB::table('pharmacy_staff')->insert([
            'user_id' => $staff->id,
            'pharmacy_id' => $this->pharmacy->id,
            'weekly_schedule' => json_encode([['day_of_week' => 3, 'start_time' => '08:00']], JSON_THROW_ON_ERROR),
            'late_deduction_amount' => 0,
        ]);
        $this->insertSale($staff, 'SALE-1', 30, null);
        $this->insertSale($staff, 'SALE-2', 100, now(), 'Restored by Manager');
        $this->insertSale($staff, 'SALE-3', 20, null, null, 'card');
        DB::table('pharmacy_medicines')->insert([
            [
                'pharmacy_id' => $this->pharmacy->id,
                'name' => 'Expires at three months',
                'batch_number' => 'B-1',
                'quantity' => 5,
                'expiration_date' => '2027-06-30',
            ],
            [
                'pharmacy_id' => $this->pharmacy->id,
                'name' => 'Outside three months',
                'batch_number' => 'B-2',
                'quantity' => 8,
                'expiration_date' => '2027-07-01',
            ],
        ]);

        $url = "/api/v1/pharmacies/{$this->pharmacy->id}/dashboard/reports?period=month&timezone=UTC";
        $this->withToken($this->managerToken)->getJson($url)
            ->assertOk()
            ->assertJsonPath('store.today.amount', 50)
            ->assertJsonPath('store.month.amount', 50)
            ->assertJsonPath('store.selected.amount', 50)
            ->assertJsonPath('invoices.pagination.total', 2)
            ->assertJsonPath('staff_revenue.0.revenue', 50)
            ->assertJsonPath('expiring_medicines.months', 3)
            ->assertJsonPath('expiring_medicines.pagination.total', 1)
            ->assertJsonPath('expiring_medicines.rows.0.name', 'Expires at three months');

        $this->withToken($this->managerToken)->getJson($url.'&payment_method=card')
            ->assertOk()
            ->assertJsonPath('store.today.amount', 50)
            ->assertJsonPath('invoices.pagination.total', 1)
            ->assertJsonPath('invoices.rows.0.payment_method', 'card');

        $this->withToken($this->managerToken)->getJson($url.'&view=restored')
            ->assertOk()
            ->assertJsonPath('store.today.amount', 50)
            ->assertJsonPath('invoices.pagination.total', 1)
            ->assertJsonPath('invoices.rows.0.restored_by_name', 'Restored by Manager');
    }

    public function test_scheduled_late_arrival_is_recorded_once_after_the_grace_period(): void
    {
        $staff = $this->createUser('Scheduled Staff', 'scheduled@example.test', '+15550000103', 'staff');
        DB::table('pharmacy_staff')->insert([
            'user_id' => $staff->id,
            'pharmacy_id' => $this->pharmacy->id,
            'weekly_schedule' => null,
            'late_deduction_amount' => 0,
        ]);

        $baseUrl = "/api/v1/pharmacies/{$this->pharmacy->id}";
        $this->withToken($this->managerToken)
            ->getJson("{$baseUrl}/attendance/settings?timezone=UTC")
            ->assertOk()
            ->assertJsonPath('grace_minutes', 10);
        $this->withToken($this->managerToken)
            ->putJson("{$baseUrl}/attendance/settings", [
                'grace_minutes' => 10,
                'timezone' => 'UTC',
            ])
            ->assertOk();
        $this->withToken($this->managerToken)
            ->putJson("{$baseUrl}/staff/{$staff->id}/schedule", [
                'weekly_schedule' => [['day_of_week' => 3, 'start_time' => '08:00']],
                'late_deduction_amount' => 40,
            ])
            ->assertOk();
        $this->withToken($this->managerToken)
            ->getJson("{$baseUrl}/activity")
            ->assertOk()
            ->assertJsonPath('data.0.action', 'staff_schedule_updated')
            ->assertJsonPath('data.0.subject', 'Scheduled Staff');

        $attendance = app(StaffAttendanceService::class);
        $attendance->start($staff, 101, CarbonImmutable::parse('2027-03-31 08:11:00', 'UTC'));
        $attendance->start($staff, 102, CarbonImmutable::parse('2027-03-31 12:00:00', 'UTC'));
        $this->assertDatabaseCount('staff_late_deductions', 1);
        $this->assertDatabaseHas('staff_late_deductions', [
            'pharmacy_id' => $this->pharmacy->id,
            'user_id' => $staff->id,
            'late_minutes' => 11,
            'grace_minutes' => 10,
            'amount' => 40,
        ]);

        $this->withToken($this->managerToken)
            ->getJson("{$baseUrl}/dashboard/reports?period=today&timezone=UTC")
            ->assertOk()
            ->assertJsonPath('timetable.staff.0.status', 'late')
            ->assertJsonPath('timetable.staff.0.estimated_deduction', 40)
            ->assertJsonPath('staff_deductions.0.amount', 40);

        $this->withToken($this->managerToken)
            ->putJson("{$baseUrl}/staff/{$staff->id}/schedule", [
                'weekly_schedule' => [],
                'late_deduction_amount' => 0,
            ])
            ->assertOk()
            ->assertJsonPath('weekly_schedule', []);
    }

    private function createUser(string $name, string $email, string $phone, string $role): User
    {
        return User::query()->create([
            'name' => $name,
            'email' => $email,
            'phone' => $phone,
            'password' => Hash::make('test-password'),
            'role' => $role,
            'is_active' => true,
        ]);
    }

    private function insertSale(
        User $cashier,
        string $clientRef,
        float $total,
        ?string $refundedAt,
        ?string $restoredByName = null,
        string $paymentMethod = 'cash',
    ): void {
        DB::table('sales')->insert([
            'pharmacy_id' => $this->pharmacy->id,
            'cashier_id' => $cashier->id,
            'client_ref' => $clientRef,
            'cashier_name' => $cashier->name,
            'cashier_role' => $cashier->role,
            'payment_method' => $paymentMethod,
            'subtotal' => $total,
            'discount' => 0,
            'total' => $total,
            'paid' => $total,
            'refunded_at' => $refundedAt,
            'restored_by_name' => $restoredByName,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }
}
