<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('staff_qr_badges') || Schema::hasColumn('staff_qr_badges', 'credential_encrypted')) {
            return;
        }

        Schema::table('staff_qr_badges', function (Blueprint $table): void {
            $table->text('credential_encrypted')->nullable();
        });
    }

    public function down(): void
    {
        if (Schema::hasTable('staff_qr_badges') && Schema::hasColumn('staff_qr_badges', 'credential_encrypted')) {
            Schema::table('staff_qr_badges', function (Blueprint $table): void {
                $table->dropColumn('credential_encrypted');
            });
        }
    }
};
