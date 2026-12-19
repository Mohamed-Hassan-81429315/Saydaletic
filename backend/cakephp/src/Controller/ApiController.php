<?php
declare(strict_types=1);

namespace App\Controller;

use Cake\Core\Exception\CakeException;
use Cake\Datasource\ConnectionInterface;
use Cake\Datasource\ConnectionManager;
use Cake\Http\Response;
use Cake\Log\Log;
use Cake\Mailer\Mailer;
use Cake\Network\Exception\SocketException;
use Psr\Http\Message\UploadedFileInterface;

class ApiController extends AppController
{
    private const INVALID_BRAND_IMAGE_MESSAGE = 'ONLY IMAGE TYPE ARE ALLOWED TO BE BRAND ,  CHECK YOUR DATA THEN TRY AGAIN';

    /** Check whether the API and database are available. */
    public function health(): Response
    {
        ConnectionManager::get('default')->execute('SELECT 1');

        return $this->jsonResponse(['status' => 'ok', 'database' => 'connected']);
    }

    /** Register a pharmacist account and its pharmacy. */
    public function register(): Response
    {
        $this->request->allowMethod(['post']);
        if ($this->isRateLimited()) {
            return $this->jsonResponse(['message' => 'Too many registration attempts. Try again shortly.'], 429);
        }
        $data = $this->request->getData();
        $name = trim((string)($data['name'] ?? ''));
        $pharmacyName = trim((string)($data['pharmacy_name'] ?? ''));
        $phone = trim((string)($data['phone'] ?? ''));
        $email = isset($data['email']) ? strtolower(trim((string)$data['email'])) : '';
        $password = (string)($data['password'] ?? '');
        $errors = [];

        if ($name === '' || mb_strlen($name) > 120) {
            $errors['name'] = 'Enter a name of at most 120 characters.';
        }
        if ($pharmacyName === '' || mb_strlen($pharmacyName) > 160) {
            $errors['pharmacy_name'] = 'Enter a pharmacy name of at most 160 characters.';
        }
        if ($phone === '' || mb_strlen($phone) > 32) {
            $errors['phone'] = 'Enter a valid phone number.';
        }
        if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 190) {
            $errors['email'] = 'Enter a valid email address for account recovery.';
        }
        if (mb_strlen($password) < 8 || mb_strlen($password) > 128) {
            $errors['password'] = 'The password must be between 8 and 128 characters.';
        }

        $brandImage = $data['pharmacy_brand'] ?? null;
        if ($brandImage instanceof UploadedFileInterface && $brandImage->getError() === UPLOAD_ERR_NO_FILE) {
            $brandImage = null;
        }
        $brandImageContents = null;
        $brandImageExtension = null;
        if ($brandImage !== null) {
            if (!$brandImage instanceof UploadedFileInterface || $brandImage->getError() !== UPLOAD_ERR_OK) {
                $errors['pharmacy_brand'] = 'Choose a valid image file.';
            } elseif ($brandImage->getSize() === null || $brandImage->getSize() < 1 || $brandImage->getSize() > 2 * 1024 * 1024) {
                $errors['pharmacy_brand'] = 'Choose an image smaller than 2 MB.';
            } else {
                $stream = $brandImage->getStream();
                $stream->rewind();
                $contents = $stream->getContents();
                $mime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($contents);
                $imageTypes = [
                    'image/jpeg' => 'jpg',
                    'image/png' => 'png',
                    'image/gif' => 'gif',
                    'image/webp' => 'webp',
                    'image/bmp' => 'bmp',
                ];
                if ($contents === '' || strlen($contents) !== $brandImage->getSize() || !isset($imageTypes[$mime])) {
                    $errors['pharmacy_brand'] = self::INVALID_BRAND_IMAGE_MESSAGE;
                } else {
                    $brandImageContents = $contents;
                    $brandImageExtension = $imageTypes[$mime];
                }
            }
        }

        $db = ConnectionManager::get('default');
        if (
            $phone !== ''
            && $db->execute('SELECT id FROM users WHERE phone = :phone', ['phone' => $phone])->fetch('assoc')
        ) {
            $errors['phone'] = 'This phone number is already registered.';
        }
        if (
            $email !== ''
            && $db->execute('SELECT id FROM users WHERE email = :email', ['email' => $email])->fetch('assoc')
        ) {
            $errors['email'] = 'This email address is already registered.';
        }
        if ($errors !== []) {
            return $this->jsonResponse(['message' => 'The given data was invalid.', 'errors' => $errors], 422);
        }

        $brandImagePath = null;
        $brandImageFullPath = null;
        if ($brandImageContents !== null) {
            $directory = WWW_ROOT . 'uploads' . DS . 'pharmacy-brands';
            if (!is_dir($directory) && !mkdir($directory, 0775, true) && !is_dir($directory)) {
                Log::error('Unable to create the pharmacy brand image directory.');

                return $this->jsonResponse(['message' => 'The pharmacy brand image could not be stored.'], 500);
            }
            $filename = bin2hex(random_bytes(16)) . '.' . $brandImageExtension;
            $brandImageFullPath = $directory . DS . $filename;
            if (file_put_contents($brandImageFullPath, $brandImageContents, LOCK_EX) !== strlen($brandImageContents)) {
                if (is_file($brandImageFullPath)) {
                    unlink($brandImageFullPath);
                }
                Log::error('Unable to write the pharmacy brand image.');

                return $this->jsonResponse(['message' => 'The pharmacy brand image could not be stored.'], 500);
            }
            $brandImagePath = 'uploads/pharmacy-brands/' . $filename;
        }

