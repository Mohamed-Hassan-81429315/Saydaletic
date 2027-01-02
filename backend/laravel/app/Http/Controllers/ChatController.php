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
            ->whereNull('event')->whereNull('read_at')->whereNull('deleted_at')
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
        });

        $contacts = $contacts->concat($this->groups($pharmacy, $me))
            ->sortByDesc(fn ($c) => $c['reaction']['at'] ?? $c['last']['at'] ?? $c['created_at'] ?? '')->values();

        return response()->json(['data' => $contacts, 'can_create_group' => (int) $pharmacy->owner_id === (int) $me->id]);
    }

    public function messages(Request $request, int $peerId): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request, $peerId);
        $after = (int) $request->query('after', 0);
        $before = (int) $request->query('before', 0);

        DB::table('messages')->where('pharmacy_id', $pharmacy->id)->where('sender_id', $peerId)
            ->where('recipient_id', $me->id)->whereNull('event')->whereNull('read_at')->update(['read_at' => now()]);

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
            ->where('sender_id', $me->id)->where('recipient_id', $peerId)->whereNull('event');

        return response()->json(['data' => $rows->map(fn ($m) => $this->format($m, $me->id)),
            'changed' => $changed->map(fn ($m) => $this->format($m, $me->id))->values(),
            'hidden' => $from > 0 ? $this->hidden($me->id)->where('message_id', '>=', $from)->pluck('message_id') : [],
            'reactions' => $this->reactions($this->thread($pharmacy->id, $me->id, $peerId)->select('id'), $me->id),
            'read_up_to' => (int) $mine()->whereNotNull('read_at')->max('id'),
            'delivered_up_to' => $presence?->last_seen_at
                ? (int) $mine()->where('created_at', '<=', $presence->last_seen_at)->max('id') : 0,
        ] + $this->status($presence, $me->id));
    }

    public function createGroup(Request $request): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request);
        abort_if((int) $pharmacy->owner_id !== (int) $me->id, 403, 'Only the pharmacist can create groups.');
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'member_ids' => ['required', 'array', 'min:1'],
            'member_ids.*' => ['integer', 'distinct'],
        ]);
        abort_if($this->members($pharmacy, $me)->whereIn('id', $data['member_ids'])->count() !== count($data['member_ids']),
            422, 'Every member must belong to this pharmacy.');

        $id = DB::transaction(function () use ($data, $me, $pharmacy): int {
            $id = DB::table('chat_groups')->insertGetId(['pharmacy_id' => $pharmacy->id, 'created_by' => $me->id,
                'name' => $data['name'], 'created_at' => now(), 'updated_at' => now()]);
            DB::table('chat_group_members')->insert(array_map(
                fn ($user) => ['group_id' => $id, 'user_id' => $user, 'is_admin' => $user === $me->id], [$me->id, ...$data['member_ids']]));

            return $id;
        });

        // Groups use negative ids in the contact list, so they never clash with user ids.
        return response()->json(['data' => ['id' => -$id]], 201);
    }

    public function groupMessages(Request $request, int $groupId): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request);
        $mine = $this->membership($pharmacy->id, $me->id, $groupId);
        $since = (int) $mine->joined_after_id;
        $after = (int) $request->query('after', 0);
        $before = (int) $request->query('before', 0);
        $from = (int) $request->query('from', 0);
        $thread = fn () => DB::table('messages')->where('pharmacy_id', $pharmacy->id)->where('group_id', $groupId)
            ->where('id', '>', $since);

        $query = $thread()->whereNotIn('id', $this->hidden($me->id));
        $rows = $after > 0
            ? $query->where('id', '>', $after)->orderBy('id')->limit(100)->get()
            : $query->when($before > 0, fn ($q) => $q->where('id', '<', $before))
                ->orderByDesc('id')->limit(50)->get()->reverse()->values();
        $changed = $from > 0 ? $thread()->where('id', '>=', $from)
            ->where(fn ($q) => $q->whereNotNull('edited_at')->orWhereNotNull('deleted_at'))->get() : collect();

        if ($rows->isNotEmpty()) {
            DB::table('chat_group_members')->where('group_id', $groupId)->where('user_id', $me->id)
                ->where('last_read_id', '<', $rows->max('id'))->update(['last_read_id' => $rows->max('id')]);
        }
        $others = DB::table('chat_group_members')->where('group_id', $groupId)->where('user_id', '!=', $me->id);
        $seen = DB::table('chat_presence')->whereIn('user_id', (clone $others)->pluck('user_id'))->pluck('last_seen_at');
        // Ticks turn delivered or read only once every other member has the message.
        $delivered = $seen->count() === (clone $others)->count() && $seen->isNotEmpty()
            ? (int) $thread()->where('sender_id', $me->id)->where('created_at', '<=', $seen->min())->max('id') : 0;

        return response()->json(['data' => $rows->map(fn ($m) => $this->format($m, $me->id)),
            'changed' => $changed->map(fn ($m) => $this->format($m, $me->id))->values(),
            'hidden' => $from > 0 ? $this->hidden($me->id)->where('message_id', '>=', $from)->pluck('message_id') : [],
            'reactions' => $this->reactions($thread()->select('id'), $me->id),
            'am_admin' => (bool) $mine->is_admin,
            'can_send' => $mine->is_admin || ! $mine->only_admins_send,
            'read_up_to' => (int) $others->min('last_read_id'),
            'delivered_up_to' => $delivered,
        ]);
    }

    public function send(Request $request, int $peerId): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request, $peerId);

        return $this->store($request, $me, $pharmacy, ['recipient_id' => $peerId],
            $this->thread($pharmacy->id, $me->id, $peerId));
    }

    public function groupSend(Request $request, int $groupId): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request);
        $mine = $this->membership($pharmacy->id, $me->id, $groupId);
        abort_if($mine->only_admins_send && ! $mine->is_admin, 403, 'Only group admins can send messages.');

        return $this->store($request, $me, $pharmacy, ['group_id' => $groupId],
            DB::table('messages')->where('pharmacy_id', $pharmacy->id)->where('group_id', $groupId)
                ->where('id', '>', $mine->joined_after_id)->whereNull('event'));
    }

    private function store(Request $request, User $me, Pharmacy $pharmacy, array $target, $thread): JsonResponse
    {
        $data = $request->validate([
            'body' => ['required_without:file', 'nullable', 'string', 'max:5000'],
            'reply_to' => ['nullable', 'integer'],
            'file' => ['nullable', 'file', 'max:10240',
                'mimes:jpg,jpeg,png,gif,webp,mp3,m4a,mp4,ogg,oga,webm,weba,wav,pdf,doc,docx,xls,xlsx,txt'],
        ]);
        $body = $data['body'] ?? '';
        $replyTo = isset($data['reply_to']) ? (int) $data['reply_to'] : null;
        abort_if($replyTo !== null && ! $thread->where('id', $replyTo)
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
            'pharmacy_id' => $pharmacy->id, 'sender_id' => $me->id,
            'title' => '', 'body' => $body, 'reply_to_id' => $replyTo, 'created_at' => now(), 'updated_at' => now(),
        ] + $target + $attachment);
        DB::table('chat_presence')->where('user_id', $me->id)->update(['typing_to' => null]);

        return response()->json(['data' => $this->format(DB::table('messages')->find($id), $me->id)], 201);
    }

    public function attachment(Request $request, int $messageId): StreamedResponse
    {
        [$me, $pharmacy] = $this->context($request);
        $m = $this->own($pharmacy->id, $me->id, $messageId);
        abort_if(! $m->attachment_path || ! Storage::disk('local')->exists($m->attachment_path),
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

    /** My groups in this pharmacy, shaped like contacts. */
    private function groups(Pharmacy $pharmacy, User $me)
    {
        // Messages in the group that this member is allowed to see.
        $visible = fn ($q) => $q->from('messages as m')->whereColumn('m.group_id', 'g.id')
            ->whereColumn('m.id', '>', 'gm.joined_after_id')->whereNotIn('m.id', $this->hidden($me->id));
        $rows = DB::table('chat_groups as g')->join('chat_group_members as gm', 'gm.group_id', '=', 'g.id')
            ->where('g.pharmacy_id', $pharmacy->id)->where('gm.user_id', $me->id)
            ->select(['g.id', 'g.name', 'g.created_at'])
            ->selectSub(fn ($q) => $visible($q)->selectRaw('MAX(m.id)'), 'last_id')
            ->selectSub(fn ($q) => $visible($q)->selectRaw('COUNT(*)')->whereColumn('m.id', '>', 'gm.last_read_id')
                ->where('m.sender_id', '!=', $me->id)->whereNull('m.deleted_at')->whereNull('m.event'), 'unread')
            ->get();
        // One query for all last messages and one for all member names, however many groups there are.
        $last = DB::table('messages')->whereIn('id', $rows->pluck('last_id')->filter())->get()->keyBy('id');
        $names = DB::table('chat_group_members as gm')->join('users as u', 'u.id', '=', 'gm.user_id')
            ->whereIn('gm.group_id', $rows->pluck('id'))->get(['gm.group_id', 'u.name'])->groupBy('group_id');

        // The newest reaction from another member to one of my messages, for each group.
        $onMine = fn () => DB::table('message_reactions as r')->join('messages as m', 'm.id', '=', 'r.message_id')
            ->whereIn('m.group_id', $rows->pluck('id'))->where('m.sender_id', $me->id)->where('r.user_id', '!=', $me->id)
            ->whereNull('m.deleted_at')->whereNotIn('m.id', $this->hidden($me->id));
        $newest = $onMine()->groupBy('m.group_id')->selectRaw('m.group_id, MAX(r.updated_at) as newest')
            ->pluck('newest', 'group_id');
        $reactions = $onMine()->leftJoin('users as u', 'u.id', '=', 'r.user_id')->whereIn('r.updated_at', $newest->values())
            ->get(['m.group_id', 'm.id', 'm.body', 'r.emoji', 'r.updated_at', 'r.user_id', 'u.name'])
            ->filter(fn ($r) => $r->updated_at === $newest[$r->group_id])->keyBy('group_id');
        // Like direct chats: shown only while it is newer than the last message.
        $reaction = function (object $g) use ($reactions, $last): ?array {
            $r = $reactions->get($g->id);
            if (! $r || (isset($last[$g->last_id]) && Carbon::parse($r->updated_at)->lt(Carbon::parse($last[$g->last_id]->created_at)))) {
                return null;
            }

            return ['message_id' => (int) $r->id, 'emoji' => $r->emoji, 'body' => $r->body, 'name' => $r->name,
                'user_id' => (int) $r->user_id, 'at' => Carbon::parse($r->updated_at)->toIso8601String()];
        };

        return $rows->map(fn (object $g): array => ['id' => -$g->id, 'reaction' => $reaction($g), 'name' => $g->name, 'role' => 'group',
            'avatar_url' => null, 'members' => collect($names->get($g->id))->pluck('name'),
            'unread' => (int) $g->unread,
            'last' => isset($last[$g->last_id]) ? $this->format($last[$g->last_id], $me->id) : null,
            'created_at' => Carbon::parse($g->created_at)->toIso8601String(),
            'online' => false, 'typing' => false, 'last_seen' => null]);
    }

    protected function membership(int $pharmacyId, int $me, int $groupId): object
    {
        $row = DB::table('chat_groups as g')->join('chat_group_members as gm', 'gm.group_id', '=', 'g.id')
            ->where('g.id', $groupId)->where('g.pharmacy_id', $pharmacyId)->where('gm.user_id', $me)
            ->first(['gm.is_admin', 'gm.joined_after_id', 'g.only_admins_send', 'g.only_admins_edit', 'g.only_admins_add']);
        abort_if($row === null, 404, 'Group not found.');

        return $row;
    }

    /** A message that I sent or received in this pharmacy. */
    private function own(int $pharmacyId, int $me, int $id): object
    {
        $m = DB::table('messages')->where('id', $id)->where('pharmacy_id', $pharmacyId)
            ->where(fn ($q) => $q->where('sender_id', $me)->orWhere('recipient_id', $me)
                ->orWhereExists(fn ($g) => $g->from('chat_group_members as gm')->whereColumn('gm.group_id', 'messages.group_id')
                    ->whereColumn('messages.id', '>', 'gm.joined_after_id')->where('gm.user_id', $me)))
            ->whereNull('event')->first();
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
            ->where('r.user_id', $peer)->whereNull('m.event')->whereNull('m.deleted_at')->whereNotIn('m.id', $this->hidden($me))
            ->orderByDesc('r.updated_at')->first(['m.id', 'm.body', 'r.emoji', 'r.updated_at']);
    }

    /** Reactions grouped by message id. */
    private function reactions($messageIds, int $me): object
    {
        // One joined query, instead of one extra query for every reaction.
        return (object) DB::table('message_reactions as r')->leftJoin('users as u', 'u.id', '=', 'r.user_id')
            ->whereIn('r.message_id', $messageIds)->orderBy('r.updated_at')
            ->get(['r.message_id', 'r.user_id', 'r.emoji', 'u.name'])
            ->groupBy('message_id')
            ->map(fn ($rows) => $rows->map(fn ($r) => ['emoji' => $r->emoji, 'mine' => (int) $r->user_id === $me,
                'name' => $r->name, 'user_id' => (int) $r->user_id])->values())
            ->all();
    }

    public function typing(Request $request, int $peerId): JsonResponse
    {
        [$me] = $this->context($request, $peerId);
        DB::table('chat_presence')->where('user_id', $me->id)->update(['typing_to' => $peerId, 'typing_at' => now()]);

        return response()->json(['data' => true]);
    }

    /** Resolves the pharmacy, enforces the permission, records presence. */
    protected function context(Request $request, ?int $peerId = null): array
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

    protected function members(Pharmacy $pharmacy, User $except)
    {
        return User::query()->whereKeyNot($except->id)->where('is_active', true)
            ->where(fn ($q) => $q->where('id', $pharmacy->owner_id)
                ->orWhereIn('id', DB::table('pharmacy_staff')->select('user_id')->where('pharmacy_id', $pharmacy->id)));
    }

    private function thread(int $pharmacyId, int $a, int $b)
    {
        return DB::table('messages')->where('pharmacy_id', $pharmacyId)
            ->whereNull('event')
            ->where(fn ($q) => $q
                ->where(fn ($x) => $x->where('sender_id', $a)->where('recipient_id', $b))
                ->orWhere(fn ($x) => $x->where('sender_id', $b)->where('recipient_id', $a)));
    }

    private function format(object $m, int $me): array
    {
        $quoted = ($m->reply_to_id ?? null) && $m->deleted_at === null
            ? DB::table('messages')->find($m->reply_to_id) : null;

        $sender = fn ($row) => ($row->group_id ?? null) ? User::query()->whereKey($row->sender_id)->value('name') : null;

        return ['id' => (int) $m->id, 'sender' => $sender($m), 'sender_id' => (int) $m->sender_id, 'event' => $m->event ?? null, 'mine' => (int) $m->sender_id === $me, 'body' => $m->body,
            'deleted' => ($m->deleted_at ?? null) !== null, 'edited' => ($m->edited_at ?? null) !== null,
            'reply' => $quoted ? ['id' => (int) $quoted->id, 'mine' => (int) $quoted->sender_id === $me,
                'body' => $quoted->body, 'deleted' => $quoted->deleted_at !== null,
                'file' => $quoted->attachment_name, 'sender' => $sender($quoted)] : null,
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
