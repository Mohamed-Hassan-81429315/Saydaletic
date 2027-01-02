<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ResolvesManagedPharmacy;
use App\Services\InventoryNotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

/**
 * Inventory read/update/delete for a pharmacy's medicines.
 *
 * Creating a medicine still lives in ApiController::createMedicine().
 * Every query is scoped by pharmacy_id (indexed) and paginated, so cost per
 * request depends on the page size, not on how large a pharmacy's catalogue
 * or the whole platform grows.
 */
class MedicineController extends Controller
{
    use ResolvesManagedPharmacy;

    private const DEFAULT_PER_PAGE = 20;

    private const MAX_PER_PAGE = 50;

    private const EXPIRING_SOON_DAYS = 90;

    private const UNITS = ['piece', 'box', 'bottle', 'pack', 'strip'];

    private const EDITABLE_FIELDS = [
        'name', 'generic_name', 'barcode', 'batch_number', 'quantity', 'minimum_stock',
        'unit', 'expiration_date', 'purchase_price', 'selling_price', 'supplier', 'requires_prescription',
    ];

    public function index(Request $request, int $pharmacyId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        if ($this->permittedPharmacy($actor, $pharmacyId, 'medicines.view') === null) {
            return response()->json(['message' => 'Pharmacy not found.'], 404);
        }

        $validator = Validator::make($request->query(), [
            'page' => ['sometimes', 'integer', 'min:1', 'max:1000000'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:'.self::MAX_PER_PAGE],
            'search' => ['sometimes', 'nullable', 'string', 'max:100'],
            'status' => ['sometimes', Rule::in(['all', 'low_stock', 'expiring', 'expired'])],
        ]);
        if ($validator->fails()) {
            return response()->json(['message' => 'The given data was invalid.', 'errors' => $validator->errors()], 422);
        }

        $filters = $validator->validated();
        $query = DB::table('pharmacy_medicines')->where('pharmacy_id', $pharmacyId);

        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            // "!" is the LIKE escape character so user input can never act as a wildcard.
            $like = '%'.str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $search).'%';
            $query->where(function ($builder) use ($search, $like): void {
                $builder->where('barcode', $search)
                    ->orWhereRaw("name LIKE ? ESCAPE '!'", [$like])
                    ->orWhereRaw("generic_name LIKE ? ESCAPE '!'", [$like])
                    ->orWhereRaw("batch_number LIKE ? ESCAPE '!'", [$like]);
            });
        }

        $today = today()->toDateString();
        match ($filters['status'] ?? 'all') {
            'low_stock' => $query->whereColumn('quantity', '<=', 'minimum_stock'),
            'expiring' => $query->whereNotNull('expiration_date')
                ->where('expiration_date', '>=', $today)
                ->where('expiration_date', '<=', today()->addDays(self::EXPIRING_SOON_DAYS)->toDateString()),
            'expired' => $query->whereNotNull('expiration_date')->where('expiration_date', '<', $today),
            default => null,
        };

        $page = $query->orderBy('name')->orderBy('id')
            ->paginate((int) ($filters['per_page'] ?? self::DEFAULT_PER_PAGE));
        $medicines = array_map(static function (object $medicine): object {
            unset($medicine->low_stock_notified_at, $medicine->low_stock_notification_id);

            return $medicine;
        }, $page->items());

