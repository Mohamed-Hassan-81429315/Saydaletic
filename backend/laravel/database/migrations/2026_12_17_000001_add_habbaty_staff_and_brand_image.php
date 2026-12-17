<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('pharmacies', 'brand_image_path')) {
            Schema::table('pharmacies', function (Blueprint $table) {
                $table->string('brand_image_path', 255)
                    ->nullable()
                    ->after('name');
            });
        }

        if (!Schema::hasTable('pharmacy_staff')) {
            Schema::create('pharmacy_staff', function (Blueprint $table) {
                $table->unsignedBigInteger('user_id')->primary();
                $table->unsignedBigInteger('pharmacy_id');
                $table->unsignedBigInteger('created_by')->nullable();
                $table->timestamp('created_at')->useCurrent();

                $table->index(
                    'pharmacy_id',
                    'pharmacy_staff_pharmacy_id_index'
                );

                $table->foreign('user_id', 'pharmacy_staff_user_id_foreign')
                    ->references('id')->on('users')->cascadeOnDelete();

                $table->foreign('pharmacy_id', 'pharmacy_staff_pharmacy_id_foreign')
                    ->references('id')->on('pharmacies')->cascadeOnDelete();

                $table->foreign('created_by', 'pharmacy_staff_created_by_foreign')
                    ->references('id')->on('users')->nullOnDelete();
            });
        }

        if (!Schema::hasTable('staff_qr_badges')) {
            Schema::create('staff_qr_badges', function (Blueprint $table) {
                $table->unsignedBigInteger('user_id')->primary();
                $table->unsignedBigInteger('pharmacy_id');
                $table->char('token_hash', 64)->unique();
                $table->unsignedBigInteger('issued_by')->nullable();
                $table->timestamp('expires_at');
                $table->timestamp('revoked_at')->nullable();
                $table->timestamp('created_at')->useCurrent();
                $table->timestamp('updated_at')->nullable();

                $table->index(
                    'pharmacy_id',
                    'staff_qr_badges_pharmacy_id_index'
                );

                $table->index(
                    ['expires_at', 'revoked_at'],
                    'staff_qr_badges_expiry_index'
                );

                $table->foreign('user_id', 'staff_qr_badges_user_id_foreign')
                    ->references('id')->on('users')->cascadeOnDelete();

                $table->foreign('pharmacy_id', 'staff_qr_badges_pharmacy_id_foreign')
                    ->references('id')->on('pharmacies')->cascadeOnDelete();

                $table->foreign('issued_by', 'staff_qr_badges_issued_by_foreign')
                    ->references('id')->on('users')->nullOnDelete();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_qr_badges');
        Schema::dropIfExists('pharmacy_staff');

        if (Schema::hasColumn('pharmacies', 'brand_image_path')) {
            Schema::table('pharmacies', function (Blueprint $table) {
                $table->dropColumn('brand_image_path');
            });
        }
    }
};
