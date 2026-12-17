<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;

class CreateOwner extends Command
{
    protected $signature = 'habbaty:create-owner {name} {email} {phone}';

    protected $description = 'Create the initial Habbaty platform owner';

    public function handle(): int
    {
        $name = trim((string) $this->argument('name'));
        $email = strtolower(trim((string) $this->argument('email')));
        $phone = trim((string) $this->argument('phone'));
        $password = env('HABBATY_OWNER_PASSWORD');

        if ($name === '' || ! filter_var($email, FILTER_VALIDATE_EMAIL) || $phone === '' || ! is_string($password) || strlen($password) < 12) {
            $this->error('Provide a name, valid email, phone, and HABBATY_OWNER_PASSWORD with at least 12 characters.');

            return self::FAILURE;
        }
        if (User::where('role', 'owner')->exists()) {
            $this->error('A platform owner already exists.');

            return self::FAILURE;
        }
        if (User::where('email', $email)->orWhere('phone', $phone)->exists()) {
            $this->error('That email address or phone number is already registered.');

            return self::FAILURE;
        }

        User::create([
            'name' => $name,
            'email' => $email,
            'phone' => $phone,
            'password' => Hash::make($password),
            'role' => 'owner',
        ]);
        $this->info('Platform owner created.');

        return self::SUCCESS;
    }
}
