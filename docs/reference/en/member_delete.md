# member_delete

[Tools reference](README.md) / [Space](space.md)

**Remove a member or cancel an invitation**

Remove a member from the space of this key: they lose access at once. Or cancel an invitation: its link stops working. Two steps: without confirm, nothing is done and the answer says who would be removed. Show it, get a clear yes from the user, then call again with its confirm. Each time. The owner is never removed. Recipe: mcp/guides/team.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `team` |
| Cost | Free |
| Answer | At once |
| Effect | Deletes or stops something |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Page of the site | Team |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `member_id` | `string` | no | Member to remove, from member_list. Never the owner, nor the account of this key. Not with invitation_id. |
| `invitation_id` | `string` | no | Invitation to cancel, pending or expired, from member_list. Not with member_id. |
| `confirm` | `string` | no | Left out: a preview. To remove: the confirm of the preview that the user accepted, at most 10 minutes old, with the same arguments. Empty: refused. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `deleted` | `boolean` | yes | false: a preview, nothing was removed. true: the member is out of the space, or the invitation is cancelled. |
| `member` | `object \| null` | yes | The member removed, or who would be. Null for an invitation. |
| `member.member_id` | `string` | yes |  |
| `member.email` | `string` | yes |  |
| `member.name` | `string \| null` | yes |  |
| `member.role` | `"owner" \| "admin" \| "member"` | yes | owner: one per space, it pays for it. admin: manages the name, the members and the invitations. member: uses the space. |
| `invitation` | `object \| null` | yes | The invitation cancelled, or that would be. Null for a member. |
| `invitation.invitation_id` | `string` | yes |  |
| `invitation.email` | `string` | yes |  |
| `invitation.role` | `"admin" \| "member"` | yes | Role that the person gets when they accept. |
| `invitation.status` | `"pending" \| "expired"` | yes | expired: its link no longer works. member_save with invitation_id sends a new one. |
| `invitation.expires_at` | `string` | yes | When its link stops working (ISO 8601): 7 days after it was sent. |
| `confirm` | `string \| null` | yes | Preview: what to send back to remove exactly this. Null once it is done. |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `workspace.forbidden` | Nothing was changed: only the owner or an admin of the space manages its team, and another key would change nothing. member_list says it in can_manage. Tell the user to ask one of them. |
| `workspace.member_not_found` | There is no such member in the space of this key. Read member_id with member_list, then call again. |
| `workspace.invitation_not_found` | There is no such invitation in the space of this key. Read invitation_id with member_list, then call again. |
| `workspace.invitation_closed` | This invitation was already accepted or cancelled: nothing was changed. Read member_list: the person may be a member now. To invite again, call member_save with the e-mail address. |
| `workspace.owner_locked` | Nothing was changed: the owner of a space keeps its role and cannot be removed. Giving the space to another member is done by the owner alone, on the site: https://gripforge.ai/account/team/. An agent never does it. |
| `workspace.member_self` | Nothing was changed: an agent does not change the role of the account of its own key, nor make it leave the space, since the key would stop working. The user does it on the site: https://gripforge.ai/account/team/. |
| `workspace.team_changed` | This call changed nothing: the confirm is older than 10 minutes, was already used, or the team or the arguments are no longer what the user accepted. Read the team with member_list: the change may be done already. If not, call again without confirm, show the new preview to the user, and get a new clear yes. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project, a game or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, game_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### Preview: who would be removed from the space

Call:

```json
{
  "name": "member_delete",
  "arguments": {
    "member_id": "$fixture.member"
  }
}
```

Result:

```json
{
  "deleted": false,
  "member": {
    "member_id": "$fixture.member",
    "email": "$any",
    "name": "$any",
    "role": "member"
  },
  "invitation": null,
  "confirm": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Remove the member, once the user has said yes to that preview

Call:

```json
{
  "name": "member_delete",
  "arguments": {
    "member_id": "$fixture.member",
    "confirm": "$fixture.removeConfirm"
  }
}
```

Result:

```json
{
  "deleted": true,
  "member": {
    "member_id": "$fixture.member",
    "email": "$any",
    "name": "$any",
    "role": "member"
  },
  "invitation": null,
  "confirm": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Preview: the invitation that would be cancelled

Call:

```json
{
  "name": "member_delete",
  "arguments": {
    "invitation_id": "$fixture.invitation"
  }
}
```

Result:

```json
{
  "deleted": false,
  "member": null,
  "invitation": {
    "invitation_id": "$fixture.invitation",
    "email": "$any",
    "role": "member",
    "status": "pending",
    "expires_at": "$any"
  },
  "confirm": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
