<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ResolvesManagedPharmacy;
use App\Support\StaffPermission;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class StaffPermissionController extends Controller
{
    use ResolvesManagedPharmacy;

    public function mine(Request $request): JsonResponse
    {
        return $this->permissionsResponse($request->attributes->get('apiUser')->id);
    }

    public function show(Request $request, int $pharmacyId, int $staffId): JsonResponse
    {
        if (! $this->canManage($request, $pharmacyId, $staffId)) {
            return response()->json(['message' => 'Staff member not found.'], 404);
        }

        return $this->permissionsResponse($staffId);
    }

    public function update(Request $request, int $pharmacyId, int $staffId): JsonResponse
    {
        if (! $this->canManage($request, $pharmacyId, $staffId)) {
            return response()->json(['message' => 'Staff member not found.'], 404);
        }

        $permissions = $request->validate([
            'permissions' => ['present', 'array'],
            'permissions.*' => ['string', Rule::in(StaffPermission::ALL)],
        ])['permissions'];
        // Adding, editing or deleting medicines is useless without seeing them.
        if (preg_grep('/^medicines\./', $permissions)) {
            $permissions[] = 'medicines.view';
        }
        // The till looks products up by barcode.
        if (in_array('pos.sell', $permissions, true)) {
            $permissions[] = 'medicines.view';
        }
        $permissions = array_values(array_unique($permissions));

        DB::transaction(function () use ($request, $pharmacyId, $staffId, $permissions): void {
            $actorId = $request->attributes->get('apiUser')->id;
            DB::table('staff_permissions')->where('user_id', $staffId)->delete();
            DB::table('staff_permissions')->insert(array_map(fn (string $permission): array => [
                'user_id' => $staffId,
                'permission' => $permission,
                'granted_by' => $actorId,
                'created_at' => now(),
            ], $permissions));
            DB::table('activity_logs')->insert([
                'actor_id' => $actorId,
                'pharmacy_id' => $pharmacyId,
                'action' => 'staff.permissions_updated',
                'metadata' => json_encode(['account_id' => $staffId, 'permissions' => $permissions], JSON_THROW_ON_ERROR),
                'created_at' => now(),
            ]);
        });

        return $this->permissionsResponse($staffId);
    }

    private function canManage(Request $request, int $pharmacyId, int $staffId): bool
    {
        return $this->managedPharmacy($request->attributes->get('apiUser'), $pharmacyId) !== null
            && DB::table('pharmacy_staff')->where('pharmacy_id', $pharmacyId)->where('user_id', $staffId)->exists();
    }

    private function permissionsResponse(int $userId): JsonResponse
    {
        return response()->json(['data' => [
            'permissions' => DB::table('staff_permissions')->where('user_id', $userId)->orderBy('permission')->pluck('permission'),
            'available' => StaffPermission::ALL,
        ]]);
    }
}
