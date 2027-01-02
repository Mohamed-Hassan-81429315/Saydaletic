<?php

namespace App\Services;

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class StaffAttendanceService
{
    private const IDLE_TIMEOUT_MINUTES = 15;

    public function __construct(private readonly StaffLateDeductionService $lateDeductions) {}

    public function start(User $user, int $apiTokenId, CarbonImmutable $now): void
    {
        if ($user->role !== 'staff') {
            return;
        }

        $pharmacyId = DB::table('pharmacy_staff')
            ->where('user_id', $user->id)
            ->value('pharmacy_id');
        if ($pharmacyId === null) {
            return;
        }

        DB::table('staff_attendance_sessions')->insert([
            'user_id' => $user->id,
            'pharmacy_id' => $pharmacyId,
            'api_token_id' => $apiTokenId,
            'started_at' => $now,
            'last_seen_at' => $now,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $this->lateDeductions->recordForStart((int) $pharmacyId, (int) $user->id, $now);
    }

    public function touchOrStart(User $user, object $apiToken, CarbonImmutable $now): bool
    {
        if ($user->role !== 'staff') {
            return true;
        }

        return DB::transaction(function () use ($user, $apiToken, $now): bool {
            $lockedToken = DB::table('api_tokens')
                ->where('id', $apiToken->id)
                ->lockForUpdate()
                ->first();
            if ($lockedToken === null) {
                return false;
            }

            $session = DB::table('staff_attendance_sessions')
                ->where('api_token_id', $apiToken->id)
                ->lockForUpdate()
                ->first();
            if ($session !== null) {
                if ($session->ended_at !== null) {
                    return false;
                }

                $lastSeenAt = CarbonImmutable::parse($session->last_seen_at, 'UTC');
                if ($lastSeenAt->addMinutes(self::IDLE_TIMEOUT_MINUTES)->lessThanOrEqualTo($now)) {
                    $this->closeSession($session->id, $lastSeenAt->addMinutes(self::IDLE_TIMEOUT_MINUTES), $now);

                    return false;
                }

                DB::table('staff_attendance_sessions')
                    ->where('id', $session->id)
                    ->update(['last_seen_at' => $now, 'updated_at' => $now]);

                return true;
            }

            $pharmacyId = DB::table('pharmacy_staff')
                ->where('user_id', $user->id)
                ->value('pharmacy_id');
            if ($pharmacyId === null) {
                return false;
            }

            $startedAt = isset($apiToken->created_at)
                ? CarbonImmutable::parse($apiToken->created_at, 'UTC')
                : $now;
            if ($startedAt->greaterThan($now)) {
                $startedAt = $now;
            }
            $lastSeenAt = isset($apiToken->last_used_at) && $apiToken->last_used_at !== null
                ? CarbonImmutable::parse($apiToken->last_used_at, 'UTC')
                : $startedAt;
            $endedAt = $lastSeenAt->addMinutes(self::IDLE_TIMEOUT_MINUTES);
            if ($endedAt->lessThanOrEqualTo($now)) {
                if ($endedAt->lessThan($startedAt)) {
                    $endedAt = $startedAt;
                }
                DB::table('staff_attendance_sessions')->insert([
                    'user_id' => $user->id,
                    'pharmacy_id' => $pharmacyId,
                    'api_token_id' => $apiToken->id,
                    'started_at' => $startedAt,
                    'last_seen_at' => $lastSeenAt,
                    'ended_at' => $endedAt,
                    'created_at' => $startedAt,
                    'updated_at' => $now,
                ]);

                return false;
            }

            DB::table('staff_attendance_sessions')->insert([
                'user_id' => $user->id,
                'pharmacy_id' => $pharmacyId,
                'api_token_id' => $apiToken->id,
                'started_at' => $startedAt,
                'last_seen_at' => $now,
                'created_at' => $startedAt,
                'updated_at' => $now,
            ]);

            return true;
        });
    }

    public function closeForToken(int $apiTokenId, CarbonImmutable $endedAt): void
    {
        DB::table('staff_attendance_sessions')
            ->where('api_token_id', $apiTokenId)
            ->whereNull('ended_at')
            ->update(['ended_at' => $endedAt, 'updated_at' => $endedAt]);
    }

    public function closeForUser(int $userId, CarbonImmutable $endedAt): void
    {
        DB::table('staff_attendance_sessions')
            ->where('user_id', $userId)
            ->whereNull('ended_at')
            ->update(['ended_at' => $endedAt, 'updated_at' => $endedAt]);
    }

    public function closeStaleForPharmacy(int $pharmacyId, CarbonImmutable $now): void
    {
        $cutoff = $now->subMinutes(self::IDLE_TIMEOUT_MINUTES);
        $staleSessions = DB::table('staff_attendance_sessions as attendance')
            ->leftJoin('api_tokens', 'api_tokens.id', '=', 'attendance.api_token_id')
            ->where('attendance.pharmacy_id', $pharmacyId)
            ->whereNull('attendance.ended_at')
            ->where(function ($query) use ($cutoff, $now): void {
                $query->where('attendance.last_seen_at', '<=', $cutoff)
                    ->orWhereNull('api_tokens.id')
                    ->orWhere('api_tokens.expires_at', '<=', $now);
            })
            ->get([
                'attendance.id',
                'attendance.api_token_id',
                'attendance.started_at',
                'attendance.last_seen_at',
                'api_tokens.expires_at',
            ]);

        foreach ($staleSessions as $session) {
            $lastSeenAt = CarbonImmutable::parse($session->last_seen_at, 'UTC');
            $endedAt = $lastSeenAt->addMinutes(self::IDLE_TIMEOUT_MINUTES);
            if ($session->expires_at !== null) {
                $expiresAt = CarbonImmutable::parse($session->expires_at, 'UTC');
                if ($expiresAt->lessThan($endedAt)) {
                    $endedAt = $expiresAt;
                }
            }
            if ($endedAt->greaterThan($now)) {
                $endedAt = $now;
            }

            $startedAt = CarbonImmutable::parse($session->started_at, 'UTC');
            if ($endedAt->lessThan($startedAt)) {
                $endedAt = $startedAt;
            }

            $closed = DB::table('staff_attendance_sessions')
                ->where('id', $session->id)
                ->whereNull('ended_at')
                ->where(function ($query) use ($cutoff, $now): void {
                    $query->where('last_seen_at', '<=', $cutoff)
                        ->orWhereNotExists(function ($tokenQuery) use ($now): void {
                            $tokenQuery->selectRaw('1')
                                ->from('api_tokens')
                                ->whereColumn('api_tokens.id', 'staff_attendance_sessions.api_token_id')
                                ->where('api_tokens.expires_at', '>', $now);
                        });
                })
                ->update(['ended_at' => $endedAt, 'updated_at' => $now]);
            if ($closed > 0) {
                DB::table('api_tokens')->where('id', $session->api_token_id)->delete();
            }
        }
    }

    public function summarize(
        Collection $staffMembers,
        Collection $sessions,
        CarbonImmutable $rangeStart,
        CarbonImmutable $rangeEnd,
        CarbonImmutable $now,
        string $timezone
    ): array {
        $sessionsByUser = $sessions->groupBy('user_id');

        return $staffMembers->map(function (object $staff) use (
            $sessionsByUser,
            $rangeStart,
            $rangeEnd,
            $now,
            $timezone
        ): array {
            $intervals = [];
            $firstLoginAt = null;
            $lastLogoutAt = null;
            $loginCount = 0;
            $isClockedIn = false;

            foreach ($sessionsByUser->get($staff->id, collect()) as $session) {
                $startedAt = CarbonImmutable::parse($session->started_at, 'UTC');
                $lastSeenAt = CarbonImmutable::parse($session->last_seen_at, 'UTC');
                $endedAt = $session->ended_at === null
                    ? $lastSeenAt->addMinutes(self::IDLE_TIMEOUT_MINUTES)->min($now)
                    : CarbonImmutable::parse($session->ended_at, 'UTC');
                $intervalStart = $startedAt->greaterThan($rangeStart) ? $startedAt : $rangeStart;
                $intervalEnd = $endedAt->lessThan($rangeEnd) ? $endedAt : $rangeEnd;

                if ($intervalEnd->greaterThan($intervalStart)) {
                    $intervals[] = [$intervalStart, $intervalEnd];
                }

                if ($startedAt->greaterThanOrEqualTo($rangeStart) && $startedAt->lessThan($rangeEnd)) {
                    $loginCount++;
                    if ($firstLoginAt === null || $startedAt->lessThan($firstLoginAt)) {
                        $firstLoginAt = $startedAt;
                    }
                }

                if ($session->ended_at !== null
                    && $endedAt->greaterThanOrEqualTo($rangeStart)
                    && $endedAt->lessThanOrEqualTo($rangeEnd)
                    && ($lastLogoutAt === null || $endedAt->greaterThan($lastLogoutAt))) {
                    $lastLogoutAt = $endedAt;
                }

                $hasActiveToken = $session->active_api_token_id !== null
                    && CarbonImmutable::parse($session->api_token_expires_at, 'UTC')->greaterThan($now);
                if ($session->ended_at === null
                    && $hasActiveToken
                    && $rangeEnd->greaterThanOrEqualTo($now)
                    && $lastSeenAt->addMinutes(self::IDLE_TIMEOUT_MINUTES)->greaterThan($now)) {
                    $isClockedIn = true;
                }
            }

            usort($intervals, static fn (array $first, array $second): int => $first[0]->getTimestamp() <=> $second[0]->getTimestamp());
            $mergedIntervals = [];
            foreach ($intervals as [$start, $end]) {
                $lastIndex = count($mergedIntervals) - 1;
                if ($lastIndex >= 0 && $start->lessThanOrEqualTo($mergedIntervals[$lastIndex][1])) {
                    if ($end->greaterThan($mergedIntervals[$lastIndex][1])) {
                        $mergedIntervals[$lastIndex][1] = $end;
                    }
                } else {
                    $mergedIntervals[] = [$start, $end];
                }
            }

            $totalSeconds = 0;
            $workedDays = [];
            foreach ($mergedIntervals as [$start, $end]) {
                $totalSeconds += $end->getTimestamp() - $start->getTimestamp();
                $day = $start->setTimezone($timezone)->startOfDay();
                $lastDay = $end->setTimezone($timezone)->subSecond()->startOfDay();
                while ($day->lessThanOrEqualTo($lastDay)) {
                    $workedDays[$day->toDateString()] = true;
                    $day = $day->addDay();
                }
            }

            $totalHours = round($totalSeconds / 3600, 2);
            $workDays = count($workedDays);

            return [
                'user_id' => $staff->id,
                'name' => $staff->name,
                'first_login_at' => $firstLoginAt?->utc()->toIso8601String(),
                'last_logout_at' => $lastLogoutAt?->utc()->toIso8601String(),
                'login_count' => $loginCount,
                'work_days' => $workDays,
                'total_seconds' => $totalSeconds,
                'total_hours' => $totalHours,
                'average_hours_per_work_day' => $workDays > 0 ? round($totalHours / $workDays, 2) : 0,
                'is_clocked_in' => $isClockedIn,
            ];
        })->all();
    }

    private function closeSession(int $sessionId, CarbonImmutable $endedAt, CarbonImmutable $updatedAt): void
    {
        DB::table('staff_attendance_sessions')
            ->where('id', $sessionId)
            ->whereNull('ended_at')
            ->update(['ended_at' => $endedAt, 'updated_at' => $updatedAt]);
    }
}
