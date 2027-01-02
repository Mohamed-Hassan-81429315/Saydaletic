<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ResolvesManagedPharmacy;
use App\Services\StaffLateDeductionService;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class PharmacyDashboardReportsController extends Controller
{
    use ResolvesManagedPharmacy;

    public function __construct(private readonly StaffLateDeductionService $lateDeductions) {}

    public function index(Request $request, int $pharmacyId): JsonResponse
    {
        $pharmacy = $this->managedPharmacy($request->attributes->get('apiUser'), $pharmacyId);
        abort_if($pharmacy === null, 404, 'Pharmacy not found.');

        $filters = Validator::make($request->query(), [
            'period' => ['required', 'in:today,month,custom'],
            'from' => ['required_if:period,custom', 'nullable', 'date_format:Y-m-d'],
            'to' => ['required_if:period,custom', 'nullable', 'date_format:Y-m-d'],
            'timezone' => ['sometimes', 'timezone'],
            'payment_method' => ['nullable', 'in:cash,card'],
            'view' => ['sometimes', 'in:sales,restored'],
            'page' => ['sometimes', 'integer', 'min:1'],
            'expiry_months' => ['sometimes', 'integer', 'between:1,24'],
            'expiry_page' => ['sometimes', 'integer', 'min:1'],
        ])->validate();

        $timezone = DB::table('pharmacy_attendance_settings')
            ->where('pharmacy_id', $pharmacyId)
            ->value('timezone') ?: config('app.timezone', 'UTC');
        $now = CarbonImmutable::now($timezone);
        $period = $filters['period'];
        $rangeStart = match ($period) {
            'today' => $now->startOfDay(),
            'month' => $now->startOfMonth()->startOfDay(),
            default => CarbonImmutable::createFromFormat('!Y-m-d', $filters['from'], $timezone),
        };
        $rangeEnd = match ($period) {
            'today' => $now,
            'month' => $now,
            default => CarbonImmutable::createFromFormat('!Y-m-d', $filters['to'], $timezone)->endOfDay()->min($now),
        };

        if ($rangeStart->greaterThan($rangeEnd) || $rangeEnd->greaterThan($now)) {
            return response()->json([
                'message' => 'The selected date range is invalid.',
                'errors' => ['from' => ['Choose a valid date range ending today or earlier.']],
            ], 422);
        }

        $todayStart = $now->startOfDay();
        $monthStart = $now->startOfMonth()->startOfDay();
        $store = [
            'today' => $this->salesTotals($pharmacyId, $todayStart->utc(), $now->utc()),
            'month' => $this->salesTotals($pharmacyId, $monthStart->utc(), $now->utc()),
            'selected' => $this->salesTotals($pharmacyId, $rangeStart->utc(), $rangeEnd->utc()),
        ];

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
            ]);

        $invoiceView = $filters['view'] ?? 'sales';
        $invoiceQuery = DB::table('sales')
            ->where('pharmacy_id', $pharmacyId)
            ->where('created_at', '>=', $rangeStart->utc())
            ->where('created_at', '<=', $rangeEnd->utc());
        if ($invoiceView === 'restored') {
            $invoiceQuery->whereNotNull('refunded_at');
        } else {
            $invoiceQuery->whereNull('refunded_at');
        }
        if (isset($filters['payment_method'])) {
            $invoiceQuery->where('payment_method', $filters['payment_method']);
        }
        $invoiceTotal = (clone $invoiceQuery)->count();
        $invoicePage = min((int) ($filters['page'] ?? 1), max(1, (int) ceil($invoiceTotal / 25)));
        $invoices = $invoiceQuery
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->forPage($invoicePage, 25)
            ->get([
                'id',
                'cashier_id',
                'cashier_name',
                'cashier_role',
                'payment_method',
                'subtotal',
                'discount',
                'total',
                'created_at',
                'refunded_at',
                'restored_by_name',
            ]);

        $staffRevenue = DB::table('sales')
            ->leftJoin('users as cashiers', 'cashiers.id', '=', 'sales.cashier_id')
            ->where('sales.pharmacy_id', $pharmacyId)
            ->whereNull('sales.refunded_at')
            ->where('sales.created_at', '>=', $rangeStart->utc())
            ->where('sales.created_at', '<=', $rangeEnd->utc())
            ->whereNotNull('sales.cashier_id')
            ->where(static function ($query): void {
                $query->where('sales.cashier_role', 'staff')
                    ->orWhere('cashiers.role', 'staff');
            })
            ->groupBy('sales.cashier_id')
            ->select('sales.cashier_id')
            ->selectRaw('MAX(sales.cashier_name) as cashier_name, SUM(sales.total) as revenue, COUNT(*) as invoice_count')
            ->get()
            ->keyBy('cashier_id');
        $revenueRows = $staff->map(static function (object $member) use ($staffRevenue): array {
            $summary = $staffRevenue->get($member->id);

            return [
                'staff_id' => (int) $member->id,
                'name' => (string) $member->name,
                'revenue' => (float) ($summary->revenue ?? 0),
                'invoice_count' => (int) ($summary->invoice_count ?? 0),
            ];
        })->sortByDesc('revenue')->values();

        $deductionRows = DB::table('staff_late_deductions')
            ->where('pharmacy_id', $pharmacyId)
            ->whereDate('attendance_date', '>=', $rangeStart->toDateString())
            ->whereDate('attendance_date', '<=', $rangeEnd->toDateString())
            ->groupBy('user_id')
            ->select('user_id')
            ->selectRaw('SUM(amount) as total_amount, COUNT(*) as late_shifts')
            ->get()
            ->keyBy('user_id');
        $staffDeductions = $staff->map(static function (object $member) use ($deductionRows): array {
            $summary = $deductionRows->get($member->id);

            return [
                'staff_id' => (int) $member->id,
                'name' => (string) $member->name,
                'amount' => (float) ($summary->total_amount ?? 0),
                'late_shifts' => (int) ($summary->late_shifts ?? 0),
            ];
        })->sortByDesc('amount')->values();

        $expiryMonths = (int) ($filters['expiry_months'] ?? 3);
        $expiryEnd = $todayStart->addMonthsNoOverflow($expiryMonths);
        $expiryQuery = DB::table('pharmacy_medicines')
            ->where('pharmacy_id', $pharmacyId)
            ->where('quantity', '>', 0)
            ->whereNotNull('expiration_date')
            ->whereDate('expiration_date', '>=', $todayStart->toDateString())
            ->whereDate('expiration_date', '<=', $expiryEnd->toDateString())
            ->orderBy('expiration_date')
            ->orderBy('name');
        $expiryTotal = (clone $expiryQuery)->count();
        $expiryPage = min((int) ($filters['expiry_page'] ?? 1), max(1, (int) ceil($expiryTotal / 25)));
        $expiringMedicines = $expiryQuery
            ->forPage($expiryPage, 25)
            ->get(['id', 'name', 'batch_number', 'barcode', 'quantity', 'expiration_date'])
            ->map(static function (object $medicine) use ($todayStart): array {
                $expiryDate = CarbonImmutable::parse($medicine->expiration_date, $todayStart->getTimezone());

                return [
                    'id' => (int) $medicine->id,
                    'name' => (string) $medicine->name,
                    'batch_number' => $medicine->batch_number,
                    'barcode' => $medicine->barcode,
                    'quantity' => (int) $medicine->quantity,
                    'expiration_date' => $expiryDate->toDateString(),
                    'days_until_expiry' => (int) $todayStart->diffInDays($expiryDate),
                ];
            })
            ->values();

        $timetable = $this->timetable($pharmacyId, $staff);

        return response()->json([
            'period' => [
                'type' => $period,
                'from' => $rangeStart->toDateString(),
                'to' => $rangeEnd->toDateString(),
                'timezone' => $timezone,
            ],
            'store' => $store,
            'invoices' => [
                'view' => $invoiceView,
                'rows' => $invoices,
                'pagination' => [
                    'page' => $invoicePage,
                    'per_page' => 25,
                    'total' => $invoiceTotal,
                    'last_page' => max(1, (int) ceil($invoiceTotal / 25)),
                ],
            ],
            'staff_revenue' => $revenueRows,
            'staff_deductions' => $staffDeductions,
            'timetable' => $timetable,
            'expiring_medicines' => [
                'months' => $expiryMonths,
                'through' => $expiryEnd->toDateString(),
                'rows' => $expiringMedicines,
                'pagination' => [
                    'page' => $expiryPage,
                    'per_page' => 25,
                    'total' => $expiryTotal,
                    'last_page' => max(1, (int) ceil($expiryTotal / 25)),
                ],
            ],
        ]);
    }

    private function salesTotals(int $pharmacyId, CarbonImmutable $from, CarbonImmutable $through): array
    {
        $query = DB::table('sales')
            ->where('pharmacy_id', $pharmacyId)
            ->whereNull('refunded_at')
            ->where('created_at', '>=', $from)
            ->where('created_at', '<=', $through);

        return [
            'amount' => (float) (clone $query)->sum('total'),
            'invoice_count' => (int) (clone $query)->count(),
        ];
    }

    private function timetable(int $pharmacyId, $staff): array
    {
        $settings = DB::table('pharmacy_attendance_settings')
            ->where('pharmacy_id', $pharmacyId)
            ->first(['grace_minutes', 'timezone']);
        $timezone = $settings->timezone ?? config('app.timezone', 'UTC');
        $graceMinutes = (int) ($settings->grace_minutes ?? 10);
        $now = CarbonImmutable::now($timezone);
        $todayStart = $now->startOfDay();
        $firstLogins = DB::table('staff_attendance_sessions')
            ->where('pharmacy_id', $pharmacyId)
            ->where('started_at', '>=', $todayStart->utc())
            ->where('started_at', '<', $todayStart->addDay()->utc())
            ->groupBy('user_id')
            ->select('user_id')
            ->selectRaw('MIN(started_at) as first_started_at')
            ->get()
            ->keyBy('user_id');
        $deductions = DB::table('staff_late_deductions')
            ->where('pharmacy_id', $pharmacyId)
            ->whereDate('attendance_date', $todayStart->toDateString())
            ->get()
            ->keyBy('user_id');

        $rows = $staff->map(function (object $member) use ($firstLogins, $deductions, $graceMinutes, $pharmacyId, $todayStart, $timezone): array {
            $schedule = json_decode((string) ($member->weekly_schedule ?? '[]'), true, 512, JSON_THROW_ON_ERROR);
            $shift = collect($schedule)->first(
                static fn (array $entry): bool => (int) ($entry['day_of_week'] ?? -1) === $todayStart->dayOfWeek,
            );
            $login = $firstLogins->get($member->id);
            $recorded = $deductions->get($member->id);
            $status = 'not_scheduled';
            $lateMinutes = null;
            $estimatedAmount = 0.0;
            $actualStart = null;
            if ($shift !== null) {
                $status = 'not_logged_in';
                if ($login !== null) {
                    $actual = CarbonImmutable::parse($login->first_started_at, 'UTC')->setTimezone($timezone);
                    $actualStart = $actual->toIso8601String();
                    $scheduled = CarbonImmutable::parse(
                        $todayStart->toDateString().' '.$shift['start_time'],
                        $timezone,
                    );
                    if ($actual->greaterThan($scheduled->addMinutes($graceMinutes))) {
                        $status = 'late';
                        $lateMinutes = (int) ceil($scheduled->diffInSeconds($actual) / 60);
                        if ($recorded === null) {
                            $this->lateDeductions->recordForStart(
                                $pharmacyId,
                                (int) $member->id,
                                CarbonImmutable::parse($login->first_started_at, 'UTC'),
                            );
                            $recorded = DB::table('staff_late_deductions')
                                ->where('pharmacy_id', $pharmacyId)
                                ->where('user_id', $member->id)
                                ->whereDate('attendance_date', $todayStart->toDateString())
                                ->first();
                        }
                        $estimatedAmount = (float) ($recorded->amount ?? 0);
                    } else {
                        $status = 'on_time';
                    }
                }
            }

            return [
                'staff_id' => (int) $member->id,
                'name' => (string) $member->name,
                'scheduled_start' => $shift['start_time'] ?? null,
                'actual_start' => $actualStart,
                'status' => $status,
                'late_minutes' => $lateMinutes,
                'estimated_deduction' => $estimatedAmount,
                'deduction_recorded' => $recorded !== null,
                'configured_deduction' => (float) $member->late_deduction_amount,
            ];
        })->values();

        return [
            'date' => $todayStart->toDateString(),
            'timezone' => $timezone,
            'grace_minutes' => $graceMinutes,
            'staff' => $rows,
        ];
    }
}
