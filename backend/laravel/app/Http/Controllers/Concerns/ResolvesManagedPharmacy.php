<?php

namespace App\Http\Controllers\Concerns;

use App\Models\Pharmacy;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Single source of truth for "which pharmacy may this actor manage?".
 *
 * Platform owners may manage any pharmacy; pharmacists only the ones they own.
 * Staff never manage a pharmacy; they only get what permittedPharmacy() allows.
 */
trait ResolvesManagedPharmacy
{
    private function managedPharmacy(User $actor, int $pharmacyId): ?Pharmacy
    {
        $query = Pharmacy::query()->whereKey($pharmacyId);
        if ($actor->role !== 'owner') {
            if ($actor->role !== 'pharmacist') {
                return null;
            }
            $query->where('owner_id', $actor->id);
        }

        return $query->first();
    }

    /** Managers, or staff of this active pharmacy who were granted $permission. */
    private function permittedPharmacy(User $actor, int $pharmacyId, string $permission): ?Pharmacy
    {
        if ($actor->role !== 'staff') {
            return $this->managedPharmacy($actor, $pharmacyId);
        }

        $granted = DB::table('pharmacy_staff')
            ->join('staff_permissions', 'staff_permissions.user_id', '=', 'pharmacy_staff.user_id')
            ->where('pharmacy_staff.pharmacy_id', $pharmacyId)
            ->where('pharmacy_staff.user_id', $actor->id)
            ->where('staff_permissions.permission', $permission)
            ->exists();

        return $granted ? Pharmacy::query()->whereKey($pharmacyId)->where('status', 'active')->first() : null;
    }
}
