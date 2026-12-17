<?php
declare(strict_types=1);

namespace App\Command;

use Cake\Console\Arguments;
use Cake\Console\BaseCommand;
use Cake\Console\ConsoleIo;
use Cake\Console\ConsoleOptionParser;
use Cake\Datasource\ConnectionManager;
use function Cake\Core\env;

class CreateOwnerCommand extends BaseCommand
{
    /** Create the first platform owner from command-line arguments. */
    public function execute(Arguments $args, ConsoleIo $io): ?int
    {
        $name = trim((string)$args->getArgument('name'));
        $email = strtolower(trim((string)$args->getArgument('email')));
        $phone = trim((string)$args->getArgument('phone'));
        $password = env('HABBATY_OWNER_PASSWORD');
        if (
            $name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || $phone === ''
            || !is_string($password) || strlen($password) < 12
        ) {
            $io->err('Provide a name, valid email, phone, and HABBATY_OWNER_PASSWORD with at least 12 characters.');

            return static::CODE_ERROR;
        }

        $db = ConnectionManager::get('default');
        if ($db->execute("SELECT id FROM users WHERE role = 'owner' LIMIT 1")->fetch('assoc')) {
            $io->err('A platform owner already exists.');

            return static::CODE_ERROR;
        }
        if (
            $db->execute(
                'SELECT id FROM users WHERE email = :email OR phone = :phone LIMIT 1',
                ['email' => $email, 'phone' => $phone],
            )->fetch('assoc')
        ) {
            $io->err('That email address or phone number is already registered.');

            return static::CODE_ERROR;
        }

        $db->execute(
            "INSERT INTO users (name, email, phone, password, role, created_at, updated_at)
             VALUES (:name, :email, :phone, :password, 'owner', UTC_TIMESTAMP(), UTC_TIMESTAMP())",
            [
                'name' => $name,
                'email' => $email,
                'phone' => $phone,
                'password' => password_hash($password, PASSWORD_DEFAULT),
            ],
        );
        $io->out('Platform owner created.');

        return static::CODE_SUCCESS;
    }

    /** Define the required owner identity arguments. */
    protected function buildOptionParser(ConsoleOptionParser $parser): ConsoleOptionParser
    {
        $parser
            ->addArgument('name', ['required' => true])
            ->addArgument('email', ['required' => true])
            ->addArgument('phone', ['required' => true]);

        return $parser;
    }
}
