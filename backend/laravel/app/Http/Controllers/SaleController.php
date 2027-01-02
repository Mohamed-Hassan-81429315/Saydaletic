<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ResolvesManagedPharmacy;
use App\Services\InventoryNotificationService;
use App\Services\PosCartReservationService;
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

    public function store(
        Request $request,
        int $pharmacyId,
        InventoryNotificationService $notifications,
        PosCartReservationService $reservations,
    ): JsonResponse
    {
        $this->authorizeSale($request, $pharmacyId, 'pos.sell');
        $data = $request->validate([
            'client_ref' => ['required', 'string', 'max:64'],
            'cart_id' => ['sometimes', 'uuid'],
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

        $sale = DB::transaction(function () use ($request, $pharmacyId, $data, $discountPercent, $actorId, $notifications, $reservations): object {
            // A retried request (bad network, double click) returns the first sale.
            DB::table('pharmacies')->where('id', $pharmacyId)->lockForUpdate()->first();
            $existing = DB::table('sales')->where('pharmacy_id', $pharmacyId)->where('client_ref', $data['client_ref'])->first();
            if ($existing) {
                if (! empty($data['cart_id'])) {
                    $reservations->clearCart($pharmacyId, $actorId, $data['cart_id']);
                }

                return $existing;
            }

            $cartId = $data['cart_id'] ?? null;
            $reservedItems = collect();
            if ($cartId !== null) {
                $reservations->releaseExpiredForPharmacy($pharmacyId);
                $reservedItems = $reservations->reservationsForSale($pharmacyId, $actorId, $cartId);
                $expected = collect($data['items'])->mapWithKeys(
                    fn (array $item): array => [$item['barcode'] => (int) $item['quantity']],
                )->all();
                $reserved = $reservedItems->mapWithKeys(
                    fn (object $item): array => [$item->barcode => (int) $item->quantity],
                )->all();
                ksort($expected);
                ksort($reserved);
                abort_if($expected !== $reserved, 409, 'The reserved cart no longer matches this invoice. Reload the cart and try again.');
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
                if ($cartId === null) {
                    abort_if($m->quantity < $item['quantity'], 422, "Only {$m->quantity} left of {$m->name}.");
                }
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
                'cashier_name' => $request->attributes->get('apiUser')->name,
                'cashier_role' => $request->attributes->get('apiUser')->role,
                'payment_method' => $data['payment_method'], 'subtotal' => $subtotal / 100,
                'discount' => $discount / 100, 'total' => $total / 100, 'paid' => $data['paid'],
                'created_at' => $now, 'updated_at' => $now,
            ]);
            foreach ($lines as $line) {
                DB::table('sale_items')->insert($line + ['sale_id' => $saleId]);
                $medicine = $stock->get($line['barcode']);
                $remaining = (int) $medicine->quantity;
                $stockUpdate = ['updated_at' => $now];
                if ($cartId === null) {
                    $remaining -= $line['quantity'];
                    $stockUpdate['quantity'] = $remaining;
                }
                $stockUpdate += $notifications->syncLowStockAlert($pharmacyId, $medicine, $remaining);
                DB::table('pharmacy_medicines')->where('id', $line['medicine_id'])->update($stockUpdate);
            }
            if ($cartId !== null) {
                $reservations->finalizeCart($pharmacyId, $actorId, $cartId);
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
        $filters = $request->validate([
            'view' => ['sometimes', 'in:sales,restored'],
            'period' => ['sometimes', 'in:today,7d,30d,all'],
            'payment_method' => ['sometimes', 'nullable', 'in:cash,card'],
            'search' => ['sometimes', 'nullable', 'string', 'max:32'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);
        $actor = $request->attributes->get('apiUser');
        $period = $actor->role === 'staff' ? 'today' : ($filters['period'] ?? 'all');
        $view = $filters['view'] ?? 'sales';
        $query = $this->saleRecords($pharmacyId);
        if ($view === 'restored') {
            $query->whereNotNull('sales.refunded_at');
        } else {
            $query->whereNull('sales.refunded_at');
        }
        if ($period !== 'all') {
            $today = today();
            $start = match ($period) {
                'today' => $today,
                '7d' => $today->copy()->subDays(6),
                '30d' => $today->copy()->subDays(29),
                default => null,
            };
            if ($start) {
                $query->where('sales.created_at', '>=', $start)
                    ->where('sales.created_at', '<', $today->copy()->addDay());
            }
        }
        if (! empty($filters['payment_method'])) {
            $query->where('sales.payment_method', $filters['payment_method']);
        }
        if (! empty($filters['search'])) {
            $invoiceNumber = ltrim(trim($filters['search']), '#');
            $query->where('sales.id', ctype_digit($invoiceNumber) ? (int) $invoiceNumber : -1);
        }

        $today = today();
        $todayTotal = DB::table('sales')->where('pharmacy_id', $pharmacyId)
            ->whereNull('refunded_at')
            ->where('created_at', '>=', $today)
            ->where('created_at', '<', $today->copy()->addDay())
            ->sum('total');
        $filteredTotal = (clone $query)->sum('sales.total');
        $perPage = 30;
        $totalRows = (clone $query)->count('sales.id');
        $lastPage = max(1, (int) ceil($totalRows / $perPage));
        $page = min((int) ($filters['page'] ?? 1), $lastPage);

        return response()->json(['data' => [
            'total' => (float) $todayTotal,
            'filtered_total' => (float) $filteredTotal,
            'sales' => (clone $query)->orderByDesc('sales.created_at')->orderByDesc('sales.id')
                ->forPage($page, $perPage)->get(),
            'pagination' => ['page' => $page, 'per_page' => $perPage, 'total' => $totalRows, 'last_page' => $lastPage],
        ]]);
    }

    public function safe(Request $request, int $pharmacyId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        abort_if($actor->role !== 'pharmacist', 403, 'The pharmacy safe is available to pharmacists only.');
        $this->authorizeSale($request, $pharmacyId, 'sales.view');

        $today = today();
        $tomorrow = $today->copy()->addDay();
        $sales = DB::table('sales')->where('pharmacy_id', $pharmacyId)->whereNull('refunded_at');
        $todaySales = (float) (clone $sales)->where('created_at', '>=', $today)->where('created_at', '<', $tomorrow)->sum('total');
        $previousSales = (float) (clone $sales)->where('created_at', '<', $today)->sum('total');
        $totalSales = (float) (clone $sales)->sum('total');

        return response()->json(['data' => [
            'today_sales' => $todaySales,
            'previous_sales' => $previousSales,
            'total_sales' => $totalSales,
            'updated_at' => now()->toIso8601String(),
        ]]);
    }

    public function show(Request $request, int $pharmacyId, int $saleId): JsonResponse
    {
        $this->authorizeSale($request, $pharmacyId, 'sales.view');
        $actor = $request->attributes->get('apiUser');
        $sale = $this->saleRecords($pharmacyId)->where('sales.id', $saleId)->first();
        abort_if(! $sale, 404, 'Sale not found.');
        $this->assertVisibleToStaff($actor, $sale);

        $items = DB::table('sale_items')->where('sale_id', $saleId)->orderBy('id')->get();

        return response()->json(['data' => ['sale' => $sale, 'items' => $items]]);
    }

    public function restore(Request $request, int $pharmacyId, int $saleId, InventoryNotificationService $notifications): JsonResponse
    {
        $this->authorizeSale($request, $pharmacyId, 'sales.refund');
        $actor = $request->attributes->get('apiUser');
        DB::transaction(function () use ($request, $pharmacyId, $saleId, $actor, $notifications): void {
            $sale = DB::table('sales')->where('pharmacy_id', $pharmacyId)->where('id', $saleId)->lockForUpdate()->first();
            abort_if(! $sale, 404, 'Sale not found.');
            $this->assertVisibleToStaff($actor, $sale);
            abort_if($sale->refunded_at !== null, 409, 'Already refunded.');
            foreach (DB::table('sale_items')->where('sale_id', $saleId)->get() as $item) {
                $medicine = DB::table('pharmacy_medicines')->where('pharmacy_id', $pharmacyId)
                    ->where('id', $item->medicine_id)->lockForUpdate()->first();
                if ($medicine !== null) {
                    $quantity = (int) $medicine->quantity + (int) $item->quantity;
                    DB::table('pharmacy_medicines')->where('pharmacy_id', $pharmacyId)->where('id', $item->medicine_id)
                        ->update([
                            'quantity' => $quantity,
                            'updated_at' => now(),
                        ] + $notifications->syncLowStockAlert($pharmacyId, $medicine, $quantity));
                }
            }
            $restoredAt = now();
            DB::table('sales')->where('id', $saleId)->update([
                'refunded_at' => $restoredAt,
                'restored_at' => $restoredAt,
                'restored_by_id' => $actor->id,
                'restored_by_name' => $actor->name,
                'updated_at' => $restoredAt,
            ]);
            $this->log($actor->id, $pharmacyId, 'sale.restored', $saleId, ['restored_by_name' => $actor->name]);
        });

        return response()->json(['message' => 'Invoice restored.']);
    }

    public function refund(Request $request, int $pharmacyId, int $saleId, InventoryNotificationService $notifications): JsonResponse
    {
        return $this->restore($request, $pharmacyId, $saleId, $notifications);
    }

    private function authorizeSale(Request $request, int $pharmacyId, string $permission): void
    {
        $pharmacy = $this->permittedPharmacy($request->attributes->get('apiUser'), $pharmacyId, $permission);
        abort_if(! $pharmacy || $pharmacy->status !== 'active', 403, "Not allowed: {$permission}");
    }

    private function saleRecords(int $pharmacyId): \Illuminate\Database\Query\Builder
    {
        return DB::table('sales')
            ->leftJoin('users as cashiers', 'cashiers.id', '=', 'sales.cashier_id')
            ->leftJoin('users as restorers', 'restorers.id', '=', 'sales.restored_by_id')
            ->where('sales.pharmacy_id', $pharmacyId)
            ->select('sales.*')
            ->selectRaw('COALESCE(sales.cashier_name, cashiers.name) as cashier_name')
            ->selectRaw('COALESCE(sales.cashier_role, cashiers.role) as cashier_role')
            ->selectRaw('COALESCE(sales.restored_by_name, restorers.name) as restored_by_name');
    }

    private function assertVisibleToStaff(object $actor, object $sale): void
    {
        if ($actor->role === 'staff') {
            abort_unless(\Illuminate\Support\Carbon::parse($sale->created_at)->isToday(), 404, 'Invoice not found.');
        }
    }

    private function log(int $actorId, int $pharmacyId, string $action, int $saleId, array $metadata = []): void
    {
        DB::table('activity_logs')->insert(['actor_id' => $actorId, 'pharmacy_id' => $pharmacyId, 'action' => $action,
            'metadata' => json_encode(['sale_id' => $saleId] + $metadata, JSON_THROW_ON_ERROR), 'created_at' => now()]);
    }
}
