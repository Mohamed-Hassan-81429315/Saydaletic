<?php

namespace Tests\Feature;

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class ContactMessagesApiTest extends TestCase
{
    private const OWNER_TOKEN = 'contact-owner-test-token';

    protected function setUp(): void
    {
        parent::setUp();

        Schema::create('contact_messages', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 120);
            $table->string('email', 190);
            $table->string('subject', 160);
            $table->text('message');
            $table->timestamps();
            $table->index('created_at');
        });
        Schema::create('users', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 120);
            $table->string('email', 190)->nullable();
            $table->string('phone', 32)->nullable();
            $table->string('password');
            $table->string('role')->default('pharmacist');
            $table->timestamps();
        });
        Schema::create('api_tokens', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('user_id');
            $table->string('token_hash', 64)->unique();
            $table->string('name', 80);
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('expires_at');
            $table->timestamps();
        });

        DB::table('users')->insert([
            ['id' => 1, 'name' => 'Platform Owner', 'email' => 'owner@example.test', 'phone' => '1', 'password' => 'test', 'role' => 'owner', 'created_at' => now(), 'updated_at' => now()],
            ['id' => 2, 'name' => 'Pharmacist', 'email' => 'pharmacist@example.test', 'phone' => '2', 'password' => 'test', 'role' => 'pharmacist', 'created_at' => now(), 'updated_at' => now()],
        ]);
        DB::table('api_tokens')->insert([
            ['user_id' => 1, 'token_hash' => hash('sha256', self::OWNER_TOKEN), 'name' => 'test', 'expires_at' => now()->addDay(), 'created_at' => now(), 'updated_at' => now()],
            ['user_id' => 2, 'token_hash' => hash('sha256', 'contact-pharmacist-test-token'), 'name' => 'test', 'expires_at' => now()->addDay(), 'created_at' => now(), 'updated_at' => now()],
        ]);
    }

    public function test_contact_submission_is_validated_and_saved_to_owner_inbox(): void
    {
        $this->postJson('/api/v1/contact', [
            'name' => 'Test Pharmacist',
            'email' => '  CONTACT@EXAMPLE.TEST ',
            'subject' => 'Account setup',
            'message' => 'Please help me create an account.',
        ])->assertCreated();

        $this->assertDatabaseHas('contact_messages', [
            'name' => 'Test Pharmacist',
            'email' => 'contact@example.test',
            'subject' => 'Account setup',
            'message' => 'Please help me create an account.',
        ]);

        $this->withToken(self::OWNER_TOKEN)
            ->getJson('/api/v1/contact-messages')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.email', 'contact@example.test');
    }

    public function test_invalid_or_spam_contact_submission_is_not_saved(): void
    {
        $this->postJson('/api/v1/contact', [
            'name' => 'Test Pharmacist',
            'email' => 'not-an-email',
            'subject' => 'Help',
            'message' => 'Please help.',
        ])->assertUnprocessable();

        $this->postJson('/api/v1/contact', [
            'name' => 'Spam Bot',
            'email' => 'bot@example.test',
            'subject' => 'Spam',
            'message' => 'Unwanted message.',
            'website' => 'https://spam.example.test',
        ])->assertUnprocessable();

        $this->assertDatabaseCount('contact_messages', 0);
    }

    public function test_contact_inbox_is_limited_to_platform_owners(): void
    {
        $this->getJson('/api/v1/contact-messages')->assertUnauthorized();
        $this->withToken('contact-pharmacist-test-token')
            ->getJson('/api/v1/contact-messages')
            ->assertForbidden();
    }
}
