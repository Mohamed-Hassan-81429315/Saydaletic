<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('chat_groups', function (Blueprint $t) {
            $t->string('description', 512)->default('');
            $t->boolean('only_admins_send')->default(false);
            $t->boolean('only_admins_edit')->default(false);
            $t->boolean('only_admins_add')->default(true);
        });
        Schema::table('chat_group_members', function (Blueprint $t) {
            $t->boolean('is_admin')->default(false);
            $t->unsignedBigInteger('joined_after_id')->default(0);
        });
        Schema::table('messages', fn (Blueprint $t) => $t->string('event', 20)->nullable());

        foreach (DB::table('chat_groups')->get(['id', 'created_by']) as $g) {
            DB::table('chat_group_members')->where('group_id', $g->id)->where('user_id', $g->created_by)
                ->update(['is_admin' => true]);
        }
    }

    public function down(): void
    {
        Schema::table('messages', fn (Blueprint $t) => $t->dropColumn('event'));
        Schema::table('chat_group_members', fn (Blueprint $t) => $t->dropColumn(['is_admin', 'joined_after_id']));
        Schema::table('chat_groups', fn (Blueprint $t) => $t->dropColumn(
            ['description', 'only_admins_send', 'only_admins_edit', 'only_admins_add']));
    }
};
