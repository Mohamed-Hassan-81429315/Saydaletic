<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ResolvesManagedPharmacy;
use App\Models\Pharmacy;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class ChatController extends Controller
{
    use ResolvesManagedPharmacy;

    public function contacts(Request $request): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request);
        $users = $this->members($pharmacy, $me)->get(['id', 'name', 'role']);
        $presence = DB::table('chat_presence')->whereIn('user_id', $users->pluck('id'))->get()->keyBy('user_id');
        $unread = DB::table('messages')->where('pharmacy_id', $pharmacy->id)->where('recipient_id', $me->id)
            ->whereNull('read_at')->groupBy('sender_id')->selectRaw('sender_id, COUNT(*) AS total')
            ->pluck('total', 'sender_id');

        $contacts = $users->map(function (User $u) use ($me, $pharmacy, $presence, $unread) {
            $last = $this->thread($pharmacy->id, $me->id, $u->id)->orderByDesc('id')->first();

            return ['id' => $u->id, 'name' => $u->name, 'role' => $u->role,
                'unread' => (int) ($unread[$u->id] ?? 0),
                'last' => $last ? $this->format($last, $me->id) : null,
            ] + $this->status($presence->get($u->id), $me->id);
        })->sortByDesc(fn ($c) => $c['last']['id'] ?? 0)->values();

        return response()->json(['data' => $contacts]);
    }

    public function messages(Request $request, int $peerId): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request, $peerId);
        $after = (int) $request->query('after', 0);
        $before = (int) $request->query('before', 0);

        DB::table('messages')->where('pharmacy_id', $pharmacy->id)->where('sender_id', $peerId)
            ->where('recipient_id', $me->id)->whereNull('read_at')->update(['read_at' => now()]);

        $query = $this->thread($pharmacy->id, $me->id, $peerId);
        $rows = $after > 0
            ? $query->where('id', '>', $after)->orderBy('id')->limit(100)->get()
            : $query->when($before > 0, fn ($q) => $q->where('id', '<', $before))
                ->orderByDesc('id')->limit(50)->get()->reverse()->values();

        $presence = DB::table('chat_presence')->where('user_id', $peerId)->first();
        $mine = fn () => DB::table('messages')->where('pharmacy_id', $pharmacy->id)
            ->where('sender_id', $me->id)->where('recipient_id', $peerId);

        return response()->json(['data' => $rows->map(fn ($m) => $this->format($m, $me->id)),
            'read_up_to' => (int) $mine()->whereNotNull('read_at')->max('id'),
            'delivered_up_to' => $presence?->last_seen_at
                ? (int) $mine()->where('created_at', '<=', $presence->last_seen_at)->max('id') : 0,
        ] + $this->status($presence, $me->id));
    }

    public function send(Request $request, int $peerId): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request, $peerId);
        $body = $request->validate(['body' => ['required', 'string', 'max:5000']])['body'];
        $id = DB::table('messages')->insertGetId([
            'pharmacy_id' => $pharmacy->id, 'sender_id' => $me->id, 'recipient_id' => $peerId,
            'title' => '', 'body' => $body, 'created_at' => now(), 'updated_at' => now(),
        ]);
        DB::table('chat_presence')->where('user_id', $me->id)->update(['typing_to' => null]);

        return response()->json(['data' => $this->format(DB::table('messages')->find($id), $me->id)], 201);
    }

    public function typing(Request $request, int $peerId): JsonResponse
    {
        [$me] = $this->context($request, $peerId);
        DB::table('chat_presence')->where('user_id', $me->id)->update(['typing_to' => $peerId, 'typing_at' => now()]);

        return response()->json(['data' => true]);
    }

    /** Resolves the pharmacy, enforces the permission, records presence. */
    private function context(Request $request, ?int $peerId = null): array
    {
        $me = $request->attributes->get('apiUser');
        $id = (int) $request->query('pharmacy_id', 0);
        if ($me->role === 'staff') {
            $id = (int) DB::table('pharmacy_staff')->where('user_id', $me->id)->value('pharmacy_id');
        } elseif ($id === 0) {
            $id = (int) Pharmacy::query()->where('owner_id', $me->id)->value('id');
        }
        $pharmacy = $this->permittedPharmacy($me, $id, 'messages.send');
        abort_if($pharmacy === null, 403, 'You are not allowed to send messages.');
        abort_if($peerId !== null && ! $this->members($pharmacy, $me)->whereKey($peerId)->exists(), 404, 'Contact not found.');
        DB::table('chat_presence')->updateOrInsert(['user_id' => $me->id], ['last_seen_at' => now()]);

        return [$me, $pharmacy];
    }

    private function members(Pharmacy $pharmacy, User $except)
    {
        return User::query()->whereKeyNot($except->id)->where('is_active', true)
            ->where(fn ($q) => $q->where('id', $pharmacy->owner_id)
                ->orWhereIn('id', DB::table('pharmacy_staff')->select('user_id')->where('pharmacy_id', $pharmacy->id)));
    }

    private function thread(int $pharmacyId, int $a, int $b)
    {
        return DB::table('messages')->where('pharmacy_id', $pharmacyId)
            ->where(fn ($q) => $q
                ->where(fn ($x) => $x->where('sender_id', $a)->where('recipient_id', $b))
                ->orWhere(fn ($x) => $x->where('sender_id', $b)->where('recipient_id', $a)));
    }

    private function format(object $m, int $me): array
    {
        return ['id' => (int) $m->id, 'mine' => (int) $m->sender_id === $me, 'body' => $m->body,
            'read' => $m->read_at !== null, 'at' => Carbon::parse($m->created_at)->toIso8601String()];
    }

    private function status(?object $p, int $me): array
    {
        $seen = $p?->last_seen_at ? Carbon::parse($p->last_seen_at) : null;

        return ['online' => $seen !== null && $seen->gt(now()->subSeconds(20)),
            'last_seen' => $seen?->toIso8601String(),
            'typing' => $p !== null && (int) $p->typing_to === $me && $p->typing_at
                && Carbon::parse($p->typing_at)->gt(now()->subSeconds(5))];
    }
}