        return response()->json([
            'data' => $medicines,
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    /** Look up one medicine by the barcode a scanner just read. */
    public function lookup(Request $request, int $pharmacyId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        if ($this->permittedPharmacy($actor, $pharmacyId, 'medicines.view') === null) {
            return response()->json(['message' => 'Pharmacy not found.'], 404);
        }

        $validator = Validator::make($request->query(), ['barcode' => ['required', 'string', 'max:64']]);
        if ($validator->fails()) {
            return response()->json(['message' => 'The given data was invalid.', 'errors' => $validator->errors()], 422);
        }

        $medicine = DB::table('pharmacy_medicines')
            ->where('pharmacy_id', $pharmacyId)
            ->where('barcode', trim($validator->validated()['barcode']))
            ->first();
        if ($medicine !== null) {
            unset($medicine->low_stock_notified_at, $medicine->low_stock_notification_id);
        }

        return $medicine === null
            ? response()->json(['message' => 'Medicine not found.'], 404)
            : response()->json(['data' => $medicine]);
    }

    public function update(Request $request, int $pharmacyId, int $medicineId, InventoryNotificationService $notifications): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        $pharmacy = $this->permittedPharmacy($actor, $pharmacyId, 'medicines.edit');
        if ($pharmacy === null) {
            return response()->json(['message' => 'Pharmacy not found.'], 404);
        }
        if ($pharmacy->status !== 'active') {
            return response()->json(['message' => 'Inventory is available after the pharmacy is approved.'], 409);
        }

        $validator = Validator::make($request->all(), [
            'name' => ['sometimes', 'required', 'string', 'max:160'],
            'generic_name' => ['sometimes', 'nullable', 'string', 'max:160'],
            'barcode' => [
                'sometimes', 'required', 'string', 'max:64',
                Rule::unique('pharmacy_medicines', 'barcode')
                    ->where(fn ($query) => $query->where('pharmacy_id', $pharmacyId))
                    ->ignore($medicineId),
            ],
            'batch_number' => ['sometimes', 'nullable', 'string', 'max:80'],
            'quantity' => ['sometimes', 'required', 'integer', 'min:0', 'max:10000000'],
            'minimum_stock' => ['sometimes', 'required', 'integer', 'min:1', 'max:10000000'],
            'unit' => ['sometimes', 'required', Rule::in(self::UNITS)],
            'expiration_date' => ['sometimes', 'required', 'date'],
            'purchase_price' => ['sometimes', 'required', 'numeric', 'min:0.01', 'max:99999999.99'],
            'selling_price' => ['sometimes', 'required', 'numeric', 'min:0.01', 'max:99999999.99'],
            'supplier' => ['sometimes', 'nullable', 'string', 'max:160'],
            'requires_prescription' => ['sometimes', 'boolean'],
            // Optimistic-lock token: the updated_at value the client last saw.
            'updated_at' => ['required', 'string', 'max:40'],
        ]);
        if ($validator->fails()) {
            return response()->json(['message' => 'The given data was invalid.', 'errors' => $validator->errors()], 422);
        }

        $data = $validator->validated();
        $seenVersion = $data['updated_at'];
        unset($data['updated_at']);
        $changes = array_intersect_key($data, array_flip(self::EDITABLE_FIELDS));
        foreach (['name', 'generic_name', 'barcode', 'batch_number', 'supplier'] as $textField) {
            if (array_key_exists($textField, $changes) && $changes[$textField] !== null) {
                $changes[$textField] = trim($changes[$textField]);
            }
        }

        $result = DB::transaction(function () use ($actor, $pharmacyId, $medicineId, $seenVersion, $changes, $notifications): array|string {
            $current = DB::table('pharmacy_medicines')
                ->where('pharmacy_id', $pharmacyId)
                ->where('id', $medicineId)
                ->lockForUpdate()
                ->first();
            if ($current === null) {
                return 'missing';
            }
            if ((string) $current->updated_at !== $seenVersion) {
                return 'conflict';
            }

            $purchase = (float) ($changes['purchase_price'] ?? $current->purchase_price);
            $selling = (float) ($changes['selling_price'] ?? $current->selling_price);
            if ($selling <= $purchase) {
                return 'price';
            }

            $now = now();
            $quantity = (int) ($changes['quantity'] ?? $current->quantity);
            $minimumStock = (int) ($changes['minimum_stock'] ?? $current->minimum_stock);
            $stockTracking = $notifications->syncLowStockAlert($pharmacyId, $current, $quantity, $minimumStock);
            DB::table('pharmacy_medicines')
                ->where('id', $medicineId)
                ->update($changes + $stockTracking + ['updated_at' => $now]);
            DB::table('activity_logs')->insert([
                'actor_id' => $actor->id,
                'pharmacy_id' => $pharmacyId,
                'action' => 'medicine.updated',
                'metadata' => json_encode([
                    'medicine_id' => $medicineId,
                    'fields' => array_keys($changes),
                ], JSON_THROW_ON_ERROR),
                'created_at' => $now,
            ]);

            $medicine = DB::table('pharmacy_medicines')->where('id', $medicineId)->first();
            unset($medicine->low_stock_notified_at, $medicine->low_stock_notification_id);

            return ['medicine' => $medicine];
        });

        return match (true) {
            $result === 'missing' => response()->json(['message' => 'Medicine not found.'], 404),
            $result === 'conflict' => response()->json([
                'message' => 'This medicine was changed by someone else. The latest data has been loaded.',
            ], 409),
            $result === 'price' => response()->json([
                'message' => 'The given data was invalid.',
                'errors' => ['selling_price' => ['The selling price must be greater than the purchase price.']],
            ], 422),
            default => response()->json(['data' => $result['medicine']]),
        };
    }

    public function destroy(Request $request, int $pharmacyId, int $medicineId): JsonResponse
    {
        $actor = $request->attributes->get('apiUser');
        $pharmacy = $this->permittedPharmacy($actor, $pharmacyId, 'medicines.delete');
        if ($pharmacy === null) {
            return response()->json(['message' => 'Pharmacy not found.'], 404);
        }
        if ($pharmacy->status !== 'active') {
            return response()->json(['message' => 'Inventory is available after the pharmacy is approved.'], 409);
        }

        $deleted = DB::transaction(function () use ($actor, $pharmacyId, $medicineId): bool {
            $medicine = DB::table('pharmacy_medicines')
                ->where('pharmacy_id', $pharmacyId)
                ->where('id', $medicineId)
                ->lockForUpdate()
                ->first();
            if ($medicine === null) {
                return false;
            }

            DB::table('pharmacy_medicines')->where('id', $medicineId)->delete();
            DB::table('activity_logs')->insert([
                'actor_id' => $actor->id,
                'pharmacy_id' => $pharmacyId,
                'action' => 'medicine.deleted',
                'metadata' => json_encode([
                    'medicine_id' => $medicineId,
                    'name' => $medicine->name,
                    'barcode' => $medicine->barcode,
                ], JSON_THROW_ON_ERROR),
                'created_at' => now(),
            ]);

            return true;
        });

        return $deleted
            ? response()->json(['message' => 'Medicine deleted.'])
            : response()->json(['message' => 'Medicine not found.'], 404);
    }
}
