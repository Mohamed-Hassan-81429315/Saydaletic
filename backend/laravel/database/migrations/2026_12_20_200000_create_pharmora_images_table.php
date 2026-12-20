<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        if (Schema::hasTable('pharmora_images')) return;
        Schema::create('pharmora_images', function (Blueprint $t) {
            $t->id();
            $t->string('owner_type', 20);          // user | pharmacy
            $t->unsignedBigInteger('owner_id');
            $t->string('path');
            $t->timestamps();
            $t->unique(['owner_type', 'owner_id']);
        });
    }
    public function down(): void { Schema::dropIfExists('pharmora_images'); }
};
