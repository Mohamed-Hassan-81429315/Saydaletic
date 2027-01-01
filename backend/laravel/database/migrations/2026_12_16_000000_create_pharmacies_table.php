<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pharmacies', function (Blueprint $table): void {
            $table->id();

            $table->foreignId('owner_id')
                ->constrained('users')
                ->cascadeOnDelete();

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
    }

    public function down(): void
    {
        Schema::dropIfExists('pharmacies');
    }
};
