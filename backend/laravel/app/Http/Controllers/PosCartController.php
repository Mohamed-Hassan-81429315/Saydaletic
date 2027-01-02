<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ResolvesManagedPharmacy;
use App\Services\PosCartReservationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PosCartController extends Controller
{
    use ResolvesManagedPharmacy;

    public function show(Request $request, int $pharmacyId, PosCartReservationService $reservations): JsonResponse
    {
        $actor = $this->authorizeCart($request, $pharmacyId);
        $data = $request->validate(['cart_id' => ['required', 'uuid']]);

        return response()->json([
            'data' => $reservations->cartItems($pharmacyId, (int) $actor->id, $data['cart_id']),
        ]);
    }

    public function add(Request $request, int $pharmacyId, PosCartReservationService $reservations): JsonResponse
    {
        $actor = $this->authorizeCart($request, $pharmacyId);
        $data = $request->validate([
            'cart_id' => ['required', 'uuid'],
            'barcode' => ['required', 'string', 'max:64'],
        ]);

        return response()->json([
            'data' => $reservations->addItem($pharmacyId, (int) $actor->id, $data['cart_id'], trim($data['barcode'])),
        ]);
    }

    public function update(Request $request, int $pharmacyId, PosCartReservationService $reservations): JsonResponse
    {
        $actor = $this->authorizeCart($request, $pharmacyId);
        $data = $request->validate([
            'cart_id' => ['required', 'uuid'],
            'barcode' => ['required', 'string', 'max:64'],
            'quantity' => ['required', 'integer', 'min:1', 'max:10000'],
        ]);

        return response()->json([
            'data' => $reservations->updateItem($pharmacyId, (int) $actor->id, $data['cart_id'], trim($data['barcode']), (int) $data['quantity']),
        ]);
    }

    public function remove(Request $request, int $pharmacyId, PosCartReservationService $reservations): JsonResponse
    {
        $actor = $this->authorizeCart($request, $pharmacyId);
        $data = $request->validate([
            'cart_id' => ['required', 'uuid'],
            'barcode' => ['required', 'string', 'max:64'],
        ]);
        $available = $reservations->removeItem($pharmacyId, (int) $actor->id, $data['cart_id'], trim($data['barcode']));

        return response()->json(['data' => ['available_quantity' => $available]]);
    }

    public function clear(Request $request, int $pharmacyId, PosCartReservationService $reservations): JsonResponse
    {
        $actor = $this->authorizeCart($request, $pharmacyId);
        $data = $request->validate(['cart_id' => ['required', 'uuid']]);
        $reservations->clearCart($pharmacyId, (int) $actor->id, $data['cart_id']);

        return response()->json(['message' => 'Cart cleared and reserved stock released.']);
    }

    public function heartbeat(Request $request, int $pharmacyId, PosCartReservationService $reservations): JsonResponse
    {
        $actor = $this->authorizeCart($request, $pharmacyId);
        $data = $request->validate(['cart_id' => ['required', 'uuid']]);
        $reservations->heartbeat($pharmacyId, (int) $actor->id, $data['cart_id']);

        return response()->json(['message' => 'Cart reservation renewed.']);
    }

    private function authorizeCart(Request $request, int $pharmacyId): object
    {
        $actor = $request->attributes->get('apiUser');
        $pharmacy = $this->permittedPharmacy($actor, $pharmacyId, 'pos.sell');
        abort_if($pharmacy === null || $pharmacy->status !== 'active', 403, 'Not allowed to sell from this pharmacy.');

        return $actor;
    }
}
