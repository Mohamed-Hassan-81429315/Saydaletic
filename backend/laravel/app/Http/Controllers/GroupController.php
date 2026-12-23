<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class GroupController extends ChatController
{
    public function show(Request $request, int $groupId): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request);
        $mine = $this->membership($pharmacy->id, $me->id, $groupId);
        $group = DB::table('chat_groups')->find($groupId);
        $rows = DB::table('chat_group_members')->where('group_id', $groupId)->get()->keyBy('user_id');

        return response()->json(['data' => [
            'name' => $group->name, 'description' => $group->description,
            'only_admins_send' => (bool) $group->only_admins_send,
            'only_admins_edit' => (bool) $group->only_admins_edit,
            'only_admins_add' => (bool) $group->only_admins_add,
            'am_admin' => (bool) $mine->is_admin,
            'members' => User::query()->whereIn('id', $rows->keys())->get(['id', 'name'])
                ->map(fn ($u) => ['id' => $u->id, 'name' => $u->name, 'me' => $u->id === $me->id,
                    'admin' => (bool) $rows[$u->id]->is_admin]),
        ]]);
    }

    public function update(Request $request, int $groupId): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request);
        $mine = $this->membership($pharmacy->id, $me->id, $groupId);
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:80'],
            'description' => ['sometimes', 'nullable', 'string', 'max:512'],
            'only_admins_send' => ['sometimes', 'boolean'],
            'only_admins_edit' => ['sometimes', 'boolean'],
            'only_admins_add' => ['sometimes', 'boolean'],
        ]);
        $settings = array_intersect_key($data, array_flip(['only_admins_send', 'only_admins_edit', 'only_admins_add']));
        abort_if(! $mine->is_admin && ($settings || $mine->only_admins_edit), 403, 'Only group admins can do this.');
        if (array_key_exists('description', $data)) {
            $data['description'] ??= '';
        }
        if ($data) {
            DB::table('chat_groups')->where('id', $groupId)->update($data + ['updated_at' => now()]);
            $this->log($pharmacy->id, $groupId, $me->id, 'updated', $data['name'] ?? '');
        }

        return $this->show($request, $groupId);
    }

    public function addMembers(Request $request, int $groupId): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request);
        $mine = $this->membership($pharmacy->id, $me->id, $groupId);
        abort_if(! $mine->is_admin && $mine->only_admins_add, 403, 'Only group admins can add members.');
        $data = $request->validate([
            'member_ids' => ['required', 'array', 'min:1'],
            'member_ids.*' => ['integer', 'distinct'],
            'share_history' => ['sometimes', 'boolean'],
        ]);
        $current = DB::table('chat_group_members')->where('group_id', $groupId)->pluck('user_id')->all();
        $ids = array_diff(array_map('intval', $data['member_ids']), $current);
        $users = $this->members($pharmacy, $me)->whereIn('id', $ids)->get(['id', 'name']);
        abort_if($users->count() !== count($ids), 422, 'Every member must belong to this pharmacy.');
        if ($users->isNotEmpty()) {
            $thread = fn () => DB::table('messages')->where('group_id', $groupId);
            $latest = (int) $thread()->max('id');
            // With history shared, the newcomer sees the last 100 messages.
            $after = $request->boolean('share_history')
                ? (int) $thread()->orderByDesc('id')->skip(100)->value('id') : $latest;
            DB::table('chat_group_members')->insert($users->map(fn ($u) => [
                'group_id' => $groupId, 'user_id' => $u->id,
                'joined_after_id' => $after, 'last_read_id' => $latest])->all());
            $this->log($pharmacy->id, $groupId, $me->id, 'added', $users->pluck('name')->join(', '));
        }

        return $this->show($request, $groupId);
    }

    public function removeMember(Request $request, int $groupId, int $userId): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request);
        $mine = $this->membership($pharmacy->id, $me->id, $groupId);
        $leaving = $userId === $me->id;
        abort_if(! $leaving && ! $mine->is_admin, 403, 'Only group admins can remove members.');
        abort_if(! $leaving && (int) DB::table('chat_groups')->where('id', $groupId)->value('created_by') === $userId,
            403, 'The group creator cannot be removed.');

        DB::transaction(function () use ($pharmacy, $me, $groupId, $userId, $leaving): void {
            $members = fn () => DB::table('chat_group_members')->where('group_id', $groupId);
            abort_unless($members()->where('user_id', $userId)->delete(), 404, 'Member not found.');
            $this->log($pharmacy->id, $groupId, $me->id, $leaving ? 'left' : 'removed',
                $leaving ? '' : (string) User::query()->whereKey($userId)->value('name'));
            // A group is never left without an admin.
            if (! $members()->where('is_admin', true)->exists() && ($next = $members()->value('user_id'))) {
                $members()->where('user_id', $next)->update(['is_admin' => true]);
            }
        });

        return response()->json(['data' => true]);
    }

    public function setAdmin(Request $request, int $groupId, int $userId): JsonResponse
    {
        [$me, $pharmacy] = $this->context($request);
        abort_unless($this->membership($pharmacy->id, $me->id, $groupId)->is_admin, 403, 'Only group admins can do this.');
        $admin = (bool) $request->validate(['admin' => ['required', 'boolean']])['admin'];
        $created = (int) DB::table('chat_groups')->where('id', $groupId)->value('created_by');
        abort_if(! $admin && $userId === $created, 403, 'The group creator stays an admin.');
        $member = DB::table('chat_group_members')->where('group_id', $groupId)->where('user_id', $userId);
        abort_unless((clone $member)->exists(), 404, 'Member not found.');
        $member->update(['is_admin' => $admin]);

        return $this->show($request, $groupId);
    }

    /** A grey line in the chat, such as "added" or "left". */
    private function log(int $pharmacyId, int $groupId, int $actor, string $event, string $body): void
    {
        DB::table('messages')->insert(['pharmacy_id' => $pharmacyId, 'group_id' => $groupId, 'sender_id' => $actor,
            'event' => $event, 'title' => '', 'body' => $body, 'created_at' => now(), 'updated_at' => now()]);
    }
}
