<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('account_notifications', fn (Blueprint $t) => $t->index(['recipient_id', 'status', 'created_at'], 'notifications_inbox_index'));
    }

    public function down(): void
    {
        Schema::table('account_notifications', fn (Blueprint $t) => $t->dropIndex('notifications_inbox_index'));
    }
};
