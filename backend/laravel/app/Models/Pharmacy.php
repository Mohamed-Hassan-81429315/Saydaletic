<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Pharmacy extends Model
{
    protected $fillable = [
        'owner_id',
        'name',
        'brand_image_path',
        'country_code',
        'state',
        'city',
        'phone',
        'license_number',
        'license_expires_at',
        'plan',
        'status',
        'employees',
        'orders_this_month',
        'rating',
    ];

    protected function casts(): array
    {
        return [
            'license_expires_at' => 'date:Y-m-d',
            'rating' => 'decimal:2',
        ];
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }
}
