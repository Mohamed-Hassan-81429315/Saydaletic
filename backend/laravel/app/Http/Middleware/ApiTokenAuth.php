<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Services\StaffAttendanceService;
use Carbon\CarbonImmutable;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class ApiTokenAuth
{
    public function __construct(private StaffAttendanceService $staffAttendance)
    {
    }

    public function handle(Request $request, Closure $next): Response
    {
        $plainTextToken = $request->bearerToken();

        if (! $plainTextToken) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $token = DB::table('api_tokens')
            ->where('token_hash', hash('sha256', $plainTextToken))
            ->where('expires_at', '>', now())
            ->first();

        if (! $token) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $user = User::find($token->user_id);
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $now = CarbonImmutable::now('UTC');
        if (! $this->staffAttendance->touchOrStart($user, $token, $now)) {
            DB::table('api_tokens')->where('id', $token->id)->delete();

            return response()->json([
                'message' => 'Your staff attendance session expired after inactivity. Please sign in again.',
            ], 401);
        }

        DB::table('api_tokens')->where('id', $token->id)->update(['last_used_at' => $now]);
        $request->attributes->set('apiUser', $user);
        $request->attributes->set('apiTokenId', $token->id);

        return $next($request);
    }
}
