<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pharmacy_medicines', fn (Blueprint $t) => $t->boolean('requires_prescription')->default(false));
        Schema::create('sales', function (Blueprint $t): void {
            $t->id();
            $t->foreignId('pharmacy_id')->constrained()->cascadeOnDelete();
            $t->foreignId('cashier_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('client_ref', 64);
            $t->string('payment_method', 10);
            $t->decimal('subtotal', 12, 2);
            $t->decimal('discount', 12, 2);
            $t->decimal('total', 12, 2);
            $t->decimal('paid', 12, 2);
            $t->timestamp('refunded_at')->nullable();
            $t->timestamps();
            $t->unique(['pharmacy_id', 'client_ref']);
            $t->index(['pharmacy_id', 'created_at']);
        });
        Schema::create('sale_items', function (Blueprint $t): void {
            $t->id();
            $t->foreignId('sale_id')->constrained()->cascadeOnDelete();
            $t->unsignedBigInteger('medicine_id');
            $t->string('name', 160);
            $t->string('barcode', 64);
            $t->unsignedInteger('quantity');
            $t->decimal('unit_price', 10, 2);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sale_items');
        Schema::dropIfExists('sales');
        Schema::table('pharmacy_medicines', fn (Blueprint $t) => $t->dropColumn('requires_prescription'));
    }
};
