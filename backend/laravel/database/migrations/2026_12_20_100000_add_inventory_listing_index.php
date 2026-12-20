<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Inventory pages are always "one pharmacy, ordered by name".
     * This composite index serves that query without a filesort.
     */
    public function up(): void
    {
        Schema::table('pharmacy_medicines', function (Blueprint $table): void {
            $table->index(['pharmacy_id', 'name'], 'pharmacy_medicines_pharmacy_name_index');
        });
    }

    public function down(): void
    {
        Schema::table('pharmacy_medicines', function (Blueprint $table): void {
            $table->dropIndex('pharmacy_medicines_pharmacy_name_index');
        });
    }
};
