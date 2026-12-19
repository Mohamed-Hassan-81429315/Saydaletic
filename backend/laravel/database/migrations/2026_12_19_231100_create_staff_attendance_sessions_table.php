<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('staff_attendance_sessions')) {
            return;
        }

        Schema::create('staff_attendance_sessions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('pharmacy_id')->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('api_token_id')->unique();
            $table->timestamp('started_at');
            $table->timestamp('last_seen_at');
            $table->timestamp('ended_at')->nullable();
            $table->timestamps();
            $table->index(['pharmacy_id', 'started_at']);
            $table->index(['user_id', 'started_at']);
            $table->index(['pharmacy_id', 'ended_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_attendance_sessions');
    }
};
