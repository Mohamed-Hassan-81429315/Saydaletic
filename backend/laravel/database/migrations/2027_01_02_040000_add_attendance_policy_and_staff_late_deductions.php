<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('pharmacy_staff', 'weekly_schedule')) {
            Schema::table('pharmacy_staff', function (Blueprint $table): void {
                $table->json('weekly_schedule')->nullable();
            });
        }
        if (! Schema::hasColumn('pharmacy_staff', 'late_deduction_amount')) {
            Schema::table('pharmacy_staff', function (Blueprint $table): void {
                $table->decimal('late_deduction_amount', 10, 2)->default(0);
            });
        }

        if (! Schema::hasTable('pharmacy_attendance_settings')) {
            Schema::create('pharmacy_attendance_settings', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('pharmacy_id')->unique()->constrained()->cascadeOnDelete();
                $table->unsignedSmallInteger('grace_minutes')->default(10);
                $table->string('timezone', 64)->default('UTC');
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('staff_late_deductions')) {
            Schema::create('staff_late_deductions', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('pharmacy_id')->constrained()->cascadeOnDelete();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->date('attendance_date');
                $table->time('scheduled_start');
                $table->timestamp('actual_started_at');
                $table->unsignedSmallInteger('late_minutes');
                $table->unsignedSmallInteger('grace_minutes');
                $table->string('timezone', 64);
                $table->decimal('amount', 10, 2);
                $table->timestamps();
                $table->unique(['pharmacy_id', 'user_id', 'attendance_date'], 'staff_late_deductions_day_unique');
                $table->index(['pharmacy_id', 'attendance_date'], 'staff_late_deductions_pharmacy_date_index');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_late_deductions');
        Schema::dropIfExists('pharmacy_attendance_settings');

        $columns = [];
        if (Schema::hasColumn('pharmacy_staff', 'late_deduction_amount')) {
            $columns[] = 'late_deduction_amount';
        }
        if (Schema::hasColumn('pharmacy_staff', 'weekly_schedule')) {
            $columns[] = 'weekly_schedule';
        }
        if ($columns !== []) {
            Schema::table('pharmacy_staff', function (Blueprint $table) use ($columns): void {
                $table->dropColumn($columns);
            });
        }
    }
};
