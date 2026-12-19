<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('staff_attendance_sessions', function (Blueprint $table): void {
            $table->index(
                ['pharmacy_id', 'ended_at', 'last_seen_at'],
                'staff_attendance_pharmacy_status_index'
            );
        });
    }

    public function down(): void
    {
        Schema::table('staff_attendance_sessions', function (Blueprint $table): void {
            $table->dropIndex('staff_attendance_pharmacy_status_index');
        });
    }
};
