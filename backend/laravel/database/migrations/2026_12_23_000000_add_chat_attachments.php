<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('messages', 'attachment_path')) {
            Schema::table('messages', function (Blueprint $t) {
                $t->string('attachment_path')->nullable();
                $t->string('attachment_name')->nullable();
                $t->string('attachment_type', 127)->nullable();
            });
        }
    }
};