        try {
            $result = $db->transactional(function (ConnectionInterface $db) use (
                $name,
                $pharmacyName,
                $phone,
                $email,
                $password,
                $brandImagePath,
            ): array {
                $now = gmdate('Y-m-d H:i:s');
                $userInsert = $db->execute(
                    'INSERT INTO users (name, email, phone, password, role, created_at, updated_at)
                     VALUES (:name, :email, :phone, :password, :role, :created, :updated)',
                    [
                        'name' => $name,
                        'email' => $email,
                        'phone' => $phone,
                        'password' => password_hash($password, PASSWORD_DEFAULT),
                        'role' => 'pharmacist',
                        'created' => $now,
                        'updated' => $now,
                    ],
                );
                $userId = (int)$userInsert->lastInsertId();
                $pharmacyData = [
                    'owner' => $userId,
                    'name' => $pharmacyName,
                    'phone' => $phone,
                    'status' => 'review',
                    'created' => $now,
                    'updated' => $now,
                ];
                if ($brandImagePath !== null) {
                    $pharmacyData['brand_image_path'] = $brandImagePath;
                    $pharmacyInsert = $db->execute(
                        'INSERT INTO pharmacies (owner_id, name, brand_image_path, phone, status, created_at, updated_at)
                         VALUES (:owner, :name, :brand_image_path, :phone, :status, :created, :updated)',
                        $pharmacyData,
                    );
                } else {
                    $pharmacyInsert = $db->execute(
                        'INSERT INTO pharmacies (owner_id, name, phone, status, created_at, updated_at)
                         VALUES (:owner, :name, :phone, :status, :created, :updated)',
                        $pharmacyData,
                    );
                }
                $pharmacyId = (int)$pharmacyInsert->lastInsertId();
                $token = $this->issueToken($db, $userId, $now);
                $this->logActivity($db, $userId, $pharmacyId, 'pharmacy.registered', ['status' => 'review'], $now);

                return [
                    'user' => [
                        'id' => $userId,
                        'name' => $name,
                        'email' => $email,
                        'phone' => $phone,
                        'role' => 'pharmacist',
                    ],
                    'pharmacy' => [
                        'id' => $pharmacyId,
                        'owner_id' => $userId,
                        'name' => $pharmacyName,
                        'brand_image_path' => $brandImagePath,
                        'phone' => $phone,
                        'status' => 'review',
                    ],
                    'token' => $token,
                ];
            });
        } catch (\Throwable $error) {
            if ($brandImageFullPath !== null && is_file($brandImageFullPath) && !unlink($brandImageFullPath)) {
                Log::error('Unable to remove a pharmacy brand image after registration failed.');
            }
            throw $error;
        }

