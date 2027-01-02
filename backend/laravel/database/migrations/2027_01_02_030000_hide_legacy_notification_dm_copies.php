<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('messages')
            ->whereNull('messages.event')
            ->whereNull('messages.group_id')
            ->whereExists(function (Builder $query): void {
                $query->selectRaw('1')
                    ->from('account_notifications')
                    ->whereColumn('account_notifications.sender_id', 'messages.sender_id')
                    ->whereColumn('account_notifications.recipient_id', 'messages.recipient_id')
                    ->whereColumn('account_notifications.title', 'messages.title')
                    ->whereColumn('account_notifications.body', 'messages.body')
                    ->whereColumn('account_notifications.created_at', 'messages.created_at')
                    ->where(function (Builder $query): void {
                        $query->where('account_notifications.body', 'like', '%نرسل إليك هذا التنبيه من%')
                            ->orWhere('account_notifications.body', 'like', '%This is a message from%');
                    });
            })
            ->update(['event' => 'staff_notification']);
    }

    public function down(): void
    {
        DB::table('messages')->where('event', 'staff_notification')->update(['event' => null]);
    }
};
