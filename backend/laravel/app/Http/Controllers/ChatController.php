<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ResolvesManagedPharmacy;
use App\Models\Pharmacy;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ChatController extends Controller
{
    use ResolvesManagedPharmacy;

    private const EDIT_MINUTES = 15;

    private const DELETE_FOR_EVERYONE_HOURS = 48;

    public function contacts(Request $request): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request);
        $users = $this->members($pharmacy, $me)->get(['id', 'name', 'role']);
        $presence = DB::table('chat_presence')->whereIn('user_id', $users->pluck('id'))->get()->keyBy('user_id');
        $unread = DB::table('messages')->where('pharmacy_id', $pharmacy->id)->where('recipient_id', $me->id)
            ->whereNull('read_at')->whereNull('deleted_at')
            ->whereNotIn('id', $this->hidden($me->id))->groupBy('sender_id')->selectRaw('sender_id, COUNT(*) AS total')
            ->pluck('total', 'sender_id');

        // Personal photos live in pharmora_images (created on first upload, so it may not exist yet).
        $avatars = Schema::hasTable('pharmora_images')
            ? DB::table('pharmora_images')->where('owner_type', 'user')->whereIn('owner_id', $users->pluck('id'))->pluck('path', 'owner_id')
            : collect();

        $contacts = $users->map(function (User $u) use ($me, $pharmacy, $presence, $unread, $avatars) {
            $last = $this->thread($pharmacy->id, $me->id, $u->id)->whereNotIn('id', $this->hidden($me->id))
                ->orderByDesc('id')->first();
            $reaction = $this->latestReaction($pharmacy->id, $me->id, $u->id);
            // Shown only while it is newer than the last message, as in WhatsApp.
            if ($reaction && $last && Carbon::parse($reaction->updated_at)->lt(Carbon::parse($last->created_at))) {
                $reaction = null;
            }

            return ['id' => $u->id, 'name' => $u->name, 'role' => $u->role,
                'avatar_url' => isset($avatars[$u->id]) ? '/storage/'.$avatars[$u->id] : null,
                'unread' => (int) ($unread[$u->id] ?? 0),
                'last' => $last ? $this->format($last, $me->id) : null,
                'reaction' => $reaction ? ['message_id' => (int) $reaction->id, 'emoji' => $reaction->emoji,
                    'body' => $reaction->body, 'at' => Carbon::parse($reaction->updated_at)->toIso8601String()] : null,
            ] + $this->status($presence->get($u->id), $me->id);
        })->sortByDesc(fn ($c) => $c['reaction']['at'] ?? $c['last']['at'] ?? '')->values();

        return response()->json(['data' => $contacts]);
    }

    public function messages(Request $request, int $peerId): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request, $peerId);
        $after = (int) $request->query('after', 0);
        $before = (int) $request->query('before', 0);

        DB::table('messages')->where('pharmacy_id', $pharmacy->id)->where('sender_id', $peerId)
            ->where('recipient_id', $me->id)->whereNull('read_at')->update(['read_at' => now()]);

        $query = $this->thread($pharmacy->id, $me->id, $peerId)->whereNotIn('id', $this->hidden($me->id));
        // Oldest message the client holds, so later edits and deletions reach it.
        $from = (int) $request->query('from', 0);
        $changed = $from > 0
            ? $this->thread($pharmacy->id, $me->id, $peerId)->where('id', '>=', $from)
                ->where(fn ($q) => $q->whereNotNull('edited_at')->orWhereNotNull('deleted_at'))->get()
            : collect();
        $rows = $after > 0
            ? $query->where('id', '>', $after)->orderBy('id')->limit(100)->get()
            : $query->when($before > 0, fn ($q) => $q->where('id', '<', $before))
                ->orderByDesc('id')->limit(50)->get()->reverse()->values();

        $presence = DB::table('chat_presence')->where('user_id', $peerId)->first();
        $mine = fn () => DB::table('messages')->where('pharmacy_id', $pharmacy->id)
            ->where('sender_id', $me->id)->where('recipient_id', $peerId);

        return response()->json(['data' => $rows->map(fn ($m) => $this->format($m, $me->id)),
            'changed' => $changed->map(fn ($m) => $this->format($m, $me->id))->values(),
            'hidden' => $from > 0 ? $this->hidden($me->id)->where('message_id', '>=', $from)->pluck('message_id') : [],
            'reactions' => $this->reactions($this->thread($pharmacy->id, $me->id, $peerId)->select('id'), $me->id),
            'read_up_to' => (int) $mine()->whereNotNull('read_at')->max('id'),
            'delivered_up_to' => $presence?->last_seen_at
                ? (int) $mine()->where('created_at', '<=', $presence->last_seen_at)->max('id') : 0,
        ] + $this->status($presence, $me->id));
    }

    public function send(Request $request, int $peerId): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request, $peerId);
        $data = $request->validate([
            'body' => ['required_without:file', 'nullable', 'string', 'max:5000'],
            'reply_to' => ['nullable', 'integer'],
            'file' => ['nullable', 'file', 'max:10240',
                'mimes:jpg,jpeg,png,gif,webp,mp3,m4a,mp4,ogg,oga,webm,weba,wav,pdf,doc,docx,xls,xlsx,txt'],
        ]);
        $body = $data['body'] ?? '';
        $replyTo = isset($data['reply_to']) ? (int) $data['reply_to'] : null;
        abort_if($replyTo !== null && ! $this->thread($pharmacy->id, $me->id, $peerId)->where('id', $replyTo)
            ->whereNull('deleted_at')->exists(), 422, 'The message you are replying to is not available.');
        $attachment = [];
        if ($file = $request->file('file')) {
            // Private disk and a random stored name; the original name is only a label.
            $path = $file->store("chat/{$pharmacy->id}", 'local');
            abort_if($path === false, 500, 'The file could not be saved.');
            $name = mb_substr($file->getClientOriginalName(), -200);
            // The typed message is the body; without one, the file name is used.
            $body = $body !== '' ? $body : $name;
            $attachment = ['attachment_path' => $path, 'attachment_name' => $name,
                'attachment_type' => $file->getMimeType()];
        }
        $id = DB::table('messages')->insertGetId([
            'pharmacy_id' => $pharmacy->id, 'sender_id' => $me->id, 'recipient_id' => $peerId,
            'title' => '', 'body' => $body, 'reply_to_id' => $replyTo, 'created_at' => now(), 'updated_at' => now(),
        ] + $attachment);
        DB::table('chat_presence')->where('user_id', $me->id)->update(['typing_to' => null]);

        return response()->json(['data' => $this->format(DB::table('messages')->find($id), $me->id)], 201);
    }

    public function attachment(Request $request, int $messageId): StreamedResponse
    {
        [$me, $pharmacy] = $this->context($request);
        $m = DB::table('messages')->where('id', $messageId)->where('pharmacy_id', $pharmacy->id)
            ->where(fn ($q) => $q->where('sender_id', $me->id)->orWhere('recipient_id', $me->id))->first();
        abort_if($m === null || ! $m->attachment_path || ! Storage::disk('local')->exists($m->attachment_path),
            404, 'File not found.');

        return Storage::disk('local')->download($m->attachment_path, $m->attachment_name,
            ['X-Content-Type-Options' => 'nosniff']);
    }

    /** One reaction per person per message; an empty emoji removes it. */
    public function react(Request $request, int $messageId): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request);
        $data = $request->validate([
            'emoji' => ['present', 'nullable', 'string', 'max:16', 'regex:/^[\p{So}\p{Sk}\x{200D}\x{FE0F}]+$/u'],
        ]);
        abort_if($this->own($pharmacy->id, $me->id, $messageId)->deleted_at !== null, 422, 'This message was deleted.');

        $key = ['message_id' => $messageId, 'user_id' => $me->id];
        if (empty($data['emoji'])) {
            DB::table('message_reactions')->where($key)->delete();
        } else {
            DB::table('message_reactions')->updateOrInsert($key, ['emoji' => $data['emoji'], 'updated_at' => now()]);
        }

        $all = $this->reactions([$messageId], $me->id);

        return response()->json(['data' => $all->{$messageId} ?? []]);
    }

    public function edit(Request $request, int $messageId): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request);
        $data = $request->validate(['body' => ['required', 'string', 'max:5000']]);
        $m = $this->own($pharmacy->id, $me->id, $messageId);
        abort_if((int) $m->sender_id !== $me->id, 403, 'You can only edit your own messages.');
        abort_if($m->deleted_at !== null || $m->attachment_path !== null, 422, 'This message cannot be edited.');
        abort_if(Carbon::parse($m->created_at)->lt(now()->subMinutes(self::EDIT_MINUTES)), 422, 'It is too late to edit this message.');
        if ($data['body'] !== $m->body) {
            DB::table('messages')->where('id', $messageId)
                ->update(['body' => $data['body'], 'edited_at' => now(), 'updated_at' => now()]);
        }

        return response()->json(['data' => $this->format(DB::table('messages')->find($messageId), $me->id)]);
    }

    public function destroy(Request $request, int $messageId): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request);
        $data = $request->validate(['for' => ['required', 'in:me,everyone']]);
        $m = $this->own($pharmacy->id, $me->id, $messageId);
        abort_if((int) $m->sender_id !== $me->id, 403, 'You can only delete your own messages.');

        if ($data['for'] === 'me') {
            DB::table('message_hidden')->insertOrIgnore(['message_id' => $messageId, 'user_id' => $me->id]);

            return response()->json(['data' => null]);
        }

        abort_if(Carbon::parse($m->created_at)->lt(now()->subHours(self::DELETE_FOR_EVERYONE_HOURS)), 422,
            'It is too late to delete this message for everyone.');
        DB::table('messages')->where('id', $messageId)->update(['body' => '', 'deleted_at' => now(),
            'updated_at' => now(), 'attachment_path' => null, 'attachment_name' => null, 'attachment_type' => null]);
        DB::table('message_reactions')->where('message_id', $messageId)->delete();
        if ($m->attachment_path) {
            Storage::disk('local')->delete($m->attachment_path);
        }

        return response()->json(['data' => $this->format(DB::table('messages')->find($messageId), $me->id)]);
    }

    /** A message that I sent or received in this pharmacy. */
    private function own(int $pharmacyId, int $me, int $id): object
    {
        $m = DB::table('messages')->where('id', $id)->where('pharmacy_id', $pharmacyId)
            ->where(fn ($q) => $q->where('sender_id', $me)->orWhere('recipient_id', $me))->first();
        abort_if($m === null, 404, 'Message not found.');

        return $m;
    }

    /** Ids of the messages I deleted only for myself. */
    private function hidden(int $me)
    {
        return DB::table('message_hidden')->select('message_id')->where('user_id', $me);
    }

    /** The contact's newest reaction to one of my messages. */
    private function latestReaction(int $pharmacyId, int $me, int $peer): ?object
    {
        return DB::table('message_reactions as r')->join('messages as m', 'm.id', '=', 'r.message_id')
            ->where('m.pharmacy_id', $pharmacyId)->where('m.sender_id', $me)->where('m.recipient_id', $peer)
            ->where('r.user_id', $peer)->whereNull('m.deleted_at')->whereNotIn('m.id', $this->hidden($me))
            ->orderByDesc('r.updated_at')->first(['m.id', 'm.body', 'r.emoji', 'r.updated_at']);
    }

    /** Reactions grouped by message id. */
    private function reactions($messageIds, int $me): object
    {
        return (object) DB::table('message_reactions')->whereIn('message_id', $messageIds)->orderBy('updated_at')->get()
            ->groupBy('message_id')
            ->map(fn ($rows) => $rows->map(fn ($r) => ['emoji' => $r->emoji, 'mine' => (int) $r->user_id === $me])->values())
            ->all();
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
        $quoted = ($m->reply_to_id ?? null) && $m->deleted_at === null
            ? DB::table('messages')->find($m->reply_to_id) : null;

        return ['id' => (int) $m->id, 'mine' => (int) $m->sender_id === $me, 'body' => $m->body,
            'deleted' => ($m->deleted_at ?? null) !== null, 'edited' => ($m->edited_at ?? null) !== null,
            'reply' => $quoted ? ['id' => (int) $quoted->id, 'mine' => (int) $quoted->sender_id === $me,
                'body' => $quoted->body, 'deleted' => $quoted->deleted_at !== null,
                'file' => $quoted->attachment_name] : null,
            'read' => $m->read_at !== null, 'at' => Carbon::parse($m->created_at)->toIso8601String()]
            + ($m->attachment_path ?? null
                ? ['attachment' => ['name' => $m->attachment_name, 'type' => $m->attachment_type]] : []);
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
