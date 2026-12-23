<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('messages', 'reply_to_id')) {
            Schema::table('messages', function (Blueprint $t) {
                $t->unsignedBigInteger('reply_to_id')->nullable();
                $t->timestamp('edited_at')->nullable();
                $t->timestamp('deleted_at')->nullable();
            });
        }
        if (! Schema::hasTable('message_hidden')) {
            Schema::create('message_hidden', function (Blueprint $t) {
                $t->unsignedBigInteger('message_id');
                $t->unsignedBigInteger('user_id');
                $t->primary(['user_id', 'message_id']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('message_hidden');
        Schema::table('messages', fn (Blueprint $t) => $t->dropColumn(['reply_to_id', 'edited_at', 'deleted_at']));
    }
};
