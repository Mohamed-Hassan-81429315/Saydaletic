<?php

namespace Tests\Feature;

use App\Mail\PasswordResetCodeMail;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Schema::create('users', function (Blueprint $table): void {
            $table->id();
            $table->string('name');
            $table->string('email')->nullable()->unique();
            $table->string('phone')->unique();
            $table->string('password');
            $table->string('role')->default('pharmacist');
            $table->boolean('is_active')->default(true);
            $table->timestamp('email_verified_at')->nullable();
            $table->rememberToken();
            $table->timestamps();
        });
        Schema::create('password_reset_codes', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('user_id')->nullable();
            $table->string('email_hash', 64);
            $table->string('code_hash')->nullable();
            $table->unsignedTinyInteger('attempts')->default(0);
            $table->timestamp('expires_at');
            $table->timestamp('used_at')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
        Schema::create('api_tokens', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('user_id');
            $table->string('token_hash', 64)->unique();
            $table->string('name');
            $table->timestamp('expires_at');
            $table->timestamps();
        });
        Schema::create('staff_attendance_sessions', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('user_id');
            $table->unsignedBigInteger('pharmacy_id');
            $table->unsignedBigInteger('api_token_id')->unique();
            $table->timestamp('started_at');
            $table->timestamp('last_seen_at');
            $table->timestamp('ended_at')->nullable();
            $table->timestamps();
        });
    }

    public function test_email_code_resets_password_and_revokes_api_tokens(): void
    {
        Mail::fake();
        $user = User::query()->create([
            'name' => 'Test Pharmacist',
            'email' => 'pharmacist@example.test',
            'phone' => '+15550000001',
            'password' => Hash::make('old-password'),
            'role' => 'pharmacist',
        ]);
        DB::table('api_tokens')->insert([
            'user_id' => $user->id,
            'token_hash' => hash('sha256', 'existing-token'),
            'name' => 'web',
            'expires_at' => now()->addDay(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->postJson('/api/v1/auth/forgot-password', ['email' => strtoupper($user->email)])
            ->assertAccepted()
            ->assertJsonPath('message', 'If an account exists for this email, a verification code has been sent.')
            ->assertJsonMissingPath('code');

        $code = null;
        Mail::assertSent(PasswordResetCodeMail::class, function (PasswordResetCodeMail $mail) use (&$code): bool {
            $code = $mail->code;

            return $mail->hasTo('pharmacist@example.test');
        });
        $reset = DB::table('password_reset_codes')->first();
        $this->assertNotSame($code, $reset->code_hash);
        $this->assertTrue(Hash::check($code, $reset->code_hash));

        $this->postJson('/api/v1/auth/reset-password', [
            'email' => strtoupper($user->email),
            'code' => $code,
            'password' => 'new-secure-password',
        ])->assertOk();

        $this->assertTrue(Hash::check('new-secure-password', $user->fresh()->password));
        $this->assertDatabaseCount('api_tokens', 0);
        $this->assertNotNull(DB::table('password_reset_codes')->first()->used_at);
    }

    public function test_unknown_email_receives_the_same_response_without_sending_mail(): void
    {
        Mail::fake();

        $this->postJson('/api/v1/auth/forgot-password', ['email' => 'unknown@example.test'])
            ->assertAccepted()
            ->assertJsonPath('message', 'If an account exists for this email, a verification code has been sent.');

        $this->postJson('/api/v1/auth/forgot-password', ['email' => 'unknown@example.test'])
            ->assertAccepted()
            ->assertJsonPath('message', 'If an account exists for this email, a verification code has been sent.');

        Mail::assertNothingSent();
        $this->assertSame(1, DB::table('password_reset_codes')->count());
        $this->assertNull(DB::table('password_reset_codes')->first()->code_hash);
    }

    public function test_generated_staff_gmail_style_alias_does_not_send_password_reset_email(): void
    {
        Mail::fake();
        User::query()->create([
            'name' => 'Generated Alias Staff',
            'email' => 'generated-staff-123@gmail.com',
            'phone' => '+15550000003',
            'password' => Hash::make('staff-password'),
            'role' => 'staff',
        ]);

        $this->postJson('/api/v1/auth/forgot-password', ['email' => 'generated-staff-123@gmail.com'])
            ->assertAccepted()
            ->assertJsonPath('message', 'If an account exists for this email, a verification code has been sent.');

        Mail::assertNothingSent();
        $this->assertNull(DB::table('password_reset_codes')->value('user_id'));
        $this->assertNull(DB::table('password_reset_codes')->value('code_hash'));
    }

    public function test_registration_requires_an_email_for_password_recovery(): void
    {
        $this->postJson('/api/v1/auth/register', [
            'name' => 'Test Pharmacist',
            'pharmacy_name' => 'Test Pharmacy',
            'phone' => '+15550000002',
            'password' => 'initial-test-password',
        ])->assertUnprocessable()->assertJsonValidationErrors('email');
    }
}
