<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ResolvesManagedPharmacy;
use App\Services\InventoryNotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InventoryNotificationController extends Controller
{
    use ResolvesManagedPharmacy;

    public function expiring(Request $request, int $pharmacyId, InventoryNotificationService $notifications): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        abort_if($actor->role !== 'pharmacist', 403, 'Only the pharmacist can request expiry notifications.');

        $pharmacy = $this->managedPharmacy($actor, $pharmacyId);
        abort_if($pharmacy === null, 404, 'Pharmacy not found.');
        abort_if($pharmacy->status !== 'active', 409, 'Expiry notifications are available after pharmacy approval.');

        $result = $notifications->notifyExpiringMedicines($pharmacyId);

        return response()->json([
            'message' => $result['already_notified']
                ? 'Expiry notification was already sent today.'
                : ($result['notification_sent'] ? 'Expiry notification sent to the pharmacist.' : 'No in-stock medicines expire within the next three months.'),
            'data' => $result,
        ], $result['notification_sent'] ? 201 : 200);
    }
}
