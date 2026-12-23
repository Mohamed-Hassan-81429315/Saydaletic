<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('message_reactions')) {
            Schema::create('message_reactions', function (Blueprint $t) {
                $t->unsignedBigInteger('message_id');
                $t->unsignedBigInteger('user_id');
                $t->string('emoji', 32);
                $t->timestamp('updated_at')->nullable();
                $t->primary(['message_id', 'user_id']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('message_reactions');
    }
};
