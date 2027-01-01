<?php

namespace App\Support;

final class StaffPermission
{
    public const ALL = ['medicines.view', 'medicines.add', 'medicines.edit', 'medicines.delete', 'messages.send', 'pos.sell', 'pos.discount', 'sales.view', 'sales.refund', 'prescription.dispense'];
}