        return $this->jsonResponse(['data' => $result], 201);
    }

    /** Authenticate a user with a phone number or email. */
    public function login(): Response
    {
        $this->request->allowMethod(['post']);
        $data = $this->request->getData();
        $identifier = trim((string)($data['identifier'] ?? ''));
        $password = (string)($data['password'] ?? '');
        if ($identifier === '' || $password === '' || mb_strlen($identifier) > 190 || mb_strlen($password) > 128) {
            return $this->jsonResponse(['message' => 'The given data was invalid.'], 422);
        }

        if ($this->isRateLimited()) {
            return $this->jsonResponse(['message' => 'Too many login attempts. Try again shortly.'], 429);
        }
        $db = ConnectionManager::get('default');

        $column = str_contains($identifier, '@') ? 'email' : 'phone';
        $user = $db->execute(
            "SELECT id, name, email, phone, password, role FROM users WHERE {$column} = :identifier LIMIT 1",
            ['identifier' => $identifier],
        )->fetch('assoc');
        if (!$user || !password_verify($password, $user['password'])) {
            return $this->jsonResponse(['message' => 'The provided credentials are incorrect.'], 401);
        }

        $token = $this->issueToken($db, (int)$user['id'], gmdate('Y-m-d H:i:s'));
        unset($user['password']);

        return $this->jsonResponse(['data' => ['user' => $user, 'token' => $token]]);
    }

    /** Authenticate a staff member using a valid pharmacy-issued QR badge. */
    public function staffQrLogin(): Response
    {
        $this->request->allowMethod(['post']);
        if ($this->isRateLimited()) {
            return $this->jsonResponse(['message' => 'Too many authentication attempts. Try again shortly.'], 429);
        }

        $credential = trim((string)$this->request->getData('credential', ''));
        if (!preg_match('/^Pharmora-STAFF:v1:([a-f0-9]{64})$/i', $credential, $matches)) {
            return $this->jsonResponse(['message' => 'This staff QR badge is invalid or expired.'], 401);
        }

        $db = ConnectionManager::get('default');
        $result = $db->transactional(function (ConnectionInterface $db) use ($matches): ?array {
            $user = $db->execute(
                'SELECT users.id, users.name, users.email, users.phone, users.role
                 FROM staff_qr_badges
                 INNER JOIN pharmacy_staff
                   ON pharmacy_staff.user_id = staff_qr_badges.user_id
                  AND pharmacy_staff.pharmacy_id = staff_qr_badges.pharmacy_id
                 INNER JOIN users ON users.id = staff_qr_badges.user_id
                 INNER JOIN pharmacies ON pharmacies.id = staff_qr_badges.pharmacy_id
                 WHERE staff_qr_badges.token_hash = :hash
                   AND staff_qr_badges.revoked_at IS NULL
                   AND staff_qr_badges.expires_at > UTC_TIMESTAMP()
                   AND pharmacies.status = :status
                   AND users.role = :role
                 LIMIT 1 FOR UPDATE',
                [
                    'hash' => hash('sha256', strtolower($matches[1])),
                    'status' => 'active',
                    'role' => 'staff',
                ],
            )->fetch('assoc');
            if (!$user) {
                return null;
            }

            $token = $this->issueToken($db, (int)$user['id'], gmdate('Y-m-d H:i:s'));

            return ['user' => $user, 'token' => $token];
        });

        if ($result === null) {
            return $this->jsonResponse(['message' => 'This staff QR badge is invalid or expired.'], 401);
        }

        return $this->jsonResponse(['data' => $result]);
    }

    /** List staff members and current badge status for an owned pharmacy. */
    public function staff(string $pharmacyId): Response
    {
        $this->request->allowMethod(['get']);
        $identity = $this->requireUser();
        if ($identity instanceof Response) {
            return $identity;
        }
        $pharmacy = $this->managedPharmacy($identity, (int)$pharmacyId);
        if (!$pharmacy) {
            return $this->jsonResponse(['message' => 'Pharmacy not found.'], 404);
        }

        $members = ConnectionManager::get('default')->execute(
            'SELECT users.id, users.name, users.email, users.phone,
                    staff_qr_badges.expires_at AS badge_expires_at,
                    staff_qr_badges.revoked_at AS badge_revoked_at
             FROM pharmacy_staff
             INNER JOIN users ON users.id = pharmacy_staff.user_id
             LEFT JOIN staff_qr_badges ON staff_qr_badges.user_id = users.id
             WHERE pharmacy_staff.pharmacy_id = :pharmacy
             ORDER BY users.name',
            ['pharmacy' => $pharmacyId],
        )->fetchAll('assoc');
        foreach ($members as &$member) {
            $member['badge_active'] = $member['badge_revoked_at'] === null
                && $member['badge_expires_at'] !== null
                && strtotime((string)$member['badge_expires_at']) > time();
        }
        unset($member);

        return $this->jsonResponse(['data' => $members]);
    }

    /** Create a pharmacy staff account and return its one-time QR credential. */
    public function createStaff(string $pharmacyId): Response
    {
        $this->request->allowMethod(['post']);
        $identity = $this->requireUser();
        if ($identity instanceof Response) {
            return $identity;
        }
        $pharmacy = $this->managedPharmacy($identity, (int)$pharmacyId);
        if (!$pharmacy) {
            return $this->jsonResponse(['message' => 'Pharmacy not found.'], 404);
        }
        if ($pharmacy['status'] !== 'active') {
            return $this->jsonResponse(['message' => 'Staff access is available after the pharmacy is approved.'], 409);
        }

        $data = $this->request->getData();
        $name = trim((string)($data['name'] ?? ''));
        $phone = trim((string)($data['phone'] ?? ''));
        $email = isset($data['email']) ? strtolower(trim((string)$data['email'])) : '';
        if ($name === '' || mb_strlen($name) > 120 || $phone === '' || mb_strlen($phone) > 32) {
            return $this->jsonResponse(['message' => 'Enter a staff name and a valid phone number.'], 422);
        }
        if ($email !== '' && (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 190)) {
            return $this->jsonResponse(['message' => 'Enter a valid email address.'], 422);
        }

        $db = ConnectionManager::get('default');
        $duplicate = $db->execute(
            'SELECT id FROM users WHERE phone = :phone OR (:has_email = 1 AND email = :email) LIMIT 1',
            ['phone' => $phone, 'email' => $email, 'has_email' => $email === '' ? 0 : 1],
        )->fetch('assoc');
        if ($duplicate) {
            return $this->jsonResponse(['message' => 'This phone number or email is already registered.'], 422);
        }

        $result = $db->transactional(function (ConnectionInterface $db) use (
            $name,
            $phone,
            $email,
            $identity,
            $pharmacyId,
        ): array {
            $now = gmdate('Y-m-d H:i:s');
            $insert = $db->execute(
                'INSERT INTO users (name, email, phone, password, role, created_at, updated_at)
                 VALUES (:name, :email, :phone, :password, :role, :created, :updated)',
                [
                    'name' => $name,
                    'email' => $email === '' ? null : $email,
                    'phone' => $phone,
                    'password' => password_hash(bin2hex(random_bytes(32)), PASSWORD_DEFAULT),
                    'role' => 'staff',
                    'created' => $now,
                    'updated' => $now,
                ],
            );
            $staffId = (int)$insert->lastInsertId();
            $db->execute(
                'INSERT INTO pharmacy_staff (user_id, pharmacy_id, created_by, created_at)
                 VALUES (:user, :pharmacy, :actor, :created)',
                [
                    'user' => $staffId,
                    'pharmacy' => $pharmacyId,
                    'actor' => $identity['id'],
                    'created' => $now,
                ],
            );
            $badge = $this->newStaffBadge($db, $staffId, (int)$pharmacyId, (int)$identity['id'], $now);
            $this->logActivity(
                $db,
                (int)$identity['id'],
                (int)$pharmacyId,
                'staff.qr_badge_issued',
                ['staff_id' => $staffId],
                $now,
            );

            return [
                'user' => ['id' => $staffId, 'name' => $name, 'email' => $email ?: null, 'phone' => $phone, 'role' => 'staff'],
                'badge' => $badge,
            ];
        });

        return $this->jsonResponse(['data' => $result], 201);
    }

    /** Issue a replacement badge, invalidating the previous credential and sessions. */
    public function issueStaffBadge(string $pharmacyId, string $staffId): Response
    {
        $this->request->allowMethod(['post']);
        $identity = $this->requireUser();
        if ($identity instanceof Response) {
            return $identity;
        }
        $pharmacy = $this->managedPharmacy($identity, (int)$pharmacyId);
        if (!$pharmacy) {
            return $this->jsonResponse(['message' => 'Pharmacy not found.'], 404);
        }
        if ($pharmacy['status'] !== 'active') {
            return $this->jsonResponse(['message' => 'Staff access is available after the pharmacy is approved.'], 409);
        }
        $db = ConnectionManager::get('default');
        $member = $db->execute(
            'SELECT users.id FROM pharmacy_staff
             INNER JOIN users ON users.id = pharmacy_staff.user_id
             WHERE pharmacy_staff.pharmacy_id = :pharmacy AND users.id = :staff AND users.role = :role',
            ['pharmacy' => $pharmacyId, 'staff' => $staffId, 'role' => 'staff'],
        )->fetch('assoc');
        if (!$member) {
            return $this->jsonResponse(['message' => 'Staff member not found.'], 404);
        }

        $badge = $db->transactional(function (ConnectionInterface $db) use (
            $pharmacyId,
            $staffId,
            $identity,
        ): array {
            $now = gmdate('Y-m-d H:i:s');
            $badge = $this->newStaffBadge($db, (int)$staffId, (int)$pharmacyId, (int)$identity['id'], $now);
            $db->execute('DELETE FROM api_tokens WHERE user_id = :staff', ['staff' => $staffId]);
            $this->logActivity(
                $db,
                (int)$identity['id'],
                (int)$pharmacyId,
                'staff.qr_badge_reissued',
                ['staff_id' => (int)$staffId],
                $now,
            );

            return $badge;
        });

        return $this->jsonResponse(['data' => ['badge' => $badge]]);
    }

    /** Revoke a staff badge and all active staff API tokens. */
    public function revokeStaffBadge(string $pharmacyId, string $staffId): Response
    {
        $this->request->allowMethod(['delete']);
        $identity = $this->requireUser();
        if ($identity instanceof Response) {
            return $identity;
        }
        $pharmacy = $this->managedPharmacy($identity, (int)$pharmacyId);
        if (!$pharmacy) {
            return $this->jsonResponse(['message' => 'Pharmacy not found.'], 404);
        }

        $db = ConnectionManager::get('default');
        $revoked = $db->transactional(function (ConnectionInterface $db) use (
            $pharmacyId,
            $staffId,
            $identity,
        ): bool {
            $now = gmdate('Y-m-d H:i:s');
            $result = $db->execute(
                'UPDATE staff_qr_badges SET revoked_at = :revoked, updated_at = :updated
                 WHERE user_id = :staff AND pharmacy_id = :pharmacy AND revoked_at IS NULL',
                ['revoked' => $now, 'updated' => $now, 'staff' => $staffId, 'pharmacy' => $pharmacyId],
            );
            if ($result->rowCount() === 0) {
                return false;
            }

            $db->execute('DELETE FROM api_tokens WHERE user_id = :staff', ['staff' => $staffId]);
            $this->logActivity(
                $db,
                (int)$identity['id'],
                (int)$pharmacyId,
                'staff.qr_badge_revoked',
                ['staff_id' => (int)$staffId],
                $now,
            );

            return true;
        });
        if (!$revoked) {
            return $this->jsonResponse(['message' => 'No active QR badge was found for this staff member.'], 404);
        }

        return $this->jsonResponse(['message' => 'Staff QR badge revoked.']);
    }

    /** Send a password-reset code to an account email without revealing account existence. */
    public function sendPasswordResetCode(): Response
    {
        $this->request->allowMethod(['post']);
        if ($this->isRateLimited()) {
            return $this->jsonResponse(['message' => 'Too many authentication attempts. Try again shortly.'], 429);
        }
        $email = strtolower(trim((string)$this->request->getData('email', '')));
        if ($email === '' || mb_strlen($email) > 190 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return $this->jsonResponse(['message' => 'Enter a valid email address.'], 422);
        }

        $db = ConnectionManager::get('default');
        $emailHash = hash('sha256', $email);
        $now = gmdate('Y-m-d H:i:s');
        $reset = $db->transactional(function (ConnectionInterface $db) use ($email, $emailHash, $now): ?array {
            $recent = $db->execute(
                'SELECT id FROM password_reset_codes
                 WHERE email_hash = :email_hash
                   AND created_at >= UTC_TIMESTAMP() - INTERVAL 1 MINUTE
                 ORDER BY id DESC LIMIT 1 FOR UPDATE',
                ['email_hash' => $emailHash],
            )->fetch('assoc');
            if ($recent) {
                return null;
            }

            $db->execute(
                'UPDATE password_reset_codes SET used_at = :used
                 WHERE email_hash = :email_hash AND used_at IS NULL',
                ['used' => $now, 'email_hash' => $emailHash],
            );
            $user = $db->execute(
                'SELECT id FROM users WHERE email = :email LIMIT 1',
                ['email' => $email],
            )->fetch('assoc');
            $code = $user ? (string)random_int(100000, 999999) : null;
            $expires = $user ? gmdate('Y-m-d H:i:s', time() + 600) : $now;
            $insert = $db->execute(
                'INSERT INTO password_reset_codes
                    (user_id, email_hash, code_hash, attempts, expires_at, created_at)
                 VALUES (:user, :email_hash, :code_hash, 0, :expires, :created)',
                [
                    'user' => $user ? (int)$user['id'] : null,
                    'email_hash' => $emailHash,
                    'code_hash' => $code === null ? null : password_hash($code, PASSWORD_DEFAULT),
                    'expires' => $expires,
                    'created' => $now,
                ],
            );

            return $user ? ['id' => (int)$insert->lastInsertId(), 'code' => $code] : null;
        });

        if ($reset !== null) {
            try {
                (new Mailer('default'))
                    ->setTo($email)
                    ->setSubject('Your password reset code for Pharmora')
                    ->deliver(
                        "Your password reset code for Pharmora is {$reset['code']}.\n"
                        . "It expires in 10 minutes. If you did not request it, you can ignore this email.\n\n"
                        . "رمز إعادة تعيين كلمة المرور لفارمورا هو {$reset['code']}.\n"
                        . 'تنتهي صلاحيته خلال ١٠ دقائق. إذا لم تطلبه، يمكنك تجاهل هذه الرسالة.',
                    );
            } catch (CakeException | SocketException $exception) {
                $db->execute(
                    'DELETE FROM password_reset_codes WHERE id = :id',
                    ['id' => $reset['id']],
                );
                Log::error('Password reset email delivery failed: ' . $exception::class);

                return $this->jsonResponse([
                    'message' => 'Password reset email is temporarily unavailable. Please try again later.',
                ], 503);
            }
        }

        return $this->jsonResponse([
            'message' => 'If an account exists for this email, a verification code has been sent.',
        ], 202);
    }

    /** Verify a one-time code, update the password, and revoke existing tokens. */
    public function resetPassword(): Response
    {
        $this->request->allowMethod(['post']);
        if ($this->isRateLimited()) {
            return $this->jsonResponse(['message' => 'Too many authentication attempts. Try again shortly.'], 429);
        }
        $email = strtolower(trim((string)$this->request->getData('email', '')));
        $code = trim((string)$this->request->getData('code', ''));
        $password = (string)$this->request->getData('password', '');
        if (
            !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 190
            || !preg_match('/^[0-9]{6}$/', $code)
            || mb_strlen($password) < 8 || mb_strlen($password) > 128
        ) {
            return $this->jsonResponse(['message' => 'The reset details are invalid.'], 422);
        }

        $emailHash = hash('sha256', $email);
        $db = ConnectionManager::get('default');
        $updated = $db->transactional(function (ConnectionInterface $db) use ($emailHash, $code, $password): bool {
            $reset = $db->execute(
                'SELECT id, user_id, code_hash, attempts FROM password_reset_codes
                 WHERE email_hash = :email_hash AND code_hash IS NOT NULL AND used_at IS NULL
                   AND expires_at > UTC_TIMESTAMP()
                 ORDER BY id DESC LIMIT 1 FOR UPDATE',
                ['email_hash' => $emailHash],
            )->fetch('assoc');
            if (!$reset || (int)$reset['attempts'] >= 5) {
                return false;
            }
            if (!password_verify($code, $reset['code_hash'])) {
                $db->execute(
                    'UPDATE password_reset_codes SET attempts = attempts + 1 WHERE id = :id',
                    ['id' => $reset['id']],
                );

                return false;
            }

            $userId = (int)$reset['user_id'];
            $now = gmdate('Y-m-d H:i:s');
            $db->execute(
                'UPDATE users SET password = :password, email_verified_at = COALESCE(email_verified_at, :verified),
                    updated_at = :updated WHERE id = :id',
                [
                    'password' => password_hash($password, PASSWORD_DEFAULT),
                    'verified' => $now,
                    'updated' => $now,
                    'id' => $userId,
                ],
            );
            $db->execute('DELETE FROM api_tokens WHERE user_id = :user', ['user' => $userId]);
            $db->execute(
                'UPDATE password_reset_codes SET used_at = :used WHERE id = :id',
                ['used' => $now, 'id' => $reset['id']],
            );

            return true;
        });

        if (!$updated) {
            return $this->jsonResponse(['message' => 'The code is invalid or has expired.'], 422);
        }

        return $this->jsonResponse(['message' => 'Password updated. Please sign in with your new password.']);
    }

    /** Revoke the current bearer token. */
    public function logout(): Response
    {
        $this->request->allowMethod(['post']);
        $identity = $this->requireUser();
        if ($identity instanceof Response) {
            return $identity;
        }

        ConnectionManager::get('default')->execute(
            'DELETE FROM api_tokens WHERE id = :id',
            ['id' => $identity['token_id']],
        );

        return $this->jsonResponse(['message' => 'Signed out.']);
    }

    /** Return the authenticated user's profile and pharmacies. */
    public function me(): Response
    {
        $identity = $this->requireUser();
        if ($identity instanceof Response) {
            return $identity;
        }

        if ($identity['role'] === 'staff') {
            $pharmacies = ConnectionManager::get('default')->execute(
                'SELECT pharmacies.* FROM pharmacies
                 INNER JOIN pharmacy_staff ON pharmacy_staff.pharmacy_id = pharmacies.id
                 WHERE pharmacy_staff.user_id = :user ORDER BY pharmacies.created_at DESC',
                ['user' => $identity['id']],
            )->fetchAll('assoc');
        } else {
            $pharmacies = ConnectionManager::get('default')->execute(
                'SELECT * FROM pharmacies WHERE owner_id = :owner ORDER BY created_at DESC',
                ['owner' => $identity['id']],
            )->fetchAll('assoc');
        }

        return $this->jsonResponse([
            'data' => [
                'user' => $this->publicUser($identity),
                'pharmacies' => $pharmacies,
            ],
        ]);
    }

    /** List pharmacies visible to the authenticated user. */
    public function pharmacies(): Response
    {
        $identity = $this->requireUser();
        if ($identity instanceof Response) {
            return $identity;
        }

        $status = (string)$this->request->getQuery('status', '');
        $search = trim((string)$this->request->getQuery('search', ''));
        $limit = filter_var($this->request->getQuery('limit', 50), FILTER_VALIDATE_INT);
        $page = filter_var($this->request->getQuery('page', 1), FILTER_VALIDATE_INT);
        $licenseWithinDays = $this->request->getQuery('license_within_days');
        $licenseWithinDays = $licenseWithinDays === null || $licenseWithinDays === ''
            ? null
            : filter_var($licenseWithinDays, FILTER_VALIDATE_INT);
        if (
            ($status !== '' && !in_array($status, ['review', 'active', 'suspended', 'rejected'], true))
            || $limit === false || $limit < 1 || $limit > 100
            || $page === false || $page < 1 || $page > 100000 || mb_strlen($search) > 120
            || ($licenseWithinDays !== null && ($licenseWithinDays === false || $licenseWithinDays < 1 || $licenseWithinDays > 365))
        ) {
            return $this->jsonResponse(['message' => 'Invalid query parameters.'], 422);
        }

        $where = ' WHERE 1 = 1';
        $params = [];
        if ($identity['role'] === 'staff') {
            $where .= ' AND pharmacies.id IN
                (SELECT pharmacy_id FROM pharmacy_staff WHERE user_id = :staff_user)';
            $params['staff_user'] = $identity['id'];
        } elseif ($identity['role'] !== 'owner') {
            $where .= ' AND pharmacies.owner_id = :owner';
            $params['owner'] = $identity['id'];
        }
        if ($status !== '') {
            $where .= ' AND pharmacies.status = :status';
            $params['status'] = $status;
        }
        if ($search !== '') {
            $where .= ' AND (pharmacies.name LIKE :search_name OR pharmacies.city LIKE :search_city';
            $where .= ' OR users.name LIKE :search_owner OR users.email LIKE :search_email)';
            $term = '%' . addcslashes($search, '%_\\') . '%';
            $params += [
                'search_name' => $term,
                'search_city' => $term,
                'search_owner' => $term,
                'search_email' => $term,
            ];
        }
        if ($licenseWithinDays !== null) {
            $where .= ' AND pharmacies.license_expires_at BETWEEN CURDATE()
                AND DATE_ADD(CURDATE(), INTERVAL ' . (int)$licenseWithinDays . ' DAY)';
        }
        $db = ConnectionManager::get('default');
        $join = ' FROM pharmacies INNER JOIN users ON users.id = pharmacies.owner_id';
        $total = (int)$db->execute('SELECT COUNT(*) AS total' . $join . $where, $params)->fetch('assoc')['total'];
        $offset = ($page - 1) * $limit;
        $rows = $db->execute(
            'SELECT pharmacies.*, users.name AS owner_name, users.email AS owner_email'
            . $join . $where . ' ORDER BY pharmacies.created_at DESC LIMIT ' . (int)$limit
            . ' OFFSET ' . (int)$offset,
            $params,
        )->fetchAll('assoc');

        return $this->jsonResponse([
            'data' => $rows,
            'meta' => [
                'page' => $page,
                'limit' => $limit,
                'total' => $total,
                'pages' => (int)ceil($total / $limit),
            ],
        ]);
    }

    /** Return one pharmacy visible to the authenticated user. */
    public function pharmacy(): Response
    {
        $this->request->allowMethod(['get']);
        $identity = $this->requireUser();
        if ($identity instanceof Response) {
            return $identity;
        }

        $pharmacyId = filter_var($this->request->getParam('pharmacyId'), FILTER_VALIDATE_INT);
        $sql = 'SELECT pharmacies.*, users.name AS owner_name, users.email AS owner_email
                FROM pharmacies INNER JOIN users ON users.id = pharmacies.owner_id
                WHERE pharmacies.id = :id';
        $params = ['id' => $pharmacyId];
        if ($identity['role'] === 'staff') {
            $sql .= ' AND pharmacies.id IN
                (SELECT pharmacy_id FROM pharmacy_staff WHERE user_id = :staff_user)';
            $params['staff_user'] = $identity['id'];
        } elseif ($identity['role'] !== 'owner') {
            $sql .= ' AND pharmacies.owner_id = :owner';
            $params['owner'] = $identity['id'];
        }
        $pharmacy = ConnectionManager::get('default')->execute($sql, $params)->fetch('assoc');
        if (!$pharmacy) {
            return $this->jsonResponse(['message' => 'Pharmacy not found.'], 404);
        }

        return $this->jsonResponse(['data' => $pharmacy]);
    }

    /** Apply an owner review action to a pharmacy. */
    public function reviewPharmacy(): Response
    {
        $this->request->allowMethod(['patch']);
        $identity = $this->requireOwner();
        if ($identity instanceof Response) {
            return $identity;
        }
        $action = (string)($this->request->getData('action') ?? '');
        if (!in_array($action, ['accept', 'reject', 'suspend'], true)) {
            return $this->jsonResponse(['message' => 'The action must be accept, reject, or suspend.'], 422);
        }

        $pharmacyId = filter_var($this->request->getParam('pharmacyId'), FILTER_VALIDATE_INT);
        $db = ConnectionManager::get('default');
        $pharmacy = $db->execute(
            'SELECT * FROM pharmacies WHERE id = :id',
            ['id' => $pharmacyId],
        )->fetch('assoc');
        if (!$pharmacy) {
            return $this->jsonResponse(['message' => 'Pharmacy not found.'], 404);
        }
        $allowed = $pharmacy['status'] === 'review'
            ? in_array($action, ['accept', 'reject'], true)
            : ($pharmacy['status'] === 'active' && $action === 'suspend');
        if (!$allowed) {
            return $this->jsonResponse(['message' => 'This action is not valid for the pharmacy status.'], 409);
        }

        $status = match ($action) {
            'accept' => 'active',
            'reject' => 'rejected',
            'suspend' => 'suspended',
        };
        $activityName = $action === 'suspend' ? 'suspended' : ($action === 'accept' ? 'approved' : 'rejected');
        $activity = 'pharmacy.' . $activityName;
        $db->transactional(function (ConnectionInterface $db) use ($pharmacyId, $status, $activity, $identity): void {
            $now = gmdate('Y-m-d H:i:s');
            $db->execute(
                'UPDATE pharmacies SET status = :status, updated_at = :updated WHERE id = :id',
                ['status' => $status, 'updated' => $now, 'id' => $pharmacyId],
            );
            $this->logActivity($db, (int)$identity['id'], (int)$pharmacyId, $activity, ['status' => $status], $now);
        });
        $updated = $db->execute('SELECT * FROM pharmacies WHERE id = :id', ['id' => $pharmacyId])->fetch('assoc');

        return $this->jsonResponse(['data' => $updated]);
    }

    /** Summarize pharmacy statuses and upcoming license expirations. */
    public function summary(): Response
    {
        $identity = $this->requireOwner();
        if ($identity instanceof Response) {
            return $identity;
        }
        $row = ConnectionManager::get('default')->execute(
            "SELECT COUNT(*) AS total,
                SUM(status = 'active') AS active,
                SUM(status = 'review') AS pending,
                SUM(status = 'suspended') AS suspended,
                SUM(status = 'rejected') AS rejected,
                SUM(
                    license_expires_at BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
                ) AS licenses_expiring_30_days,
                SUM(
                    license_expires_at BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 60 DAY)
                ) AS licenses_expiring_60_days
             FROM pharmacies",
        )->fetch('assoc');
        foreach ($row as $key => $value) {
            $row[$key] = (int)$value;
        }

        $monthStart = new \DateTimeImmutable('first day of this month 00:00:00', new \DateTimeZone('UTC'));
        $firstMonth = $monthStart->modify('-11 months');
        $nextMonth = $monthStart->modify('+1 month');
        $monthlyRows = ConnectionManager::get('default')->execute(
            "SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS count
             FROM pharmacies WHERE created_at >= :start AND created_at < :end
             GROUP BY DATE_FORMAT(created_at, '%Y-%m')",
            [
                'start' => $firstMonth->format('Y-m-d H:i:s'),
                'end' => $nextMonth->format('Y-m-d H:i:s'),
            ],
        )->fetchAll('assoc');
        $countsByMonth = [];
        foreach ($monthlyRows as $monthlyRow) {
            $countsByMonth[$monthlyRow['month']] = (int)$monthlyRow['count'];
        }
        $row['monthly_registrations'] = [];
        for ($offset = 0; $offset < 12; $offset++) {
            $month = $firstMonth->modify('+' . $offset . ' months')->format('Y-m');
            $row['monthly_registrations'][] = [
                'month' => $month,
                'count' => $countsByMonth[$month] ?? 0,
            ];
        }

        return $this->jsonResponse(['data' => $row]);
    }

    /** Return the latest owner activity records. */
    public function activities(): Response
    {
        $identity = $this->requireOwner();
        if ($identity instanceof Response) {
            return $identity;
        }
        $pharmacyId = $this->request->getQuery('pharmacy_id');
        $pharmacyId = $pharmacyId === null || $pharmacyId === ''
            ? null
            : filter_var($pharmacyId, FILTER_VALIDATE_INT);
        if ($pharmacyId === false || ($pharmacyId !== null && $pharmacyId < 1)) {
            return $this->jsonResponse(['message' => 'Invalid pharmacy_id query parameter.'], 422);
        }
        $sql = 'SELECT activity_logs.*, users.name AS actor_name, pharmacies.name AS pharmacy_name
                FROM activity_logs
                LEFT JOIN users ON users.id = activity_logs.actor_id
                LEFT JOIN pharmacies ON pharmacies.id = activity_logs.pharmacy_id';
        $params = [];
        if ($pharmacyId !== null) {
            $sql .= ' WHERE activity_logs.pharmacy_id = :pharmacy';
            $params['pharmacy'] = $pharmacyId;
        }
        $sql .= ' ORDER BY activity_logs.created_at DESC LIMIT 100';
        $rows = ConnectionManager::get('default')->execute($sql, $params)->fetchAll('assoc');
        foreach ($rows as &$row) {
            $row['metadata'] = $row['metadata'] === null
                ? null
                : json_decode($row['metadata'], true, 512, JSON_THROW_ON_ERROR);
        }
        unset($row);

        return $this->jsonResponse(['data' => $rows]);
    }

    /** Resolve the authenticated user from the bearer token. */
    private function requireUser(): array|Response
    {
        $authorization = $this->request->getHeaderLine('Authorization');
        if (!preg_match('/^Bearer ([a-f0-9]{64})$/i', $authorization, $matches)) {
            return $this->jsonResponse(['message' => 'Unauthenticated.'], 401);
        }

        $db = ConnectionManager::get('default');
        $identity = $db->execute(
            'SELECT api_tokens.id AS token_id, api_tokens.user_id AS id, users.name, users.email,
                    users.phone, users.role
             FROM api_tokens INNER JOIN users ON users.id = api_tokens.user_id
             WHERE api_tokens.token_hash = :hash AND api_tokens.expires_at > UTC_TIMESTAMP()
             LIMIT 1',
            ['hash' => hash('sha256', $matches[1])],
        )->fetch('assoc');
        if (!$identity) {
            return $this->jsonResponse(['message' => 'Unauthenticated.'], 401);
        }
        $db->execute(
            'UPDATE api_tokens SET last_used_at = UTC_TIMESTAMP() WHERE id = :id',
            ['id' => $identity['token_id']],
        );

        return $identity;
    }

    /** Enforce the per-IP authentication request limit. */
    private function isRateLimited(): bool
    {
        $db = ConnectionManager::get('default');
        $ipHash = hash('sha256', $this->request->clientIp() ?? 'unknown');
        $db->execute('DELETE FROM api_login_attempts WHERE attempted_at < UTC_TIMESTAMP() - INTERVAL 1 DAY');
        $attempts = $db->execute(
            'SELECT COUNT(*) AS attempts FROM api_login_attempts
             WHERE ip_hash = :ip_hash AND attempted_at > UTC_TIMESTAMP() - INTERVAL 1 MINUTE',
            ['ip_hash' => $ipHash],
        )->fetch('assoc');
        if ((int)$attempts['attempts'] >= 10) {
            return true;
        }

        $db->execute('INSERT INTO api_login_attempts (ip_hash) VALUES (:ip_hash)', ['ip_hash' => $ipHash]);

        return false;
    }

    /** Require the authenticated user to have the owner role. */
    private function requireOwner(): array|Response
    {
        $identity = $this->requireUser();
        if ($identity instanceof Response) {
            return $identity;
        }
        if ($identity['role'] !== 'owner') {
            return $this->jsonResponse(['message' => 'Forbidden.'], 403);
        }

        return $identity;
    }

    /** Return a pharmacy only when the authenticated user may manage it. */
    private function managedPharmacy(array $identity, int $pharmacyId): array|false
    {
        $sql = 'SELECT * FROM pharmacies WHERE id = :id';
        $params = ['id' => $pharmacyId];
        if ($identity['role'] !== 'owner') {
            if ($identity['role'] !== 'pharmacist') {
                return false;
            }
            $sql .= ' AND owner_id = :owner';
            $params['owner'] = $identity['id'];
        }

        return ConnectionManager::get('default')->execute($sql, $params)->fetch('assoc');
    }

    /** Generate and persist a hashed bearer token. */
    private function issueToken(ConnectionInterface $db, int $userId, string $now): string
    {
        $plainTextToken = bin2hex(random_bytes(32));
        $db->execute(
            'INSERT INTO api_tokens (user_id, token_hash, name, expires_at, created_at, updated_at)
             VALUES (:user, :hash, :name, :expires, :created, :updated)',
            [
                'user' => $userId,
                'hash' => hash('sha256', $plainTextToken),
                'name' => 'web',
                'expires' => gmdate('Y-m-d H:i:s', time() + 30 * 24 * 60 * 60),
                'created' => $now,
                'updated' => $now,
            ],
        );

        return $plainTextToken;
    }

    /** Store only a hash and return the new 90-day credential once. */
    private function newStaffBadge(
        ConnectionInterface $db,
        int $staffId,
        int $pharmacyId,
        int $issuedBy,
        string $now,
    ): array {
        $token = bin2hex(random_bytes(32));
        $expiresAt = gmdate('Y-m-d H:i:s', time() + 90 * 24 * 60 * 60);
        $existing = $db->execute(
            'SELECT user_id FROM staff_qr_badges WHERE user_id = :user LIMIT 1',
            ['user' => $staffId],
        )->fetch('assoc');
        $values = [
            'pharmacy' => $pharmacyId,
            'hash' => hash('sha256', $token),
            'issued_by' => $issuedBy,
            'expires' => $expiresAt,
            'updated' => $now,
        ];
        if ($existing) {
            $db->execute(
                'UPDATE staff_qr_badges
                 SET pharmacy_id = :pharmacy, token_hash = :hash, issued_by = :issued_by,
                     expires_at = :expires, revoked_at = NULL, updated_at = :updated
                 WHERE user_id = :user',
                $values + ['user' => $staffId],
            );
        } else {
            $db->execute(
                'INSERT INTO staff_qr_badges
                 (user_id, pharmacy_id, token_hash, issued_by, expires_at, created_at, updated_at)
                 VALUES (:user, :pharmacy, :hash, :issued_by, :expires, :created, :updated)',
                $values + ['user' => $staffId, 'created' => $now],
            );
        }

        return [
            'credential' => 'Pharmora-STAFF:v1:' . $token,
            'expires_at' => gmdate('Y-m-d\TH:i:s\Z', strtotime($expiresAt)),
        ];
    }

    /** Record an action in the activity log. */
    private function logActivity(
        ConnectionInterface $db,
        ?int $actorId,
        ?int $pharmacyId,
        string $action,
        array $metadata,
        string $createdAt,
    ): void {
        $db->execute(
            'INSERT INTO activity_logs (actor_id, pharmacy_id, action, metadata, created_at)
             VALUES (:actor, :pharmacy, :action, :metadata, :created)',
            [
                'actor' => $actorId,
                'pharmacy' => $pharmacyId,
                'action' => $action,
                'metadata' => json_encode($metadata, JSON_THROW_ON_ERROR),
                'created' => $createdAt,
            ],
        );
    }

    /** Remove private authentication data from a user record. */
    private function publicUser(array $user): array
    {
        unset($user['password'], $user['token_id']);

        return $user;
    }

    /** Create a JSON response with the requested HTTP status. */
    private function jsonResponse(array $data, int $status = 200): Response
    {
        return $this->response
            ->withType('application/json')
            ->withStatus($status)
            ->withStringBody(json_encode($data, JSON_THROW_ON_ERROR));
    }
}
