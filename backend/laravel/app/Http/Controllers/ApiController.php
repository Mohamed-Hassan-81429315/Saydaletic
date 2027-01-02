<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ResolvesManagedPharmacy;
use App\Mail\PasswordResetCodeMail;
use App\Models\Pharmacy;
use App\Models\User;
use App\Services\StaffAttendanceService;
use Carbon\CarbonImmutable;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

class ApiController extends Controller
{
    use ResolvesManagedPharmacy;

    public function __construct(private StaffAttendanceService $staffAttendance)
    {
    }

    private const INVALID_BRAND_IMAGE_MESSAGE = 'ONLY IMAGE TYPE ARE ALLOWED TO BE BRAND ,  CHECK YOUR DATA THEN TRY AGAIN';

    private const BRAND_IMAGE_MIMES = [
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
        'image/bmp',
    ];

    public function health(): JsonResponse
    {
        DB::select('SELECT 1');

        return response()->json(['status' => 'ok', 'database' => 'connected']);
    }

    public function submitContact(Request $request): JsonResponse
    {
        $request->merge([
            'email' => is_string($request->input('email'))
                ? strtolower(trim($request->input('email')))
                : $request->input('email'),
        ]);
        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:190'],
            'subject' => ['required', 'string', 'max:160'],
            'message' => ['required', 'string', 'max:5000'],
            'website' => ['nullable', 'string', 'max:255'],
        ]);

        if ($validator->fails()) {
            return response()->json(['message' => 'The given data was invalid.', 'errors' => $validator->errors()], 422);
        }

        $data = $validator->validated();
        if (trim($data['website'] ?? '') !== '') {
            return response()->json(['message' => 'The given data was invalid.'], 422);
        }

        DB::table('contact_messages')->insert([
            'name' => trim($data['name']),
            'email' => $data['email'],
            'subject' => trim($data['subject']),
            'message' => trim($data['message']),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json(['message' => 'Your message has been received.'], 201);
    }

    public function register(Request $request): JsonResponse
    {
        $request->merge([
            'email' => is_string($request->input('email'))
                ? strtolower(trim($request->input('email')))
                : $request->input('email'),
        ]);
        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'max:120'],
            'pharmacy_name' => ['required', 'string', 'max:160'],
            'phone' => ['required', 'string', 'max:15', 'regex:/^[0-9]{4,15}$/', 'unique:users,phone'],
            'country_code' => ['required', 'string', 'regex:/^[A-Z]{2}$/'],
            'state' => ['required', 'string', 'max:120'],
            'city' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:190', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'max:128'],
            'pharmacy_brand' => [
                'sometimes',
                'nullable',
                'bail',
                'file',
                'image',
                'mimes:jpg,jpeg,png,gif,webp,bmp',
                'max:2048',
                static function (string $attribute, mixed $value, \Closure $fail): void {
                    if (! $value instanceof UploadedFile) {
                        return;
                    }

                    $path = $value->getPathname();
                    $detectedMime = (new \finfo(FILEINFO_MIME_TYPE))->file($path);
                    $image = @getimagesize($path);
                    if (
                        ! in_array($detectedMime, self::BRAND_IMAGE_MIMES, true)
                        || ! is_array($image)
                        || ! in_array($image['mime'] ?? null, self::BRAND_IMAGE_MIMES, true)
                    ) {
                        $fail(self::INVALID_BRAND_IMAGE_MESSAGE);
                    }
                },
            ],
        ], [
            'pharmacy_brand.file' => self::INVALID_BRAND_IMAGE_MESSAGE,
            'pharmacy_brand.image' => self::INVALID_BRAND_IMAGE_MESSAGE,
            'pharmacy_brand.mimes' => self::INVALID_BRAND_IMAGE_MESSAGE,
        ]);

        if ($validator->fails()) {
            return response()->json(['message' => 'The given data was invalid.', 'errors' => $validator->errors()], 422);
        }

        $data = $validator->validated();
        $brandImagePath = null;
        try {
            [$user, $pharmacy, $token] = DB::transaction(function () use ($data, &$brandImagePath): array {
                $user = User::create([
                    'name' => $data['name'],
                    'email' => $data['email'] ?? null,
                    'phone' => $data['phone'],
                    'password' => Hash::make($data['password']),
                    'role' => 'pharmacist',
                ]);

                $pharmacyData = [
                    'owner_id' => $user->id,
                    'name' => $data['pharmacy_name'],
                    'country_code' => $data['country_code'],
                    'state' => $data['state'],
                    'city' => $data['city'],
                    'phone' => $data['phone'],
                    'status' => 'review',
                ];
                if (isset($data['pharmacy_brand'])) {
                    $brandImagePath = $data['pharmacy_brand']->store('pharmacy-brands', 'public');
                    if ($brandImagePath === false) {
                        throw new \RuntimeException('Unable to store the pharmacy brand image.');
                    }
                    $pharmacyData['brand_image_path'] = $brandImagePath;
                }

                $pharmacy = Pharmacy::create($pharmacyData);
                $token = $this->issueToken($user);
                DB::table('activity_logs')->insert([
                    'actor_id' => $user->id,
                    'pharmacy_id' => $pharmacy->id,
                    'action' => 'pharmacy.registered',
                    'metadata' => json_encode(['status' => 'review'], JSON_THROW_ON_ERROR),
                    'created_at' => now(),
                ]);

                return [$user, $pharmacy, $token];
            });
        } catch (\Throwable $error) {
            if ($brandImagePath !== null) {
                Storage::disk('public')->delete($brandImagePath);
            }
            throw $error;
        }

        return response()->json([
            'data' => ['user' => $this->userData($user), 'pharmacy' => $pharmacy, 'token' => $token],
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        return $this->authenticateUser($request, false);
    }

    public function platformLogin(Request $request): JsonResponse
    {
        return $this->authenticateUser($request, true);
    }

    private function authenticateUser(Request $request, bool $platformOwner): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'identifier' => ['required', 'string', 'max:190'],
            'password' => ['required', 'string', 'max:128'],
        ]);

        if ($validator->fails()) {
            return response()->json(['message' => 'The given data was invalid.', 'errors' => $validator->errors()], 422);
        }

        $identifier = $validator->validated()['identifier'];
        $validIdentifier = str_contains($identifier, '@')
            ? filter_var($identifier, FILTER_VALIDATE_EMAIL) !== false
            : preg_match('/^\+?[0-9][0-9().\s-]{2,30}$/', $identifier) === 1;
        if (! $validIdentifier) {
            return response()->json([
                'message' => 'The given data was invalid.',
                'errors' => ['identifier' => ['Enter a valid email address or phone number.']],
            ], 422);
        }

        $userQuery = User::query()->where(str_contains($identifier, '@') ? 'email' : 'phone', $identifier);
        $user = $platformOwner
            ? $userQuery->where('role', 'owner')->first()
            : $userQuery->where('role', '!=', 'owner')->first();

        if (! $user || ! Hash::check($validator->validated()['password'], $user->password)) {
            return response()->json(['message' => 'The provided credentials are incorrect.'], 401);
        }
        if (! $user->is_active) {
            return response()->json(['message' => 'This account has been deactivated.'], 403);
        }

        return response()->json(['data' => ['user' => $this->userData($user), 'token' => $this->issueToken($user)]]);
    }

    public function staffQrLogin(Request $request): JsonResponse
    {
        $credential = $request->input('credential');
        if (! is_string($credential)
            || ! preg_match('/^Pharmora-STAFF:v1:([a-f0-9]{64})$/i', $credential, $matches)) {
            return response()->json(['message' => 'This staff QR badge is invalid or expired.'], 401);
        }

        $result = DB::transaction(function () use ($matches): ?array {
            $badge = DB::table('staff_qr_badges')
                ->join('pharmacy_staff', 'pharmacy_staff.user_id', '=', 'staff_qr_badges.user_id')
                ->join('users', 'users.id', '=', 'staff_qr_badges.user_id')
                ->join('pharmacies', 'pharmacies.id', '=', 'staff_qr_badges.pharmacy_id')
                ->where('staff_qr_badges.token_hash', hash('sha256', strtolower($matches[1])))
                ->whereColumn('pharmacy_staff.pharmacy_id', 'staff_qr_badges.pharmacy_id')
                ->whereNull('staff_qr_badges.revoked_at')
                ->where('staff_qr_badges.expires_at', '>', now())
                ->where('pharmacies.status', 'active')
                ->where('users.role', 'staff')
                ->where('users.is_active', true)
                ->select('users.*')
                ->lockForUpdate()
                ->first();

            if ($badge === null) {
                return null;
            }

            $user = User::find($badge->id);
            if ($user === null) {
                return null;
            }

            return ['user' => $this->userData($user), 'token' => $this->issueToken($user)];
        });

        if ($result === null) {
            return response()->json(['message' => 'This staff QR badge is invalid or expired.'], 401);
        }

        return response()->json(['data' => $result]);
    }

    public function staff(Request $request, int $pharmacyId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        $pharmacy = $this->managedPharmacy($actor, $pharmacyId);
        if ($pharmacy === null) {
            return response()->json(['message' => 'Pharmacy not found.'], 404);
        }

        $notificationCounts = DB::table('account_notifications')
            ->select('recipient_id')
            ->selectRaw('COUNT(*) as notification_count')
            ->selectRaw('SUM(CASE WHEN read_at IS NOT NULL THEN 1 ELSE 0 END) as read_notification_count')
            ->selectRaw('SUM(CASE WHEN read_at IS NULL THEN 1 ELSE 0 END) as unread_notification_count')
            ->groupBy('recipient_id');
        $staff = DB::table('pharmacy_staff')
            ->join('users', 'users.id', '=', 'pharmacy_staff.user_id')
            ->leftJoin('staff_qr_badges', 'staff_qr_badges.user_id', '=', 'users.id')
            ->leftJoinSub($notificationCounts, 'notification_counts', 'notification_counts.recipient_id', '=', 'users.id')
            ->where('pharmacy_staff.pharmacy_id', $pharmacyId)
            ->where('users.role', 'staff')
            ->select(
                'users.id',
                'users.name',
                'users.email',
                'users.phone',
                'users.created_at',
                DB::raw('COALESCE(notification_counts.notification_count, 0) as notification_count'),
                DB::raw('COALESCE(notification_counts.read_notification_count, 0) as read_notification_count'),
                DB::raw('COALESCE(notification_counts.unread_notification_count, 0) as unread_notification_count'),
                'staff_qr_badges.expires_at as badge_expires_at',
                'staff_qr_badges.revoked_at as badge_revoked_at',
            )
            ->orderBy('users.name')
            ->get()
            ->map(static function (object $member): array {
                $member->badge_active = $member->badge_revoked_at === null
                    && $member->badge_expires_at !== null
                    && now()->lt($member->badge_expires_at);

                return (array) $member;
            });

        return response()->json(['data' => $staff]);
    }

    public function createStaff(Request $request, int $pharmacyId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        $pharmacy = $this->managedPharmacy($actor, $pharmacyId);
        if ($pharmacy === null) {
            return response()->json(['message' => 'Pharmacy not found.'], 404);
        }
        if ($pharmacy->status !== 'active') {
            return response()->json(['message' => 'Staff access is available after the pharmacy is approved.'], 409);
        }

        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:32', 'unique:users,phone'],
            'email' => [
                'required',
                'email',
                'max:190',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)?-[0-9]{3}@gmail\.com$/',
                'unique:users,email',
            ],
        ]);
        $validator->after(function ($validator) use ($request, $pharmacy): void {
            $name = trim((string) $request->input('name', ''));
            if ($name === '') {
                return;
            }

            $normalizeName = static function (string $value): string {
                $normalized = preg_replace('/\s+/u', ' ', trim($value)) ?? trim($value);

                return mb_strtolower($normalized);
            };
            $existingNames = DB::table('pharmacy_staff')
                ->join('users', 'users.id', '=', 'pharmacy_staff.user_id')
                ->where('pharmacy_staff.pharmacy_id', $pharmacy->id)
                ->pluck('users.name');

            foreach ($existingNames as $existingName) {
                if ($normalizeName((string) $existingName) === $normalizeName($name)) {
                    $validator->errors()->add('name', 'This staff member already exists in this pharmacy.');
                    break;
                }
            }
        });
        if ($validator->fails()) {
            return response()->json(['message' => 'The given data was invalid.', 'errors' => $validator->errors()], 422);
        }

        $data = $validator->validated();
        $issued = DB::transaction(function () use ($data, $pharmacy, $actor): array {
            $staffUser = User::create([
                'name' => trim($data['name']),
                'email' => isset($data['email']) ? strtolower(trim($data['email'])) : null,
                'phone' => trim($data['phone']),
                'password' => Hash::make(bin2hex(random_bytes(32))),
                'role' => 'staff',
            ]);
            DB::table('pharmacy_staff')->insert([
                'user_id' => $staffUser->id,
                'pharmacy_id' => $pharmacy->id,
                'created_by' => $actor->id,
                'created_at' => now(),
            ]);
            $badge = $this->newStaffBadge($staffUser->id, $pharmacy->id, $actor->id);
            DB::table('activity_logs')->insert([
                'actor_id' => $actor->id,
                'pharmacy_id' => $pharmacy->id,
                'action' => 'staff.created',
                'metadata' => json_encode(['staff_id' => $staffUser->id, 'name' => $staffUser->name], JSON_THROW_ON_ERROR),
                'created_at' => now(),
            ]);
            DB::table('activity_logs')->insert([
                'actor_id' => $actor->id,
                'pharmacy_id' => $pharmacy->id,
                'action' => 'staff.qr_badge_issued',
                'metadata' => json_encode(['staff_id' => $staffUser->id], JSON_THROW_ON_ERROR),
                'created_at' => now(),
            ]);

            return ['user' => $this->userData($staffUser), 'badge' => $badge];
        });

        return response()->json(['data' => $issued], 201);
    }

    public function issueStaffBadge(Request $request, int $pharmacyId, int $staffId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        $pharmacy = $this->managedPharmacy($actor, $pharmacyId);
        if ($pharmacy === null) {
            return response()->json(['message' => 'Pharmacy not found.'], 404);
        }
        if ($pharmacy->status !== 'active') {
            return response()->json(['message' => 'Staff access is available after the pharmacy is approved.'], 409);
        }
        $staffUser = DB::table('pharmacy_staff')
            ->join('users', 'users.id', '=', 'pharmacy_staff.user_id')
            ->where('pharmacy_staff.pharmacy_id', $pharmacyId)
            ->where('users.id', $staffId)
            ->where('users.role', 'staff')
            ->select('users.id')
            ->first();
        if ($staffUser === null) {
            return response()->json(['message' => 'Staff member not found.'], 404);
        }

        $badge = DB::transaction(function () use ($staffId, $pharmacyId, $actor): array {
            $badge = $this->newStaffBadge($staffId, $pharmacyId, $actor->id);
            DB::table('api_tokens')->where('user_id', $staffId)->delete();
            $this->staffAttendance->closeForUser($staffId, CarbonImmutable::now('UTC'));
            DB::table('activity_logs')->insert([
                'actor_id' => $actor->id,
                'pharmacy_id' => $pharmacyId,
                'action' => 'staff.qr_badge_reissued',
                'metadata' => json_encode(['staff_id' => $staffId], JSON_THROW_ON_ERROR),
                'created_at' => now(),
            ]);

            return $badge;
        });

        return response()->json(['data' => ['badge' => $badge]]);
    }

    public function showStaffBadge(Request $request, int $pharmacyId, int $staffId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        $pharmacy = $this->managedPharmacy($actor, $pharmacyId);
        if ($pharmacy === null) {
            return response()->json(['message' => 'Pharmacy not found.'], 404);
        }

        $staff = DB::table('pharmacy_staff')
            ->join('users', 'users.id', '=', 'pharmacy_staff.user_id')
            ->where('pharmacy_staff.pharmacy_id', $pharmacyId)
            ->where('users.id', $staffId)
            ->where('users.role', 'staff')
            ->select('users.id')
            ->first();
        if ($staff === null) {
            return response()->json(['message' => 'Staff member not found.'], 404);
        }

        $badge = DB::table('staff_qr_badges')
            ->where('user_id', $staffId)
            ->where('pharmacy_id', $pharmacyId)
            ->first(['credential_encrypted', 'expires_at', 'revoked_at']);
        if ($badge === null || $badge->revoked_at !== null || now()->gte($badge->expires_at)) {
            return response()->json(['message' => 'No active QR badge was found for this staff member.'], 404);
        }
        if ($badge->credential_encrypted === null) {
            return response()->json([
                'code' => 'badge_credential_unavailable',
                'message' => 'This QR badge must be reissued before it can be displayed.',
            ], 409);
        }

        $credential = Crypt::decryptString($badge->credential_encrypted);
        DB::table('activity_logs')->insert([
            'actor_id' => $actor->id,
            'pharmacy_id' => $pharmacyId,
            'action' => 'staff.qr_badge_viewed',
            'metadata' => json_encode(['staff_id' => $staffId], JSON_THROW_ON_ERROR),
            'created_at' => now(),
        ]);

        return response()->json(['data' => ['badge' => [
            'credential' => $credential,
            'expires_at' => CarbonImmutable::parse($badge->expires_at)->toISOString(),
        ]]]);
    }

    public function revokeStaffBadge(Request $request, int $pharmacyId, int $staffId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        $pharmacy = $this->managedPharmacy($actor, $pharmacyId);
        if ($pharmacy === null) {
            return response()->json(['message' => 'Pharmacy not found.'], 404);
        }

        $revoked = DB::transaction(function () use ($actor, $pharmacyId, $staffId): bool {
            $updated = DB::table('staff_qr_badges')
                ->where('user_id', $staffId)
                ->where('pharmacy_id', $pharmacyId)
                ->whereNull('revoked_at')
                ->update([
                    'credential_encrypted' => null,
                    'revoked_at' => now(),
                    'updated_at' => now(),
                ]);
            if ($updated === 0) {
                return false;
            }

            DB::table('api_tokens')->where('user_id', $staffId)->delete();
            $this->staffAttendance->closeForUser($staffId, CarbonImmutable::now('UTC'));
            DB::table('activity_logs')->insert([
                'actor_id' => $actor->id,
                'pharmacy_id' => $pharmacyId,
                'action' => 'staff.qr_badge_revoked',
                'metadata' => json_encode(['staff_id' => $staffId], JSON_THROW_ON_ERROR),
                'created_at' => now(),
            ]);

            return true;
        });
        if (! $revoked) {
            return response()->json(['message' => 'No active QR badge was found for this staff member.'], 404);
        }

        return response()->json(['message' => 'Staff QR badge revoked.']);
    }

    public function deleteStaff(Request $request, int $pharmacyId, int $staffId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        $pharmacy = $this->managedPharmacy($actor, $pharmacyId);
        if ($pharmacy === null) {
            return response()->json(['message' => 'Pharmacy not found.'], 404);
        }

        $deleted = DB::transaction(function () use ($actor, $pharmacyId, $staffId): bool {
            $staff = DB::table('pharmacy_staff')
                ->join('users', 'users.id', '=', 'pharmacy_staff.user_id')
                ->where('pharmacy_staff.pharmacy_id', $pharmacyId)
                ->where('users.id', $staffId)
                ->where('users.role', 'staff')
                ->lockForUpdate()
                ->select('users.id', 'users.name', 'users.email')
                ->first();
            if ($staff === null) {
                return false;
            }

            DB::table('activity_logs')->where('actor_id', $staffId)->update(['actor_id' => null]);
            DB::table('activity_logs')->insert([
                'actor_id' => $actor->id,
                'pharmacy_id' => $pharmacyId,
                'action' => 'staff.account_deleted',
                'metadata' => json_encode([
                    'staff_id' => $staffId,
                    'staff_name' => $staff->name,
                ], JSON_THROW_ON_ERROR),
                'created_at' => now(),
            ]);
            DB::table('api_tokens')->where('user_id', $staffId)->delete();
            DB::table('sessions')->where('user_id', $staffId)->delete();
            DB::table('password_reset_codes')->where('user_id', $staffId)->delete();
            if ($staff->email !== null) {
                DB::table('password_reset_tokens')->where('email', $staff->email)->delete();
            }
            DB::table('staff_qr_badges')->where('user_id', $staffId)->delete();
            DB::table('pharmacy_staff')
                ->where('user_id', $staffId)
                ->where('pharmacy_id', $pharmacyId)
                ->delete();
            User::query()->whereKey($staffId)->delete();

            return true;
        });
        if (! $deleted) {
            return response()->json(['message' => 'Staff member not found.'], 404);
        }

        return response()->json(['message' => 'Staff account permanently deleted.']);
    }

    public function staffAttendance(Request $request, int $pharmacyId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        if ($this->managedPharmacy($actor, $pharmacyId) === null) {
            return response()->json(['message' => 'Pharmacy not found.'], 404);
        }

        $validator = Validator::make($request->query(), [
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d'],
            'timezone' => ['required', 'timezone'],
        ]);
        if ($validator->fails()) {
            return response()->json(['message' => 'The given data was invalid.', 'errors' => $validator->errors()], 422);
        }

        $filters = $validator->validated();
        $hasFrom = isset($filters['from']);
        $hasTo = isset($filters['to']);
        if ($hasFrom !== $hasTo) {
            return response()->json([
                'message' => 'Choose both the start and end dates for a custom period.',
                'errors' => ['period' => ['Both from and to dates are required.']],
            ], 422);
        }

        $timezone = $filters['timezone'];
        $localNow = CarbonImmutable::now($timezone);
        $today = $localNow->toDateString();
        $from = $filters['from'] ?? $localNow->startOfMonth()->toDateString();
        $to = $filters['to'] ?? $today;
        if ($from > $to || $to > $today) {
            return response()->json([
                'message' => 'Choose a valid date range that ends today or earlier.',
                'errors' => ['period' => ['The date range is invalid.']],
            ], 422);
        }

        $periodStartLocal = CarbonImmutable::createFromFormat('!Y-m-d', $from, $timezone);
        $periodLastDayLocal = CarbonImmutable::createFromFormat('!Y-m-d', $to, $timezone);
        if ($periodStartLocal->diffInDays($periodLastDayLocal) >= 366) {
            return response()->json([
                'message' => 'The selected period cannot exceed 366 days.',
                'errors' => ['period' => ['Choose a period of 366 days or less.']],
            ], 422);
        }

        $now = $localNow->utc();
        $todayStart = $localNow->startOfDay()->utc();
        $monthStart = $localNow->startOfMonth()->startOfDay()->utc();
        $periodStart = $periodStartLocal->utc();
        $periodEnd = $periodLastDayLocal->addDay()->startOfDay()->utc()->min($now);
        $earliestStart = $periodStart->lessThan($monthStart) ? $periodStart : $monthStart;

        $this->staffAttendance->closeStaleForPharmacy($pharmacyId, $now);
        $staffMembers = DB::table('pharmacy_staff')
            ->join('users', 'users.id', '=', 'pharmacy_staff.user_id')
            ->where('pharmacy_staff.pharmacy_id', $pharmacyId)
            ->where('users.role', 'staff')
            ->orderBy('users.name')
            ->get(['users.id', 'users.name']);
        $sessions = DB::table('staff_attendance_sessions')
            ->leftJoin('api_tokens', 'api_tokens.id', '=', 'staff_attendance_sessions.api_token_id')
            ->where('pharmacy_id', $pharmacyId)
            ->where('started_at', '<', $now)
            ->where(function ($query) use ($earliestStart): void {
                $query->whereNull('ended_at')->orWhere('ended_at', '>', $earliestStart);
            })
            ->get([
                'staff_attendance_sessions.user_id',
                'staff_attendance_sessions.started_at',
                'staff_attendance_sessions.last_seen_at',
                'staff_attendance_sessions.ended_at',
                'api_tokens.id as active_api_token_id',
                'api_tokens.expires_at as api_token_expires_at',
            ]);

        return response()->json([
            'data' => [
                'timezone' => $timezone,
                'today' => [
                    'date' => $today,
                    'staff' => $this->staffAttendance->summarize($staffMembers, $sessions, $todayStart, $now, $now, $timezone),
                ],
                'month' => [
                    'from' => $localNow->startOfMonth()->toDateString(),
                    'to' => $today,
                    'staff' => $this->staffAttendance->summarize($staffMembers, $sessions, $monthStart, $now, $now, $timezone),
                ],
                'period' => [
                    'from' => $from,
                    'to' => $to,
                    'staff' => $this->staffAttendance->summarize($staffMembers, $sessions, $periodStart, $periodEnd, $now, $timezone),
                ],
            ],
        ])->header('Cache-Control', 'no-store, private');
    }

    public function staffAttendanceHeartbeat(Request $request): JsonResponse
    {
        $user = $request->attributes->get('apiUser');
        if ($user->role !== 'staff') {
            return response()->json(['message' => 'Only pharmacy staff can update attendance.'], 403);
        }

        return response()->json(['data' => ['last_seen_at' => CarbonImmutable::now('UTC')->toIso8601String()]]);
    }

    public function ownStaffAttendance(Request $request): JsonResponse
    {
        $user = $request->attributes->get('apiUser');
        if ($user->role !== 'staff') {
            return response()->json(['message' => 'Only pharmacy staff can view this attendance summary.'], 403);
        }

        $validator = Validator::make($request->query(), [
            'timezone' => ['required', 'timezone'],
        ]);
        if ($validator->fails()) {
            return response()->json([
                'message' => 'The given data was invalid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $pharmacyId = DB::table('pharmacy_staff')
            ->where('user_id', $user->id)
            ->value('pharmacy_id');
        if ($pharmacyId === null) {
            return response()->json(['message' => 'Staff pharmacy not found.'], 404);
        }

        $timezone = $validator->validated()['timezone'];
        $localNow = CarbonImmutable::now($timezone);
        $now = $localNow->utc();
        $todayStart = $localNow->startOfDay()->utc();
        $monthStart = $localNow->startOfMonth()->startOfDay()->utc();

        $this->staffAttendance->closeStaleForPharmacy((int) $pharmacyId, $now);
        $staffMember = (object) ['id' => $user->id, 'name' => $user->name];
        $sessions = DB::table('staff_attendance_sessions')
            ->leftJoin('api_tokens', 'api_tokens.id', '=', 'staff_attendance_sessions.api_token_id')
            ->where('staff_attendance_sessions.pharmacy_id', $pharmacyId)
            ->where('staff_attendance_sessions.user_id', $user->id)
            ->where('staff_attendance_sessions.started_at', '<=', $now)
            ->where(function ($query) use ($monthStart): void {
                $query->whereNull('staff_attendance_sessions.ended_at')
                    ->orWhere('staff_attendance_sessions.ended_at', '>', $monthStart);
            })
            ->get([
                'staff_attendance_sessions.user_id',
                'staff_attendance_sessions.started_at',
                'staff_attendance_sessions.last_seen_at',
                'staff_attendance_sessions.ended_at',
                'api_tokens.id as active_api_token_id',
                'api_tokens.expires_at as api_token_expires_at',
            ]);

        $today = $this->staffAttendance->summarize(
            collect([$staffMember]),
            $sessions,
            $todayStart,
            $now,
            $now,
            $timezone,
        )[0];
        $month = $this->staffAttendance->summarize(
            collect([$staffMember]),
            $sessions,
            $monthStart,
            $now,
            $now,
            $timezone,
        )[0];

        return response()->json([
            'data' => [
                'timezone' => $timezone,
                'today' => $today,
                'month' => $month,
            ],
        ])->header('Cache-Control', 'no-store, private');
    }

    private function isGeneratedStaffAlias(?User $user): bool
    {
        if ($user === null) {
            return false;
        }

        $email = strtolower((string) $user->email);

        return str_ends_with($email, '@staff.pharmora.invalid')
            || ($user->role === 'staff'
                && preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)?-[0-9]{3}@gmail\.com$/', $email) === 1);
    }

    public function sendPasswordResetCode(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'email' => ['required', 'email', 'max:190'],
            'locale' => ['sometimes', 'nullable', 'string', 'max:10'],
        ]);
        if ($validator->fails()) {
            return response()->json([
                'message' => 'Enter a valid email address.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();
        $email = strtolower(trim($data['email']));
        $mailLocale = $data['locale'] ?? app()->getLocale();
        $emailHash = hash('sha256', $email);
        $now = now();
        $reset = DB::transaction(function () use ($email, $emailHash, $now): ?array {
            $recentRequest = DB::table('password_reset_codes')
                ->where('email_hash', $emailHash)
                ->where('created_at', '>=', $now->copy()->subMinute())
                ->lockForUpdate()
                ->exists();
            if ($recentRequest) {
                return null;
            }

            DB::table('password_reset_codes')
                ->where('email_hash', $emailHash)
                ->whereNull('used_at')
                ->update(['used_at' => $now]);

            $user = User::query()->where('email', $email)->where('is_active', true)->first();
            if ($this->isGeneratedStaffAlias($user)) {
                $user = null;
            }
            $code = $user ? (string) random_int(100000, 999999) : null;
            $id = DB::table('password_reset_codes')->insertGetId([
                'user_id' => $user?->id,
                'email_hash' => $emailHash,
                'code_hash' => $code === null ? null : Hash::make($code),
                'attempts' => 0,
                'expires_at' => $user ? $now->copy()->addMinutes(10) : $now,
                'created_at' => $now,
            ]);

            return $user ? ['id' => $id, 'code' => $code] : null;
        });

        if ($reset !== null) {
            try {
                Mail::to($email)->send(new PasswordResetCodeMail($reset['code'], $mailLocale));
            } catch (TransportExceptionInterface $exception) {
                DB::table('password_reset_codes')->where('id', $reset['id'])->delete();
                Log::error('Password reset email delivery failed.', ['exception' => $exception::class]);

                return response()->json([
                    'message' => 'Password reset email is temporarily unavailable. Please try again later.',
                ], 503);
            }
        }

        return response()->json([
            'message' => 'If an account exists for this email, a verification code has been sent.',
        ], 202);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'email' => ['required', 'email', 'max:190'],
            'code' => ['required', 'regex:/^[0-9]{6}$/'],
            'password' => ['required', 'string', 'min:8', 'max:128'],
        ]);
        if ($validator->fails()) {
            return response()->json([
                'message' => 'The reset details are invalid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();
        $emailHash = hash('sha256', strtolower(trim($data['email'])));
        $now = now();
        $result = DB::transaction(function () use ($data, $emailHash, $now): string {
            $reset = DB::table('password_reset_codes')
                ->where('email_hash', $emailHash)
                ->whereNotNull('code_hash')
                ->whereNull('used_at')
                ->where('expires_at', '>', $now)
                ->orderByDesc('id')
                ->lockForUpdate()
                ->first();

            if ($reset === null || $reset->attempts >= 5) {
                return 'invalid';
            }
            if (! Hash::check($data['code'], $reset->code_hash)) {
                DB::table('password_reset_codes')->where('id', $reset->id)->increment('attempts');

                return 'invalid';
            }

            $user = User::query()->lockForUpdate()->find($reset->user_id);
            if ($user === null || ! $user->is_active) {
                DB::table('password_reset_codes')->where('id', $reset->id)->update(['used_at' => $now]);

                return 'invalid';
            }

            $user->forceFill([
                'password' => Hash::make($data['password']),
                'email_verified_at' => $user->email_verified_at ?? $now,
            ])->save();
            DB::table('api_tokens')->where('user_id', $user->id)->delete();
            $this->staffAttendance->closeForUser($user->id, CarbonImmutable::now('UTC'));
            DB::table('password_reset_codes')->where('id', $reset->id)->update(['used_at' => $now]);

            return 'updated';
        });

        if ($result !== 'updated') {
            return response()->json(['message' => 'The code is invalid or has expired.'], 422);
        }

        return response()->json(['message' => 'Password updated. Please sign in with your new password.']);
    }

    public function logout(Request $request): JsonResponse
    {
        $apiTokenId = (int) $request->attributes->get('apiTokenId');
        $user = $request->attributes->get('apiUser');
        DB::transaction(function () use ($apiTokenId, $user): void {
            if ($user->role === 'staff') {
                // Signing out marks the staff member as out, including sessions left open on other devices.
                $this->staffAttendance->closeForUser($user->id, CarbonImmutable::now('UTC'));
                DB::table('api_tokens')->where('user_id', $user->id)->delete();

                return;
            }

            DB::table('api_tokens')->where('id', $apiTokenId)->delete();
        });

        return response()->json(['message' => 'Signed out.']);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->attributes->get('apiUser');

        return response()->json([
            'data' => [
                'user' => $this->userData($user),
                'pharmacies' => $user->role === 'staff'
                    ? $user->staffPharmacies()->get()
                    : $user->pharmacies()->get(),
            ],
        ]);
    }

    public function pharmacies(Request $request): JsonResponse
    {
        $user = $request->attributes->get('apiUser');
        $query = DB::table('pharmacies')
            ->join('users', 'users.id', '=', 'pharmacies.owner_id')
            ->select('pharmacies.*', 'users.name as owner_name', 'users.email as owner_email');
        $query->selectSub($this->pharmacyStaffCountSubquery(), 'staff_count');

        if ($user->role === 'staff') {
            $query->whereIn('pharmacies.id', DB::table('pharmacy_staff')
                ->select('pharmacy_id')
                ->where('user_id', $user->id));
        } elseif ($user->role !== 'owner') {
            $query->where('pharmacies.owner_id', $user->id);
        }

        $validator = Validator::make($request->query(), [
            'status' => ['nullable', Rule::in(['review', 'active', 'suspended', 'rejected'])],
            'search' => ['nullable', 'string', 'max:120'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1', 'max:100000'],
            'license_within_days' => ['nullable', 'integer', 'min:1', 'max:365'],
        ]);
        if ($validator->fails()) {
            return response()->json(['message' => 'The given data was invalid.', 'errors' => $validator->errors()], 422);
        }
        $filters = $validator->validated();

        if (isset($filters['status'])) {
            $query->where('pharmacies.status', $filters['status']);
        }
        if (! empty($filters['search'])) {
            $search = '%'.addcslashes($filters['search'], '%_\\').'%';
            $query->where(function ($builder) use ($search): void {
                $builder->where('pharmacies.name', 'like', $search)
                    ->orWhere('pharmacies.city', 'like', $search)
                    ->orWhere('users.name', 'like', $search)
                    ->orWhere('users.email', 'like', $search);
            });
        }

        if (isset($filters['license_within_days'])) {
            $licenseWithinDays = (int) $filters['license_within_days'];
            $query->whereBetween('pharmacies.license_expires_at', [
                today(),
                today()->addDays($licenseWithinDays),
            ]);
        }

        $limit = $filters['limit'] ?? 50;
        $page = $filters['page'] ?? 1;
        $total = (clone $query)->count('pharmacies.id');

        $pharmacies = $query
            ->orderByDesc('pharmacies.created_at')
            ->offset(($page - 1) * $limit)
            ->limit($limit)
            ->get()
            ->map(static function (object $pharmacy): object {
                $pharmacy->employees = (int) $pharmacy->staff_count;

                return $pharmacy;
            });

        return response()->json([
            'data' => $pharmacies,
            'meta' => [
                'page' => $page,
                'limit' => $limit,
                'total' => $total,
                'pages' => (int) ceil($total / $limit),
            ],
        ]);
    }

    public function pharmacy(Request $request, int $pharmacyId): JsonResponse
    {
        $user = $request->attributes->get('apiUser');
        $query = DB::table('pharmacies')
            ->join('users', 'users.id', '=', 'pharmacies.owner_id')
            ->select('pharmacies.*', 'users.name as owner_name', 'users.email as owner_email');
        $query->selectSub($this->pharmacyStaffCountSubquery(), 'staff_count');

        if ($user->role === 'staff') {
            $query->whereIn('pharmacies.id', DB::table('pharmacy_staff')
                ->select('pharmacy_id')
                ->where('user_id', $user->id));
        } elseif ($user->role !== 'owner') {
            $query->where('pharmacies.owner_id', $user->id);
        }

        $pharmacy = $query->where('pharmacies.id', $pharmacyId)->first();
        if ($pharmacy === null) {
            return response()->json(['message' => 'Pharmacy not found.'], 404);
        }

        $pharmacy->employees = (int) $pharmacy->staff_count;

        return response()->json(['data' => $pharmacy]);
    }

    public function pharmacyDashboard(Request $request, int $pharmacyId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        if ($this->managedPharmacy($actor, $pharmacyId) === null) {
            return response()->json(['message' => 'Pharmacy not found.'], 404);
        }

        $inventory = DB::table('pharmacy_medicines')->where('pharmacy_id', $pharmacyId);

        return response()->json([
            'data' => [
                'medicine_count' => (clone $inventory)->count(),
                'units_in_stock' => (int) (clone $inventory)->sum('quantity'),
                'low_stock_count' => (clone $inventory)
                    ->whereColumn('quantity', '<=', 'minimum_stock')
                    ->count(),
                'expiring_soon_count' => (clone $inventory)
                    ->whereNotNull('expiration_date')
                    ->whereDate('expiration_date', '>=', today())
                    ->whereDate('expiration_date', '<=', today()->addDays(90))
                    ->count(),
                'staff_count' => DB::table('pharmacy_staff')
                    ->where('pharmacy_id', $pharmacyId)
                    ->count(),
            ],
        ]);
    }

    public function createMedicine(Request $request, int $pharmacyId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        $pharmacy = $this->permittedPharmacy($actor, $pharmacyId, 'medicines.add');
        if ($pharmacy === null) {
            return response()->json(['message' => 'Pharmacy not found.'], 404);
        }
        if ($pharmacy->status !== 'active') {
            return response()->json(['message' => 'Inventory is available after the pharmacy is approved.'], 409);
        }

        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'max:160'],
            'generic_name' => ['nullable', 'string', 'max:160'],
            'barcode' => [
                'required',
                'string',
                'max:64',
                Rule::unique('pharmacy_medicines', 'barcode')
                    ->where(fn ($query) => $query->where('pharmacy_id', $pharmacyId)),
            ],
            'batch_number' => ['nullable', 'string', 'max:80'],
            'quantity' => ['required', 'integer', 'min:1', 'max:10000000'],
            'minimum_stock' => ['required', 'integer', 'min:1', 'lt:quantity', 'max:10000000'],
            'unit' => ['required', Rule::in(['piece', 'box', 'bottle', 'pack', 'strip'])],
            'expiration_date' => ['required', 'date'],
            'purchase_price' => ['required', 'numeric', 'min:0.01', 'max:99999999.99'],
            'selling_price' => ['required', 'numeric', 'min:0.01', 'gt:purchase_price', 'max:99999999.99'],
            'supplier' => ['nullable', 'string', 'max:160'],
            'requires_prescription' => ['sometimes', 'boolean'],
        ]);
        if ($validator->fails()) {
            return response()->json(['message' => 'The given data was invalid.', 'errors' => $validator->errors()], 422);
        }

        $data = $validator->validated();
        $medicine = DB::transaction(function () use ($data, $pharmacy, $actor): object {
            $now = now();
            $medicineId = DB::table('pharmacy_medicines')->insertGetId([
                'pharmacy_id' => $pharmacy->id,
                'created_by' => $actor->id,
                'name' => trim($data['name']),
                'generic_name' => isset($data['generic_name']) ? trim($data['generic_name']) : null,
                'barcode' => isset($data['barcode']) ? trim($data['barcode']) : null,
                'batch_number' => isset($data['batch_number']) ? trim($data['batch_number']) : null,
                'quantity' => $data['quantity'],
                'minimum_stock' => $data['minimum_stock'],
                'unit' => $data['unit'],
                'expiration_date' => $data['expiration_date'] ?? null,
                'purchase_price' => $data['purchase_price'] ?? 0,
                'selling_price' => $data['selling_price'] ?? 0,
                'supplier' => isset($data['supplier']) ? trim($data['supplier']) : null,
                'requires_prescription' => (bool) ($data['requires_prescription'] ?? false),
                'created_at' => $now,
                'updated_at' => $now,
            ]);
            DB::table('activity_logs')->insert([
                'actor_id' => $actor->id,
                'pharmacy_id' => $pharmacy->id,
                'action' => 'medicine.created',
                'metadata' => json_encode(['medicine_id' => $medicineId], JSON_THROW_ON_ERROR),
                'created_at' => $now,
            ]);

            $medicine = DB::table('pharmacy_medicines')->where('id', $medicineId)->first();
            unset($medicine->low_stock_notified_at, $medicine->low_stock_notification_id);

            return $medicine;
        });

        return response()->json(['data' => $medicine], 201);
    }

    public function reviewPharmacy(Request $request, int $pharmacyId): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'action' => ['required', Rule::in(['accept', 'reject', 'suspend'])],
        ]);
        if ($validator->fails()) {
            return response()->json(['message' => 'The given data was invalid.', 'errors' => $validator->errors()], 422);
        }

        $pharmacy = Pharmacy::findOrFail($pharmacyId);
        $action = $validator->validated()['action'];
        $allowed = $pharmacy->status === 'review'
            ? in_array($action, ['accept', 'reject'], true)
            : ($pharmacy->status === 'active' && $action === 'suspend');

        if (! $allowed) {
            return response()->json(['message' => 'This action is not valid for the pharmacy status.'], 409);
        }

        $pharmacy->status = match ($action) {
            'accept' => 'active',
            'reject' => 'rejected',
            'suspend' => 'suspended',
        };
        DB::transaction(function () use ($pharmacy, $action, $request): void {
            $pharmacy->save();
            DB::table('activity_logs')->insert([
                'actor_id' => $request->attributes->get('apiUser')->id,
                'pharmacy_id' => $pharmacy->id,
                'action' => 'pharmacy.'.($action === 'suspend' ? 'suspended' : ($action === 'accept' ? 'approved' : 'rejected')),
                'metadata' => json_encode(['status' => $pharmacy->status], JSON_THROW_ON_ERROR),
                'created_at' => now(),
            ]);
        });

        return response()->json(['data' => $pharmacy->fresh()]);
    }

    public function summary(): JsonResponse
    {
        $total = DB::table('pharmacies')->count();
        $month = now()->startOfMonth();
        $monthlyRegistrations = [];
        for ($offset = 11; $offset >= 0; $offset--) {
            $start = $month->copy()->subMonths($offset);
            $monthlyRegistrations[] = [
                'month' => $start->format('Y-m'),
                'count' => DB::table('pharmacies')
                    ->where('created_at', '>=', $start)
                    ->where('created_at', '<', $start->copy()->addMonth())
                    ->count(),
            ];
        }

        return response()->json([
            'data' => [
                'total' => $total,
                'active' => DB::table('pharmacies')->where('status', 'active')->count(),
                'pending' => DB::table('pharmacies')->where('status', 'review')->count(),
                'suspended' => DB::table('pharmacies')->where('status', 'suspended')->count(),
                'rejected' => DB::table('pharmacies')->where('status', 'rejected')->count(),
                'licenses_expiring_30_days' => DB::table('pharmacies')
                    ->whereBetween('license_expires_at', [today(), today()->addDays(30)])
                    ->count(),
                'licenses_expiring_60_days' => DB::table('pharmacies')
                    ->whereBetween('license_expires_at', [today(), today()->addDays(60)])
                    ->count(),
                'monthly_registrations' => $monthlyRegistrations,
            ],
        ]);
    }

    public function activities(Request $request): JsonResponse
    {
        $validator = Validator::make($request->query(), [
            'pharmacy_id' => ['nullable', 'integer', 'min:1'],
        ]);
        if ($validator->fails()) {
            return response()->json(['message' => 'The given data was invalid.', 'errors' => $validator->errors()], 422);
        }

        $query = DB::table('activity_logs')
            ->leftJoin('users', 'users.id', '=', 'activity_logs.actor_id')
            ->leftJoin('pharmacies', 'pharmacies.id', '=', 'activity_logs.pharmacy_id')
            ->select('activity_logs.*', 'users.name as actor_name', 'pharmacies.name as pharmacy_name')
            ->orderByDesc('activity_logs.created_at');
        if ($request->filled('pharmacy_id')) {
            $query->where('activity_logs.pharmacy_id', $validator->validated()['pharmacy_id']);
        }
        $activities = $query->limit(100)->get();

        return response()->json(['data' => $activities]);
    }

    public function contactMessages(Request $request): JsonResponse
    {
        $messages = DB::table('contact_messages')
            ->select(['id', 'name', 'email', 'subject', 'message', 'created_at'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(20, ['*'], 'page', max(1, (int) $request->query('page', 1)));

        return response()->json([
            'data' => $messages->items(),
            'meta' => [
                'page' => $messages->currentPage(),
                'limit' => $messages->perPage(),
                'total' => $messages->total(),
                'pages' => $messages->lastPage(),
            ],
        ]);
    }

    public function accounts(Request $request): JsonResponse
    {
        $validator = Validator::make($request->query(), [
            'search' => ['nullable', 'string', 'max:120'],
            'role' => ['nullable', Rule::in(['owner', 'pharmacist'])],
            'limit' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1', 'max:100000'],
        ]);
        if ($validator->fails()) {
            return response()->json(['message' => 'The given data was invalid.', 'errors' => $validator->errors()], 422);
        }

        $filters = $validator->validated();
        $query = DB::table('users')->select([
            'users.id',
            'users.name',
            'users.email',
            'users.phone',
            'users.role',
            'users.is_active',
            'users.created_at',
        ]);
        $query->whereIn('users.role', ['owner', 'pharmacist']);
        if (! empty($filters['search'])) {
            $search = '%'.addcslashes($filters['search'], '%_\\').'%';
            $query->where(function ($builder) use ($search): void {
                $builder->where('users.name', 'like', $search)
                    ->orWhere('users.email', 'like', $search)
                    ->orWhere('users.phone', 'like', $search)
                    ->orWhere('users.role', 'like', $search);
            });
        }
        if (isset($filters['role'])) {
            $query->where('users.role', $filters['role']);
        }

        $limit = $filters['limit'] ?? 20;
        $page = $filters['page'] ?? 1;
        $total = (clone $query)->count('users.id');
        $accounts = $query
            ->orderByDesc('users.created_at')
            ->orderByDesc('users.id')
            ->offset(($page - 1) * $limit)
            ->limit($limit)
            ->get();
        $activeOwnerIds = User::query()
            ->where('role', 'owner')
            ->where('is_active', true)
            ->orderBy('id')
            ->pluck('id');
        $lastOwnerId = $activeOwnerIds->count() === 1 ? (int) $activeOwnerIds->first() : null;

        return response()->json([
            'data' => $accounts->map(static function (object $account) use ($lastOwnerId): object {
                $account->is_active = (bool) $account->is_active;
                $account->is_last_owner = $lastOwnerId === (int) $account->id;

                return $account;
            }),
            'meta' => [
                'page' => $page,
                'limit' => $limit,
                'total' => $total,
                'pages' => (int) ceil($total / $limit),
            ],
        ]);
    }

    public function updateAccountStatus(Request $request, int $accountId): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'is_active' => ['required', 'boolean'],
        ]);
        if ($validator->fails()) {
            return response()->json(['message' => 'The given data was invalid.', 'errors' => $validator->errors()], 422);
        }

        $isActive = (bool) $validator->validated()['is_active'];
        $targetRole = User::query()->whereKey($accountId)->value('role');
        if ($targetRole === null) {
            return response()->json(['message' => 'Account not found.'], 404);
        }

        $result = DB::transaction(function () use ($accountId, $isActive, $request, $targetRole): array|string {
            if ($targetRole === 'owner' && ! $isActive) {
                $owners = DB::table('users')
                    ->where('role', 'owner')
                    ->orderBy('id')
                    ->lockForUpdate()
                    ->get(['id', 'is_active']);
                $target = $owners->firstWhere('id', $accountId);
                if ($target === null) {
                    return 'not_found';
                }
                if ((bool) $target->is_active && $owners->where('is_active', true)->count() <= 1) {
                    return 'last_owner';
                }
            }

            $account = User::query()->lockForUpdate()->find($accountId);
            if ($account === null) {
                return 'not_found';
            }
            if ($account->is_active === $isActive) {
                return [
                    'id' => $account->id,
                    'name' => $account->name,
                    'email' => $account->email,
                    'role' => $account->role,
                    'is_active' => $account->is_active,
                ];
            }

            $account->forceFill(['is_active' => $isActive])->save();
            if (! $isActive) {
                DB::table('api_tokens')->where('user_id', $account->id)->delete();
                $this->staffAttendance->closeForUser($account->id, CarbonImmutable::now('UTC'));
                DB::table('staff_qr_badges')
                    ->where('user_id', $account->id)
                    ->whereNull('revoked_at')
                    ->update(['revoked_at' => now(), 'updated_at' => now()]);
            }

            DB::table('activity_logs')->insert([
                'actor_id' => $request->attributes->get('apiUser')->id,
                'pharmacy_id' => null,
                'action' => $isActive ? 'account.reactivated' : 'account.deactivated',
                'metadata' => json_encode([
                    'account_id' => $account->id,
                    'role' => $account->role,
                ], JSON_THROW_ON_ERROR),
                'created_at' => now(),
            ]);

            return [
                'id' => $account->id,
                'name' => $account->name,
                'email' => $account->email,
                'role' => $account->role,
                'is_active' => $account->is_active,
            ];
        });

        if ($result === 'not_found') {
            return response()->json(['message' => 'Account not found.'], 404);
        }
        if ($result === 'last_owner') {
            return response()->json(['message' => 'The last active platform owner cannot be deactivated.'], 409);
        }

        return response()->json(['data' => $result]);
    }

    public function sendAccountNotification(Request $request, int $accountId): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'title' => ['required', 'string', 'max:160', 'not_regex:/[\r\n]/'],
            'body' => ['required', 'string', 'max:5000'],
        ]);
        if ($validator->fails()) {
            return response()->json(['message' => 'The given data was invalid.', 'errors' => $validator->errors()], 422);
        }

        $recipient = User::query()->find($accountId);
        if ($recipient === null) {
            return response()->json(['message' => 'Account not found.'], 404);
        }
        $data = $validator->validated();
        $title = trim($data['title']);
        $body = trim($data['body']);
        if ($title === '' || $body === '') {
            return response()->json(['message' => 'Enter a notification title and message.'], 422);
        }

        $actor = $request->attributes->get('apiUser');

        return $this->persistAccountNotification($actor, $recipient, $title, $body, null);
    }

    public function sendStaffNotification(Request $request, int $pharmacyId, int $staffId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        if ($actor->role !== 'pharmacist') {
            return response()->json(['message' => 'Only pharmacists can send staff alerts.'], 403);
        }
        if ($this->managedPharmacy($actor, $pharmacyId) === null) {
            return response()->json(['message' => 'Pharmacy not found.'], 404);
        }

        $validator = Validator::make($request->all(), [
            'title' => ['required', 'string', 'max:160', 'not_regex:/[\r\n]/'],
            'body' => ['required', 'string', 'max:5000'],
        ]);
        if ($validator->fails()) {
            return response()->json(['message' => 'The given data was invalid.', 'errors' => $validator->errors()], 422);
        }

        $recipient = DB::table('pharmacy_staff')
            ->join('users', 'users.id', '=', 'pharmacy_staff.user_id')
            ->where('pharmacy_staff.pharmacy_id', $pharmacyId)
            ->where('pharmacy_staff.user_id', $staffId)
            ->where('users.role', 'staff')
            ->first(['users.id']);
        if ($recipient === null) {
            return response()->json(['message' => 'Staff member not found in this pharmacy.'], 404);
        }

        $staff = User::query()->findOrFail($recipient->id);
        $data = $validator->validated();
        $title = trim($data['title']);
        $body = trim($data['body']);
        if ($title === '' || $body === '') {
            return response()->json(['message' => 'Enter a notification title and message.'], 422);
        }

        return $this->persistAccountNotification($actor, $staff, $title, $body, $pharmacyId);
    }

    public function messageRecipients(Request $request, int $pharmacyId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        $pharmacy = $this->permittedPharmacy($actor, $pharmacyId, 'messages.send');
        if ($pharmacy === null) {
            return response()->json(['message' => 'You are not allowed to send messages.'], 403);
        }

        return response()->json(['data' => $this->pharmacyMembers($pharmacy, $actor)->get(['id', 'name', 'role'])]);
    }

    public function sendDirectMessage(Request $request, int $pharmacyId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        $pharmacy = $this->permittedPharmacy($actor, $pharmacyId, 'messages.send');
        if ($pharmacy === null) {
            return response()->json(['message' => 'You are not allowed to send messages.'], 403);
        }

        $data = $request->validate([
            'recipient_id' => ['required', 'integer'],
            'title' => ['required', 'string', 'max:160', 'not_regex:/[\r\n]/'],
            'body' => ['required', 'string', 'max:5000'],
        ]);
        $recipient = $this->pharmacyMembers($pharmacy, $actor)->find($data['recipient_id']);
        if ($recipient === null) {
            return response()->json(['message' => 'Recipient not found in this pharmacy.'], 404);
        }

        return $this->persistAccountNotification($actor, $recipient, $data['title'], $data['body'], $pharmacyId, true);
    }

    /** The pharmacist and staff of a pharmacy, except the sender. */
    private function pharmacyMembers(Pharmacy $pharmacy, User $except): \Illuminate\Database\Eloquent\Builder
    {
        return User::query()
            ->whereKeyNot($except->id)
            ->where('is_active', true)
            ->where(fn ($query) => $query
                ->where('id', $pharmacy->owner_id)
                ->orWhereIn('id', DB::table('pharmacy_staff')->select('user_id')->where('pharmacy_id', $pharmacy->id)));
    }

    private function persistAccountNotification(
        User $actor,
        User $recipient,
        string $title,
        string $body,
        ?int $pharmacyId,
        bool $alsoCreateMessage = false,
    ): JsonResponse {
        $notificationId = DB::transaction(function () use ($actor, $alsoCreateMessage, $body, $pharmacyId, $recipient, $title): int {
            $now = now();
            if ($alsoCreateMessage && $pharmacyId !== null) {
                DB::table('messages')->insert([
                    'pharmacy_id' => $pharmacyId,
                    'sender_id' => $actor->id,
                    'recipient_id' => $recipient->id,
                    'title' => $title,
                    'body' => $body,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            $id = DB::table('account_notifications')->insertGetId([
                'recipient_id' => $recipient->id,
                'sender_id' => $actor->id,
                'title' => $title,
                'body' => $body,
                'email_sent_at' => null,
                'read_at' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
            DB::table('activity_logs')->insert([
                'actor_id' => $actor->id,
                'pharmacy_id' => $pharmacyId,
                'action' => 'account.notification_sent',
                'metadata' => json_encode([
                    'account_id' => $recipient->id,
                    'notification_id' => $id,
                ], JSON_THROW_ON_ERROR),
                'created_at' => $now,
            ]);

            return $id;
        });

        return response()->json([
            'data' => ['notification_id' => $notificationId, 'email_sent' => false, 'in_app_sent' => true],
        ], 201);
    }

    public function accountNotifications(Request $request): JsonResponse
    {
        $user = $request->attributes->get('apiUser');
        $totalCount = DB::table('account_notifications')
            ->where('recipient_id', $user->id)
            ->where('status', '!=', 'deleted')
            ->count();
        $notifications = DB::table('account_notifications')
            ->where('recipient_id', $user->id)
            ->where('status', '!=', 'deleted')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(50)
            ->get(['id', 'title', 'body', 'email_sent_at', 'read_at', 'created_at']);

        return response()->json([
            'data' => $notifications,
            'meta' => ['total_count' => $totalCount],
        ]);
    }

    public function markAccountNotificationRead(Request $request, int $notificationId): JsonResponse
    {
        $user = $request->attributes->get('apiUser');
        $notification = DB::table('account_notifications')
            ->where('id', $notificationId)
            ->where('recipient_id', $user->id)
            ->where('status', '!=', 'deleted')
            ->first(['id', 'read_at']);
        if ($notification === null) {
            return response()->json(['message' => 'Notification not found.'], 404);
        }
        if ($notification->read_at === null) {
            DB::table('account_notifications')->where('id', $notificationId)->update([
                'read_at' => now(),
                'updated_at' => now(),
            ]);
        }

        return response()->json(['message' => 'Notification marked as read.']);
    }

    /** One statement, so it covers every notification and not only the 50 that are listed. */
    public function markAllAccountNotificationsRead(Request $request): JsonResponse
    {
        $updated = DB::table('account_notifications')
            ->where('recipient_id', $request->attributes->get('apiUser')->id)
            ->where('status', '!=', 'deleted')->whereNull('read_at')
            ->update(['read_at' => now(), 'updated_at' => now()]);

        return response()->json(['data' => ['updated' => $updated]]);
    }
    public function deleteAccountNotifications(Request $request): JsonResponse
    {
        $user = $request->attributes->get('apiUser');
        $deleted = DB::table('account_notifications')
            ->where('recipient_id', $user->id)
            ->where('status', '!=', 'deleted')
            ->update(['status' => 'deleted', 'updated_at' => now()]);

        return response()->json(['message' => 'Notifications deleted.', 'data' => ['deleted' => $deleted]]);
    }

    public function accountNotificationStats(Request $request): JsonResponse
    {
        $rows = DB::table('account_notifications')
            ->selectRaw('recipient_id, COUNT(*) AS sent_count, SUM(CASE WHEN read_at IS NOT NULL THEN 1 ELSE 0 END) AS read_count')
            ->groupBy('recipient_id')
            ->get();

        $stats = [];
        foreach ($rows as $row) {
            $stats[$row->recipient_id] = ['sent' => (int) $row->sent_count, 'read' => (int) $row->read_count];
        }

        return response()->json(['data' => (object) $stats]);
    }

    private function issueToken(User $user): string
    {
        $plainTextToken = bin2hex(random_bytes(32));
        $now = CarbonImmutable::now('UTC');
        DB::transaction(function () use ($user, $plainTextToken, $now): void {
            $apiTokenId = DB::table('api_tokens')->insertGetId([
                'user_id' => $user->id,
                'token_hash' => hash('sha256', $plainTextToken),
                'name' => 'web',
                'expires_at' => $now->addDays(30),
                'created_at' => $now,
                'updated_at' => $now,
            ]);
            $this->staffAttendance->start($user, $apiTokenId, $now);
        });

        return $plainTextToken;
    }

    private function pharmacyStaffCountSubquery(): Builder
    {
        return DB::table('pharmacy_staff')
            ->join('users', 'users.id', '=', 'pharmacy_staff.user_id')
            ->whereColumn('pharmacy_staff.pharmacy_id', 'pharmacies.id')
            ->where('users.role', 'staff')
            ->selectRaw('COUNT(*)');
    }

    private function newStaffBadge(int $staffId, int $pharmacyId, int $issuedBy): array
    {
        $token = bin2hex(random_bytes(32));
        $credential = 'Pharmora-STAFF:v1:'.$token;
        $expiresAt = now()->addDays(90);
        DB::table('staff_qr_badges')->updateOrInsert(
            ['user_id' => $staffId],
            [
                'pharmacy_id' => $pharmacyId,
                'token_hash' => hash('sha256', $token),
                'credential_encrypted' => Crypt::encryptString($credential),
                'issued_by' => $issuedBy,
                'expires_at' => $expiresAt,
                'revoked_at' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        );

        return [
            'credential' => $credential,
            'expires_at' => $expiresAt->toISOString(),
        ];
    }

    private function userData(User $user): array
    {
        return $user->only(['id', 'name', 'email', 'phone', 'role']);
    }
}
