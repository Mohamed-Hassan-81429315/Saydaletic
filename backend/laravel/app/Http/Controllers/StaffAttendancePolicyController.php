<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ResolvesManagedPharmacy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class StaffAttendancePolicyController extends Controller
{
    use ResolvesManagedPharmacy;

    public function show(Request $request, int $pharmacyId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        $pharmacy = $this->managedPharmacy($actor, $pharmacyId);
        abort_if($pharmacy === null, 404, 'Pharmacy not found.');

        $settings = DB::table('pharmacy_attendance_settings')
            ->where('pharmacy_id', $pharmacyId)
            ->first(['grace_minutes', 'timezone']);
        $timezone = $settings->timezone ?? config('app.timezone', 'UTC');
        $staff = DB::table('pharmacy_staff')
            ->join('users', 'users.id', '=', 'pharmacy_staff.user_id')
            ->where('pharmacy_staff.pharmacy_id', $pharmacyId)
            ->where('users.role', 'staff')
            ->orderBy('users.name')
            ->get([
                'users.id',
                'users.name',
                'pharmacy_staff.weekly_schedule',
                'pharmacy_staff.late_deduction_amount',
            ])
            ->map(static fn (object $row): array => [
                'id' => (int) $row->id,
                'name' => (string) $row->name,
                'weekly_schedule' => json_decode((string) ($row->weekly_schedule ?? '[]'), true, 512, JSON_THROW_ON_ERROR),
                'late_deduction_amount' => (float) $row->late_deduction_amount,
            ])
            ->values();

        return response()->json([
            'grace_minutes' => (int) ($settings->grace_minutes ?? 10),
            'timezone' => $timezone,
            'staff' => $staff,
        ]);
    }

    public function updateSettings(Request $request, int $pharmacyId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        $pharmacy = $this->managedPharmacy($actor, $pharmacyId);
        abort_if($pharmacy === null, 404, 'Pharmacy not found.');

        $values = $request->validate([
            'grace_minutes' => ['required', 'integer', 'min:0', 'max:180'],
            'timezone' => ['required', 'timezone'],
        ]);
        $now = now();
        $settings = DB::table('pharmacy_attendance_settings')->where('pharmacy_id', $pharmacyId);
        if ($settings->exists()) {
            $settings->update([
                'grace_minutes' => $values['grace_minutes'],
                'timezone' => $values['timezone'],
                'updated_at' => $now,
            ]);
        } else {
            DB::table('pharmacy_attendance_settings')->insert([
                'pharmacy_id' => $pharmacyId,
                'grace_minutes' => $values['grace_minutes'],
                'timezone' => $values['timezone'],
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        DB::table('activity_logs')->insert([
            'actor_id' => $actor->id,
            'pharmacy_id' => $pharmacyId,
            'action' => 'staff_attendance_settings_updated',
            'metadata' => json_encode([
                'grace_minutes' => $values['grace_minutes'],
                'timezone' => $values['timezone'],
            ], JSON_THROW_ON_ERROR),
            'created_at' => $now,
        ]);

        return $this->show($request, $pharmacyId);
    }

    public function updateStaffSchedule(Request $request, int $pharmacyId, int $staffId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        $pharmacy = $this->managedPharmacy($actor, $pharmacyId);
        abort_if($pharmacy === null, 404, 'Pharmacy not found.');

        $validator = Validator::make($request->all(), [
            'weekly_schedule' => ['present', 'array', 'max:7'],
            'weekly_schedule.*.day_of_week' => ['required', 'integer', 'between:0,6', 'distinct'],
            'weekly_schedule.*.start_time' => ['required', 'date_format:H:i'],
            'late_deduction_amount' => ['required', 'numeric', 'min:0', 'max:99999999.99'],
        ]);
        $values = $validator->validate();

        $staff = DB::table('pharmacy_staff')
            ->join('users', 'users.id', '=', 'pharmacy_staff.user_id')
            ->where('pharmacy_staff.pharmacy_id', $pharmacyId)
            ->where('pharmacy_staff.user_id', $staffId)
            ->where('users.role', 'staff')
            ->first(['users.id', 'users.name']);
        abort_if($staff === null, 404, 'Staff member not found.');

        $schedule = collect($values['weekly_schedule'])
            ->sortBy('day_of_week')
            ->values()
            ->all();
        $now = now();
        DB::table('pharmacy_staff')
            ->where('pharmacy_id', $pharmacyId)
            ->where('user_id', $staffId)
            ->update([
                'weekly_schedule' => json_encode($schedule, JSON_THROW_ON_ERROR),
                'late_deduction_amount' => $values['late_deduction_amount'],
            ]);

        DB::table('activity_logs')->insert([
            'actor_id' => $actor->id,
            'pharmacy_id' => $pharmacyId,
            'action' => 'staff_schedule_updated',
            'metadata' => json_encode([
                'staff_id' => $staffId,
                'weekly_schedule' => $schedule,
                'late_deduction_amount' => $values['late_deduction_amount'],
            ], JSON_THROW_ON_ERROR),
            'created_at' => $now,
        ]);

        return response()->json([
            'staff_id' => (int) $staff->id,
            'name' => $staff->name,
            'weekly_schedule' => $schedule,
            'late_deduction_amount' => (float) $values['late_deduction_amount'],
        ]);
    }
}
