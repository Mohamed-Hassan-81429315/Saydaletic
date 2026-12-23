<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('chat_groups', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('pharmacy_id')->index();
            $t->unsignedBigInteger('created_by');
            $t->string('name', 80);
            $t->timestamps();
        });
        Schema::create('chat_group_members', function (Blueprint $t) {
            $t->unsignedBigInteger('group_id');
            $t->unsignedBigInteger('user_id');
            $t->unsignedBigInteger('last_read_id')->default(0);
            $t->primary(['group_id', 'user_id']);
        });
        Schema::table('messages', fn (Blueprint $t) => $t->unsignedBigInteger('group_id')->nullable()->index());
    }

    public function down(): void
    {
        Schema::table('messages', function (Blueprint $t) {
            $t->dropIndex(['group_id']);
            $t->dropColumn('group_id');
        });
        Schema::dropIfExists('chat_group_members');
        Schema::dropIfExists('chat_groups');
    }
};
