<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // The primary key starts with group_id, so "which groups is this user in?" needs its own index.
    public function up(): void
    {
        Schema::table('chat_group_members', fn (Blueprint $t) => $t->index(['user_id', 'group_id'], 'chat_group_members_user_index'));
    }

    public function down(): void
    {
        Schema::table('chat_group_members', fn (Blueprint $t) => $t->dropIndex('chat_group_members_user_index'));
    }
};
