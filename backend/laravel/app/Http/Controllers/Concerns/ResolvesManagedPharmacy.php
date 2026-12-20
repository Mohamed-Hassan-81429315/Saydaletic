<?php

namespace App\Http\Controllers\Concerns;

use App\Models\Pharmacy;
use App\Models\User;

/**
 * Single source of truth for "which pharmacy may this actor manage?".
 *
 * Platform owners may manage any pharmacy; pharmacists only the ones they own.
 * Staff accounts never manage a pharmacy through these endpoints.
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
}
