<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('messages')) {
            Schema::create('messages', function (Blueprint $t) {
                $t->id();
                $t->unsignedBigInteger('pharmacy_id');
                $t->unsignedBigInteger('sender_id');
                $t->unsignedBigInteger('recipient_id');
                $t->string('title', 160)->default('');
                $t->text('body');
                $t->timestamps();
            });
        }
        if (! Schema::hasColumn('messages', 'read_at')) {
            Schema::table('messages', fn (Blueprint $t) => $t->timestamp('read_at')->nullable());
        }
        Schema::table('messages', function (Blueprint $t) {
            $t->index(['pharmacy_id', 'sender_id', 'recipient_id', 'id'], 'messages_chat_index');
            $t->index(['pharmacy_id', 'recipient_id', 'read_at'], 'messages_unread_index');
        });
        if (! Schema::hasTable('chat_presence')) {
            Schema::create('chat_presence', function (Blueprint $t) {
                $t->unsignedBigInteger('user_id')->primary();
                $t->timestamp('last_seen_at')->nullable();
                $t->unsignedBigInteger('typing_to')->nullable();
                $t->timestamp('typing_at')->nullable();
            });
        }
    }
};
