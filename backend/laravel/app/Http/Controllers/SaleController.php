<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ResolvesManagedPharmacy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SaleController extends Controller
{
    use ResolvesManagedPharmacy;

    public function lookup(Request $request, int $pharmacyId): JsonResponse
    {
        $this->authorizeSale($request, $pharmacyId, 'pos.sell');
        $data = $request->validate([
            'barcode' => ['required', 'string', 'max:64'],
        ]);

        $medicine = DB::table('pharmacy_medicines')
            ->where('pharmacy_id', $pharmacyId)
            ->where('barcode', trim($data['barcode']))
            ->first(['barcode', 'name', 'selling_price', 'quantity', 'expiration_date', 'requires_prescription']);

        return $medicine === null
            ? response()->json(['message' => 'Medicine not found.'], 404)
            : response()->json(['data' => $medicine]);
    }

    public function store(Request $request, int $pharmacyId): JsonResponse
    {
        $this->authorizeSale($request, $pharmacyId, 'pos.sell');
        $data = $request->validate([
            'client_ref' => ['required', 'string', 'max:64'],
            'payment_method' => ['required', 'in:cash,card'],
            'discount_percent' => ['sometimes', 'numeric', 'min:0', 'max:100'],
            'paid' => ['required', 'numeric', 'min:0', 'max:99999999'],
            'prescription_checked' => ['sometimes', 'boolean'],
            'items' => ['required', 'array', 'min:1', 'max:100'],
            'items.*.barcode' => ['required', 'string', 'max:64', 'distinct'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:10000'],
        ]);
        $discountPercent = (float) ($data['discount_percent'] ?? 0);
        if ($discountPercent > 0) {
            $this->authorizeSale($request, $pharmacyId, 'pos.discount');
        }
        $actorId = $request->attributes->get('apiUser')->id;

        $sale = DB::transaction(function () use ($request, $pharmacyId, $data, $discountPercent, $actorId): object {
            // A retried request (bad network, double click) returns the first sale.
            DB::table('pharmacies')->where('id', $pharmacyId)->lockForUpdate()->first();
            $existing = DB::table('sales')->where('pharmacy_id', $pharmacyId)->where('client_ref', $data['client_ref'])->first();
            if ($existing) {
                return $existing;
            }

            $stock = DB::table('pharmacy_medicines')->where('pharmacy_id', $pharmacyId)
                ->whereIn('barcode', array_column($data['items'], 'barcode'))
                ->orderBy('id')->lockForUpdate()->get()->keyBy('barcode');
            $lines = [];
            $subtotal = 0; // piasters, to avoid float drift
            foreach ($data['items'] as $item) {
                $m = $stock->get($item['barcode']);
                abort_if(! $m, 422, "Unknown barcode: {$item['barcode']}");
                abort_if($m->expiration_date && substr($m->expiration_date, 0, 10) < today()->toDateString(), 422, "{$m->name} is expired.");
                abort_if($m->quantity < $item['quantity'], 422, "Only {$m->quantity} left of {$m->name}.");
                if ($m->requires_prescription) {
                    $this->authorizeSale($request, $pharmacyId, 'prescription.dispense');
                    abort_if(empty($data['prescription_checked']), 422, "Confirm the prescription for {$m->name}.");
                }
                $subtotal += (int) round($m->selling_price * 100) * $item['quantity'];
                $lines[] = ['medicine_id' => $m->id, 'name' => $m->name, 'barcode' => $m->barcode,
                    'quantity' => $item['quantity'], 'unit_price' => $m->selling_price];
            }
            $discount = (int) round($subtotal * $discountPercent / 100);
            $total = $subtotal - $discount;
            abort_if((int) round($data['paid'] * 100) < $total, 422, 'Paid amount is less than the total.');

            $now = now();
            $saleId = DB::table('sales')->insertGetId([
                'pharmacy_id' => $pharmacyId, 'cashier_id' => $actorId, 'client_ref' => $data['client_ref'],
                'payment_method' => $data['payment_method'], 'subtotal' => $subtotal / 100,
                'discount' => $discount / 100, 'total' => $total / 100, 'paid' => $data['paid'],
                'created_at' => $now, 'updated_at' => $now,
            ]);
            foreach ($lines as $line) {
                DB::table('sale_items')->insert($line + ['sale_id' => $saleId]);
                DB::table('pharmacy_medicines')->where('id', $line['medicine_id'])
                    ->decrement('quantity', $line['quantity'], ['updated_at' => $now]);
            }
            $this->log($actorId, $pharmacyId, 'sale.created', $saleId);

            return DB::table('sales')->where('id', $saleId)->first();
        });

        $items = DB::table('sale_items')->where('sale_id', $sale->id)->orderBy('id')->get();
        $low = DB::table('pharmacy_medicines')->whereIn('id', $items->pluck('medicine_id'))
            ->whereColumn('quantity', '<=', 'minimum_stock')->pluck('name');

        return response()->json(['data' => ['sale' => $sale, 'items' => $items, 'low_stock' => $low]], 201);
    }

    public function index(Request $request, int $pharmacyId): JsonResponse
    {
        $this->authorizeSale($request, $pharmacyId, 'sales.view');
        $today = DB::table('sales')->where('pharmacy_id', $pharmacyId)->where('created_at', '>=', today());

        return response()->json(['data' => [
            'total' => (float) (clone $today)->whereNull('refunded_at')->sum('total'),
            'sales' => DB::table('sales')->where('pharmacy_id', $pharmacyId)
                ->orderByDesc('created_at')->orderByDesc('id')->limit(50)->get(),
        ]]);
    }

    public function show(Request $request, int $pharmacyId, int $saleId): JsonResponse
    {
        $this->authorizeSale($request, $pharmacyId, 'sales.view');
        $sale = DB::table('sales')->where('pharmacy_id', $pharmacyId)->where('id', $saleId)->first();
        abort_if(! $sale, 404, 'Sale not found.');

        $items = DB::table('sale_items')->where('sale_id', $saleId)->orderBy('id')->get();

        return response()->json(['data' => ['sale' => $sale, 'items' => $items]]);
    }

    public function refund(Request $request, int $pharmacyId, int $saleId): JsonResponse
    {
        $this->authorizeSale($request, $pharmacyId, 'sales.refund');
        DB::transaction(function () use ($request, $pharmacyId, $saleId): void {
            $sale = DB::table('sales')->where('pharmacy_id', $pharmacyId)->where('id', $saleId)->lockForUpdate()->first();
            abort_if(! $sale, 404, 'Sale not found.');
            abort_if($sale->refunded_at !== null, 409, 'Already refunded.');
            foreach (DB::table('sale_items')->where('sale_id', $saleId)->get() as $item) {
                DB::table('pharmacy_medicines')->where('pharmacy_id', $pharmacyId)->where('id', $item->medicine_id)
                    ->increment('quantity', $item->quantity, ['updated_at' => now()]);
            }
            DB::table('sales')->where('id', $saleId)->update(['refunded_at' => now()]);
            $this->log($request->attributes->get('apiUser')->id, $pharmacyId, 'sale.refunded', $saleId);
        });

        return response()->json(['message' => 'Sale refunded.']);
    }

    private function authorizeSale(Request $request, int $pharmacyId, string $permission): void
    {
        $pharmacy = $this->permittedPharmacy($request->attributes->get('apiUser'), $pharmacyId, $permission);
        abort_if(! $pharmacy || $pharmacy->status !== 'active', 403, "Not allowed: {$permission}");
    }

    private function log(int $actorId, int $pharmacyId, string $action, int $saleId): void
    {
        DB::table('activity_logs')->insert(['actor_id' => $actorId, 'pharmacy_id' => $pharmacyId, 'action' => $action,
            'metadata' => json_encode(['sale_id' => $saleId]), 'created_at' => now()]);
    }
}
