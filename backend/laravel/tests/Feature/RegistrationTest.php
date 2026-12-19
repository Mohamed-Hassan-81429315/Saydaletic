<?php

namespace Tests\Feature;

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Schema::create('users', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 120);
            $table->string('email', 190)->nullable()->unique();
            $table->string('phone', 32)->unique();
            $table->string('password');
            $table->string('role')->default('pharmacist');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
        Schema::create('pharmacies', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('owner_id');
            $table->string('name', 160);
            $table->string('brand_image_path')->nullable();
            $table->char('country_code', 2)->nullable();
            $table->string('state', 120)->nullable();
            $table->string('city', 120)->nullable();
            $table->string('phone', 32)->nullable();
            $table->string('status')->default('review');
            $table->timestamps();
        });
        Schema::create('api_tokens', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('user_id');
            $table->string('token_hash', 64)->unique();
            $table->string('name', 80);
            $table->timestamp('expires_at');
            $table->timestamps();
        });
        Schema::create('activity_logs', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('actor_id')->nullable();
            $table->unsignedBigInteger('pharmacy_id')->nullable();
            $table->string('action', 80);
            $table->json('metadata')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
    }

    public function test_registration_accepts_and_stores_an_optional_image_brand(): void
    {
        Storage::fake('public');

        $response = $this->post('/api/v1/auth/register', [
            'name' => 'Test Pharmacist',
            'pharmacy_name' => 'Test Pharmacy',
            'phone' => '4155550171',
            'country_code' => 'US',
            'state' => 'California',
            'city' => 'Los Angeles',
            'email' => 'pharmacist@example.test',
            'password' => 'initial-test-password',
            'pharmacy_brand' => UploadedFile::fake()->createWithContent(
                'brand.png',
                base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII='),
            ),
        ], ['Accept' => 'application/json']);

        $response->assertCreated();
        $imagePath = $response->json('data.pharmacy.brand_image_path');
        $this->assertIsString($imagePath);
        $this->assertStringStartsWith('pharmacy-brands/', $imagePath);
        Storage::disk('public')->assertExists($imagePath);
        $this->assertDatabaseHas('pharmacies', [
            'name' => 'Test Pharmacy',
            'brand_image_path' => $imagePath,
            'country_code' => 'US',
            'state' => 'California',
            'city' => 'Los Angeles',
        ]);
    }

    public function test_registration_does_not_require_a_brand_image(): void
    {
        $this->postJson('/api/v1/auth/register', [
            'name' => 'Test Pharmacist',
            'pharmacy_name' => 'Test Pharmacy',
            'phone' => '4155550172',
            'country_code' => 'US',
            'state' => 'California',
            'city' => 'Los Angeles',
            'email' => 'pharmacist@example.test',
            'password' => 'initial-test-password',
        ])->assertCreated()
            ->assertJsonPath('data.pharmacy.brand_image_path', null);

        $this->assertDatabaseHas('pharmacies', [
            'name' => 'Test Pharmacy',
            'brand_image_path' => null,
        ]);
    }

    public function test_registration_rejects_non_image_brand_files(): void
    {
        $this->post('/api/v1/auth/register', [
            'name' => 'Test Pharmacist',
            'pharmacy_name' => 'Test Pharmacy',
            'phone' => '4155550173',
            'country_code' => 'US',
            'state' => 'California',
            'city' => 'Los Angeles',
            'email' => 'pharmacist@example.test',
            'password' => 'initial-test-password',
            'pharmacy_brand' => UploadedFile::fake()->create('brand.txt', 1, 'text/plain'),
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonPath(
                'errors.pharmacy_brand.0',
                'ONLY IMAGE TYPE ARE ALLOWED TO BE BRAND ,  CHECK YOUR DATA THEN TRY AGAIN',
            );

        $this->assertSame(0, DB::table('users')->count());
    }

    public function test_registration_rejects_non_image_content_with_an_image_extension(): void
    {
        $this->post('/api/v1/auth/register', [
            'name' => 'Test Pharmacist',
            'pharmacy_name' => 'Test Pharmacy',
            'phone' => '4155550175',
            'country_code' => 'US',
            'state' => 'California',
            'city' => 'Los Angeles',
            'email' => 'pharmacist-content@example.test',
            'password' => 'initial-test-password',
            'pharmacy_brand' => UploadedFile::fake()->createWithContent('brand.png', 'not an image'),
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonPath(
                'errors.pharmacy_brand.0',
                'ONLY IMAGE TYPE ARE ALLOWED TO BE BRAND ,  CHECK YOUR DATA THEN TRY AGAIN',
            );

        $this->assertSame(0, DB::table('users')->count());
    }

    public function test_registration_rejects_non_numeric_phone_numbers(): void
    {
        $this->postJson('/api/v1/auth/register', [
            'name' => 'Test Pharmacist',
            'pharmacy_name' => 'Test Pharmacy',
            'phone' => '415CALL0174',
            'country_code' => 'US',
            'state' => 'California',
            'city' => 'Los Angeles',
            'email' => 'pharmacist@example.test',
            'password' => 'initial-test-password',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('phone');

        $this->assertSame(0, DB::table('users')->count());
    }

    public function test_login_rejects_letters_in_phone_identifiers(): void
    {
        $this->postJson('/api/v1/auth/login', [
            'identifier' => '415CALL0174',
            'password' => 'initial-test-password',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('identifier');
    }
}
