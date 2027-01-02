<?php

namespace App\Services;

use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class StaffLateDeductionService
{
    public function recordForStart(int $pharmacyId, int $userId, CarbonImmutable $startedAt): void
    {
        $staff = DB::table('pharmacy_staff')
            ->where('pharmacy_id', $pharmacyId)
            ->where('user_id', $userId)
            ->first(['weekly_schedule', 'late_deduction_amount']);
        if ($staff === null || (float) $staff->late_deduction_amount <= 0) {
            return;
        }

        $settings = DB::table('pharmacy_attendance_settings')
            ->where('pharmacy_id', $pharmacyId)
            ->first(['grace_minutes', 'timezone']);
        $timezone = $settings->timezone ?? config('app.timezone', 'UTC');
        $graceMinutes = (int) ($settings->grace_minutes ?? 10);
        $localStart = $startedAt->setTimezone($timezone);
        $schedule = json_decode((string) ($staff->weekly_schedule ?? '[]'), true, 512, JSON_THROW_ON_ERROR);
        $shift = collect($schedule)->first(
            static fn (array $entry): bool => (int) ($entry['day_of_week'] ?? -1) === $localStart->dayOfWeek,
        );
        if ($shift === null) {
            return;
        }

        $dayStartUtc = $localStart->startOfDay()->utc();
        $nextDayStartUtc = $dayStartUtc->addDay();
        $firstStart = DB::table('staff_attendance_sessions')
            ->where('pharmacy_id', $pharmacyId)
            ->where('user_id', $userId)
            ->where('started_at', '>=', $dayStartUtc)
            ->where('started_at', '<', $nextDayStartUtc)
            ->min('started_at');
        if ($firstStart === null || ! CarbonImmutable::parse($firstStart, 'UTC')->startOfSecond()->equalTo($startedAt->startOfSecond())) {
            return;
        }

        $scheduledStart = CarbonImmutable::parse(
            $localStart->toDateString().' '.$shift['start_time'],
            $timezone,
        );
        if ($localStart->lessThanOrEqualTo($scheduledStart->addMinutes($graceMinutes))) {
            return;
        }

        $lateMinutes = (int) ceil($scheduledStart->diffInSeconds($localStart) / 60);
        $now = now();
        DB::table('staff_late_deductions')->insertOrIgnore([
            'pharmacy_id' => $pharmacyId,
            'user_id' => $userId,
            'attendance_date' => $localStart->toDateString(),
            'scheduled_start' => $scheduledStart->format('H:i:s'),
            'actual_started_at' => $startedAt->utc(),
            'late_minutes' => $lateMinutes,
            'grace_minutes' => $graceMinutes,
            'timezone' => $timezone,
            'amount' => $staff->late_deduction_amount,
            'created_at' => $now,
            'updated_at' => $now,
        ]);
    }
}
