<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pharmacy_medicines', function (Blueprint $table): void {
            $table->timestamp('low_stock_notified_at')->nullable();
        });

        Schema::create('expiration_notification_runs', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('pharmacy_id')->constrained()->cascadeOnDelete();
            $table->date('run_date');
            $table->timestamp('created_at');
            $table->unique(['pharmacy_id', 'run_date']);
        });

        Schema::create('pos_cart_reservations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('pharmacy_id')->constrained()->cascadeOnDelete();
            $table->foreignId('actor_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('medicine_id')->constrained('pharmacy_medicines')->cascadeOnDelete();
            $table->uuid('cart_id');
            $table->unsignedInteger('quantity');
            $table->timestamp('expires_at');
            $table->timestamps();
            $table->unique(['cart_id', 'medicine_id']);
            $table->index(['pharmacy_id', 'expires_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('expiration_notification_runs');
        Schema::dropIfExists('pos_cart_reservations');
        Schema::table('pharmacy_medicines', function (Blueprint $table): void {
            $table->dropColumn('low_stock_notified_at');
        });
    }
};
