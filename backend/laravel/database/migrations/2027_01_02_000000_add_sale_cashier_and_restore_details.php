<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('sales', function (Blueprint $table): void {
            $table->string('cashier_name', 120)->nullable();
            $table->string('cashier_role', 32)->nullable();
            $table->foreignId('restored_by_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('restored_by_name', 120)->nullable();
            $table->timestamp('restored_at')->nullable();
        });

        DB::table('sales')->whereNotNull('refunded_at')->update(['restored_at' => DB::raw('refunded_at')]);
        foreach (DB::table('activity_logs')->where('action', 'sale.refunded')->orderBy('id')->get(['actor_id', 'metadata']) as $log) {
            $metadata = json_decode((string) $log->metadata, true) ?: [];
            $saleId = $metadata['sale_id'] ?? null;
            if (! $saleId) {
                continue;
            }
            $name = $log->actor_id ? DB::table('users')->where('id', $log->actor_id)->value('name') : null;
            DB::table('sales')->where('id', $saleId)->whereNotNull('refunded_at')->update([
                'restored_by_id' => $log->actor_id,
                'restored_by_name' => $name,
            ]);
        }
    }

    public function down(): void
    {
        Schema::table('sales', function (Blueprint $table): void {
            $table->dropForeign(['restored_by_id']);
            $table->dropColumn(['cashier_name', 'cashier_role', 'restored_by_id', 'restored_by_name', 'restored_at']);
        });
    }
};
