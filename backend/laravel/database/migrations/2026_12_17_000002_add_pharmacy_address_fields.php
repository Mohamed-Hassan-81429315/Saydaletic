<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('pharmacies', 'country_code')) {
            Schema::table('pharmacies', function (Blueprint $table): void {
                $table->char('country_code', 2)->nullable()->after('city');
            });
        }

        if (! Schema::hasColumn('pharmacies', 'state')) {
            Schema::table('pharmacies', function (Blueprint $table): void {
                $table->string('state', 120)->nullable()->after('country_code');
            });
        }
    }

    public function down(): void
    {
        $columns = [];
        if (Schema::hasColumn('pharmacies', 'state')) {
            $columns[] = 'state';
        }
        if (Schema::hasColumn('pharmacies', 'country_code')) {
            $columns[] = 'country_code';
        }
        if ($columns !== []) {
            Schema::table('pharmacies', function (Blueprint $table) use ($columns): void {
                $table->dropColumn($columns);
            });
        }
    }
};
