<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ResolvesManagedPharmacy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class PharmacyActivityController extends Controller
{
    use ResolvesManagedPharmacy;

    /** Data changes only: sign-in, sign-out, badge views and personal data are never listed. */
    private const ACTIONS = [
        'medicine.created', 'medicine.updated', 'medicine.deleted',
        'staff.created', 'staff.account_deleted', 'staff.permissions_updated',
        'staff_attendance_settings_updated', 'staff_schedule_updated',
        'staff.qr_badge_issued', 'staff.qr_badge_reissued', 'staff.qr_badge_revoked',
        'sale.restored', 'sale.refunded',
    ];

    public function index(Request $request, int $pharmacyId): JsonResponse
    {
        if ($this->managedPharmacy($request->attributes->get('apiUser'), $pharmacyId) === null) {
            return response()->json(['message' => 'Pharmacy not found.'], 404);
        }

        $logs = DB::table('activity_logs')
            ->leftJoin('users', 'users.id', '=', 'activity_logs.actor_id')
            ->where('activity_logs.pharmacy_id', $pharmacyId)
            ->whereIn('action', self::ACTIONS)
            ->orderByDesc('activity_logs.created_at')
            ->orderByDesc('activity_logs.id')
            ->limit(100)
            ->get(['action', 'metadata', 'activity_logs.created_at', 'users.name as actor_name'])
            ->map(function (object $log): object {
                $log->meta = json_decode((string) $log->metadata, true) ?: [];

                return $log;
            });

        $staff = DB::table('users')->whereIn('id', $logs->map(fn ($l) => $l->meta['account_id'] ?? $l->meta['staff_id'] ?? null)->filter()->unique())->pluck('name', 'id');
        $medicines = DB::table('pharmacy_medicines')->where('pharmacy_id', $pharmacyId)
            ->whereIn('id', $logs->map(fn ($l) => $l->meta['medicine_id'] ?? null)->filter()->unique())->pluck('name', 'id');

        return response()->json(['data' => $logs->map(fn ($l) => [
            'action' => $l->action,
            'actor' => $l->actor_name ?? $l->meta['restored_by_name'] ?? null,
            'subject' => $l->meta['name']
                ?? $medicines->get($l->meta['medicine_id'] ?? 0)
                ?? $staff->get($l->meta['account_id'] ?? $l->meta['staff_id'] ?? 0)
                ?? (isset($l->meta['sale_id']) ? 'Invoice #'.$l->meta['sale_id'] : null),
            'at' => Carbon::parse($l->created_at)->toIso8601String(),
        ])]);
    }
}
