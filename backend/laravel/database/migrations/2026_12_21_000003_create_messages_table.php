<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('messages', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('pharmacy_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('sender_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('recipient_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title', 160);
            $table->text('body');
            $table->timestamps();
            $table->index(['pharmacy_id', 'created_at'], 'messages_pharmacy_created_index');
            $table->index(['sender_id', 'created_at'], 'messages_sender_created_index');
            $table->index(['recipient_id', 'created_at'], 'messages_recipient_created_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('messages');
    }
};
