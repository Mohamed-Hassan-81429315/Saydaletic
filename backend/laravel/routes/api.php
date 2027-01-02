<?php

use App\Http\Controllers\ApiController;
use App\Http\Controllers\HomeDemoNarrationController;
use App\Http\Controllers\MedicineController;
use App\Http\Controllers\PharmacyDashboardReportsController;
use App\Http\Controllers\StaffPermissionController;
use App\Http\Controllers\StaffAttendancePolicyController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/health', [ApiController::class, 'health']);
    Route::get('/home-demo/narration/{scene}', HomeDemoNarrationController::class)
        ->where('scene', '[0-5]')
        ->middleware('throttle:30,1');
    Route::post('/contact', [ApiController::class, 'submitContact'])->middleware('throttle:5,1');
    Route::post('/auth/register', [ApiController::class, 'register'])->middleware('throttle:10,1');
    Route::post('/auth/login', [ApiController::class, 'login'])->middleware('throttle:10,1');
    Route::post('/auth/platform-login', [ApiController::class, 'platformLogin'])->middleware('throttle:10,1');
    Route::post('/auth/staff/qr', [ApiController::class, 'staffQrLogin'])->middleware('throttle:10,1');
    Route::post('/auth/forgot-password', [ApiController::class, 'sendPasswordResetCode'])->middleware('throttle:5,1');
    Route::post('/auth/reset-password', [ApiController::class, 'resetPassword'])->middleware('throttle:10,1');

    Route::middleware('api.token')->group(function (): void {
        Route::post('/auth/logout', [ApiController::class, 'logout']);
        Route::middleware('throttle:600,1,chat')->group(function (): void {
            Route::post('/chat/groups', [\App\Http\Controllers\ChatController::class, 'createGroup']);
            Route::get('/chat/groups/{groupId}/messages', [\App\Http\Controllers\ChatController::class, 'groupMessages'])->whereNumber('groupId');
            Route::post('/chat/groups/{groupId}/messages', [\App\Http\Controllers\ChatController::class, 'groupSend'])->whereNumber('groupId');
            Route::get('/chat/groups/{groupId}', [\App\Http\Controllers\GroupController::class, 'show'])->whereNumber(['groupId', 'userId']);
            Route::patch('/chat/groups/{groupId}', [\App\Http\Controllers\GroupController::class, 'update'])->whereNumber(['groupId', 'userId']);
            Route::post('/chat/groups/{groupId}/members', [\App\Http\Controllers\GroupController::class, 'addMembers'])->whereNumber(['groupId', 'userId']);
            Route::delete('/chat/groups/{groupId}/members/{userId}', [\App\Http\Controllers\GroupController::class, 'removeMember'])->whereNumber(['groupId', 'userId']);
            Route::post('/chat/groups/{groupId}/members/{userId}/admin', [\App\Http\Controllers\GroupController::class, 'setAdmin'])->whereNumber(['groupId', 'userId']);
            Route::get('/chat/contacts', [\App\Http\Controllers\ChatController::class, 'contacts']);
            Route::get('/chat/{peerId}/messages', [\App\Http\Controllers\ChatController::class, 'messages'])->whereNumber('peerId');
            Route::post('/chat/{peerId}/messages', [\App\Http\Controllers\ChatController::class, 'send'])->whereNumber('peerId');
            Route::get('/chat/attachments/{messageId}', [\App\Http\Controllers\ChatController::class, 'attachment'])->whereNumber('messageId');
            Route::post('/chat/messages/{messageId}/reaction', [\App\Http\Controllers\ChatController::class, 'react'])->whereNumber('messageId');
            Route::post('/chat/messages/{messageId}/edit', [\App\Http\Controllers\ChatController::class, 'edit'])->whereNumber('messageId');
            Route::post('/chat/messages/{messageId}/delete', [\App\Http\Controllers\ChatController::class, 'destroy'])->whereNumber('messageId');
            Route::post('/chat/{peerId}/typing', [\App\Http\Controllers\ChatController::class, 'typing'])->whereNumber('peerId');
        });
        Route::post('/attendance/heartbeat', [ApiController::class, 'staffAttendanceHeartbeat']);
        Route::get('/attendance/me', [ApiController::class, 'ownStaffAttendance']);
        Route::get('/me', [ApiController::class, 'me']);
        Route::get('/me/images', [\App\Http\Controllers\PharmoraImageController::class, 'show']);
        Route::post('/me/avatar', [\App\Http\Controllers\PharmoraImageController::class, 'avatar']);
        Route::post('/pharmacies/{pharmacyId}/brand-image', [\App\Http\Controllers\PharmoraImageController::class, 'brand']);
        Route::delete('/me/avatar', [\App\Http\Controllers\PharmoraImageController::class, 'removeAvatar']);
        Route::delete('/pharmacies/{pharmacyId}/brand-image', [\App\Http\Controllers\PharmoraImageController::class, 'removeBrand']);
        Route::get('/notifications', [ApiController::class, 'accountNotifications']);
        Route::patch('/notifications/{notificationId}/read', [ApiController::class, 'markAccountNotificationRead'])
            ->whereNumber('notificationId');
        Route::post('/notifications/read-all', [ApiController::class, 'markAllAccountNotificationsRead'])
            ->middleware('throttle:30,1,notifications');
        Route::delete('/notifications', [ApiController::class, 'deleteAccountNotifications']);
        Route::get('/notifications/stats', [ApiController::class, 'accountNotificationStats']);
        Route::get('/pharmacies', [ApiController::class, 'pharmacies']);
        Route::get('/pharmacies/{pharmacyId}', [ApiController::class, 'pharmacy'])
            ->whereNumber('pharmacyId');
        Route::get('/pharmacies/{pharmacyId}/dashboard', [ApiController::class, 'pharmacyDashboard'])
            ->whereNumber('pharmacyId');
        Route::get('/pharmacies/{pharmacyId}/dashboard/reports', [PharmacyDashboardReportsController::class, 'index'])
            ->whereNumber('pharmacyId');
        Route::get('/pharmacies/{pharmacyId}/inventory', [MedicineController::class, 'index'])
            ->whereNumber('pharmacyId');
        Route::get('/pharmacies/{pharmacyId}/inventory/lookup', [MedicineController::class, 'lookup'])
            ->whereNumber('pharmacyId')
            ->middleware('throttle:600,1,lookup');
        Route::get('/pharmacies/{pharmacyId}/pos/inventory/lookup', [\App\Http\Controllers\SaleController::class, 'lookup'])
            ->whereNumber('pharmacyId')
            ->middleware('throttle:600,1,lookup');
        Route::get('/pharmacies/{pharmacyId}/pos/cart', [\App\Http\Controllers\PosCartController::class, 'show'])
            ->whereNumber('pharmacyId');
        Route::post('/pharmacies/{pharmacyId}/pos/cart/items', [\App\Http\Controllers\PosCartController::class, 'add'])
            ->whereNumber('pharmacyId')
            ->middleware('throttle:600,1');
        Route::patch('/pharmacies/{pharmacyId}/pos/cart/items', [\App\Http\Controllers\PosCartController::class, 'update'])
            ->whereNumber('pharmacyId')
            ->middleware('throttle:600,1');
        Route::delete('/pharmacies/{pharmacyId}/pos/cart/items', [\App\Http\Controllers\PosCartController::class, 'remove'])
            ->whereNumber('pharmacyId')
            ->middleware('throttle:600,1');
        Route::delete('/pharmacies/{pharmacyId}/pos/cart', [\App\Http\Controllers\PosCartController::class, 'clear'])
            ->whereNumber('pharmacyId')
            ->middleware('throttle:60,1');
        Route::post('/pharmacies/{pharmacyId}/pos/cart/heartbeat', [\App\Http\Controllers\PosCartController::class, 'heartbeat'])
            ->whereNumber('pharmacyId')
            ->middleware('throttle:60,1');
        Route::patch('/pharmacies/{pharmacyId}/inventory/{medicineId}', [MedicineController::class, 'update'])
            ->whereNumber('pharmacyId')
            ->whereNumber('medicineId')
            ->middleware('throttle:60,1');
        Route::delete('/pharmacies/{pharmacyId}/inventory/{medicineId}', [MedicineController::class, 'destroy'])
            ->whereNumber('pharmacyId')
            ->whereNumber('medicineId')
            ->middleware('throttle:60,1');
        Route::post('/pharmacies/{pharmacyId}/inventory', [ApiController::class, 'createMedicine'])
            ->whereNumber('pharmacyId');
        Route::post('/pharmacies/{pharmacyId}/inventory/expiration-notifications', [\App\Http\Controllers\InventoryNotificationController::class, 'expiring'])
            ->whereNumber('pharmacyId')
            ->middleware('throttle:10,1');
        Route::controller(\App\Http\Controllers\SaleController::class)->prefix('/pharmacies/{pharmacyId}/sales')->group(function (): void {
            Route::get('/', 'index')->whereNumber('pharmacyId');
            Route::get('/safe', 'safe')->whereNumber('pharmacyId');
            Route::post('/', 'store')->whereNumber('pharmacyId');
            Route::get('/{saleId}', 'show')->whereNumber(['pharmacyId', 'saleId']);
            Route::post('/{saleId}/restore', 'restore')->whereNumber(['pharmacyId', 'saleId']);
            Route::post('/{saleId}/refund', 'refund')->whereNumber(['pharmacyId', 'saleId']);
        });
        Route::get('/pharmacies/{pharmacyId}/staff', [ApiController::class, 'staff'])
            ->whereNumber('pharmacyId');
        Route::get('/pharmacies/{pharmacyId}/attendance', [ApiController::class, 'staffAttendance'])
            ->whereNumber('pharmacyId');
        Route::get('/pharmacies/{pharmacyId}/attendance/settings', [StaffAttendancePolicyController::class, 'show'])
            ->whereNumber('pharmacyId');
        Route::put('/pharmacies/{pharmacyId}/attendance/settings', [StaffAttendancePolicyController::class, 'updateSettings'])
            ->whereNumber('pharmacyId');
        Route::put('/pharmacies/{pharmacyId}/staff/{staffId}/schedule', [StaffAttendancePolicyController::class, 'updateStaffSchedule'])
            ->whereNumber(['pharmacyId', 'staffId']);
        Route::post('/pharmacies/{pharmacyId}/staff', [ApiController::class, 'createStaff'])
            ->whereNumber('pharmacyId');
        Route::get('/pharmacies/{pharmacyId}/activity', [\App\Http\Controllers\PharmacyActivityController::class, 'index'])
            ->whereNumber('pharmacyId');
        Route::get('/me/permissions', [StaffPermissionController::class, 'mine']);
        Route::get('/pharmacies/{pharmacyId}/staff/{staffId}/permissions', [StaffPermissionController::class, 'show'])
            ->whereNumber(['pharmacyId', 'staffId']);
        Route::put('/pharmacies/{pharmacyId}/staff/{staffId}/permissions', [StaffPermissionController::class, 'update'])
            ->whereNumber(['pharmacyId', 'staffId']);
        Route::get('/pharmacies/{pharmacyId}/messages/recipients', [ApiController::class, 'messageRecipients'])
            ->whereNumber('pharmacyId');
        Route::post('/pharmacies/{pharmacyId}/messages', [ApiController::class, 'sendDirectMessage'])
            ->whereNumber('pharmacyId')
            ->middleware('throttle:30,1');
        Route::post('/pharmacies/{pharmacyId}/staff/{staffId}/notifications', [ApiController::class, 'sendStaffNotification'])
            ->whereNumber('pharmacyId')
            ->whereNumber('staffId');
        Route::get('/pharmacies/{pharmacyId}/staff/{staffId}/qr-badge', [ApiController::class, 'showStaffBadge'])
            ->whereNumber('pharmacyId')
            ->whereNumber('staffId');
        Route::post('/pharmacies/{pharmacyId}/staff/{staffId}/qr-badge', [ApiController::class, 'issueStaffBadge'])
            ->whereNumber('pharmacyId')
            ->whereNumber('staffId');
        Route::delete('/pharmacies/{pharmacyId}/staff/{staffId}/qr-badge', [ApiController::class, 'revokeStaffBadge'])
            ->whereNumber('pharmacyId')
            ->whereNumber('staffId');
        Route::delete('/pharmacies/{pharmacyId}/staff/{staffId}', [ApiController::class, 'deleteStaff'])
            ->whereNumber('pharmacyId')
            ->whereNumber('staffId');

        Route::middleware('api.owner')->group(function (): void {
            Route::get('/accounts', [ApiController::class, 'accounts']);
            Route::get('/accounts/notification-stats', [ApiController::class, 'accountNotificationStats']);
            Route::patch('/accounts/{accountId}', [ApiController::class, 'updateAccountStatus'])
                ->whereNumber('accountId');
            Route::post('/accounts/{accountId}/notifications', [ApiController::class, 'sendAccountNotification'])
                ->whereNumber('accountId');
            Route::get('/contact-messages', [ApiController::class, 'contactMessages']);
            Route::patch('/pharmacies/{pharmacyId}/review', [ApiController::class, 'reviewPharmacy'])
                ->whereNumber('pharmacyId');
            Route::get('/dashboard/summary', [ApiController::class, 'summary']);
            Route::get('/activities', [ApiController::class, 'activities']);
        });
    });
});
