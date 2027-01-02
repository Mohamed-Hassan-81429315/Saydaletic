<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pharmacy_medicines', function (Blueprint $table): void {
            $table->foreignId('low_stock_notification_id')
                ->nullable()
                ->constrained('account_notifications')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('pharmacy_medicines', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('low_stock_notification_id');
        });
    }
};
