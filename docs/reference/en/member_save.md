# member_save

[Tools reference](README.md) / [Space](space.md)

**Invite someone or change a role**

Invite someone to the space by e-mail, send an invitation again, or change a role. An invitation sends a real e-mail, and whoever accepts can use every asset of the space. Two steps: without confirm, nothing is done. Show the answer, get a clear yes from the user, then call again with its confirm. Each time. Recipe: mcp/guides/team.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `team` |
| Cost | Free |
| Answer | At once |
| Effect | Writes |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Page of the site | Team |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `email` | `string` | no | To invite: the address that the user gave, never a guessed one. With role. Not with member_id nor invitation_id. Its link works 7 days. |
| `member_id` | `string` | no | To change a role: member from member_list. With role. Not with email nor invitation_id. Never the owner, nor the account of this key. |
| `invitation_id` | `string` | no | To send again: invitation from member_list. Not with email, member_id nor role. A new link leaves for 7 days, and the old one stops working. |
| `role` | `"admin" \| "member"` | no | admin manages the name, the members and the invitations of the space. member uses the space. Chosen by the user. With email or member_id. |
| `confirm` | `string` | no | Left out: a preview. To do it: the confirm of the preview that the user accepted, at most 10 minutes old, with the same arguments. Empty: refused. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `saved` | `boolean` | yes | false: a preview, no e-mail was sent and nothing changed. true: it is done. |
| `member` | `object \| null` | yes | Role change: the member, with the role asked for. Null for an invitation. |
| `member.member_id` | `string` | yes |  |
| `member.email` | `string` | yes |  |
| `member.name` | `string \| null` | yes |  |
| `member.role` | `"owner" \| "admin" \| "member"` | yes | owner: one per space, it pays for it. admin: manages the name, the members and the invitations. member: uses the space. |
| `invitation` | `object \| null` | yes | Invitation made or sent again. Once saved is true, its invitation_id and expires_at are never null. Null for a role change. |
| `invitation.invitation_id` | `string \| null` | yes | Null in the preview of a new invitation only: it does not exist yet. Send back the same email and role, with confirm. |
| `invitation.email` | `string` | yes |  |
| `invitation.role` | `"admin" \| "member"` | yes | Role that the person gets when they accept. |
| `invitation.status` | `"pending" \| "expired"` | yes | expired: its link no longer works. member_save with invitation_id sends a new one. |
| `invitation.expires_at` | `string \| null` | yes | Null in the preview of a new invitation only: its 7 days start when it is sent. Else when its link stops working (ISO 8601). |
| `previous_role` | `string \| null` | yes | Role change: the role before, to say "from member to admin". Null otherwise. |
| `confirm` | `string \| null` | yes | Preview: what to send back to do exactly this. Null once it is done. |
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
| `workspace.invitation_open` | An invitation is already open for this address: no second one was made. Read its invitation_id with member_list. To send its e-mail again, call member_save with invitation_id; to change its role, cancel it with member_delete, then invite again. |
| `workspace.already_member` | This address is already a member of the space: no invitation was sent. To change the role, read member_id with member_list, then call member_save with member_id and role. |
| `workspace.invitation_mail_failed` | The e-mail could not be sent, and the invitation is kept: the person has received no link. Tell the user. Later, read its invitation_id with member_list and send it again with member_save, after a new yes. |
| `workspace.owner_locked` | Nothing was changed: the owner of a space keeps its role and cannot be removed. Giving the space to another member is done by the owner alone, on the site: https://gripforge.ai/account/team/. An agent never does it. |
| `workspace.member_self` | Nothing was changed: an agent does not change the role of the account of its own key, nor make it leave the space, since the key would stop working. The user does it on the site: https://gripforge.ai/account/team/. |
| `workspace.team_changed` | This call changed nothing: the confirm is older than 10 minutes, was already used, or the team or the arguments are no longer what the user accepted. Read the team with member_list: the change may be done already. If not, call again without confirm, show the new preview to the user, and get a new clear yes. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project, a game or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, game_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### Preview: what inviting this address would do

Call:

```json
{
  "name": "member_save",
  "arguments": {
    "email": "$fixture.guestEmail",
    "role": "member"
  }
}
```

Result:

```json
{
  "saved": false,
  "member": null,
  "invitation": {
    "invitation_id": null,
    "email": "$fixture.guestEmail",
    "role": "member",
    "status": "pending",
    "expires_at": null
  },
  "previous_role": null,
  "confirm": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Invite, once the user has said yes to that preview

Call:

```json
{
  "name": "member_save",
  "arguments": {
    "email": "$fixture.guestEmail",
    "role": "member",
    "confirm": "$fixture.inviteConfirm"
  }
}
```

Result:

```json
{
  "saved": true,
  "member": null,
  "invitation": {
    "invitation_id": "$any",
    "email": "$fixture.guestEmail",
    "role": "member",
    "status": "pending",
    "expires_at": "$any"
  },
  "previous_role": null,
  "confirm": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Preview: a member would become admin

Call:

```json
{
  "name": "member_save",
  "arguments": {
    "member_id": "$fixture.member",
    "role": "admin"
  }
}
```

Result:

```json
{
  "saved": false,
  "member": {
    "member_id": "$fixture.member",
    "email": "$any",
    "name": "$any",
    "role": "admin"
  },
  "invitation": null,
  "previous_role": "member",
  "confirm": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Send an invitation again, once the user has said yes

Call:

```json
{
  "name": "member_save",
  "arguments": {
    "invitation_id": "$fixture.invitation",
    "confirm": "$fixture.resendConfirm"
  }
}
```

Result:

```json
{
  "saved": true,
  "member": null,
  "invitation": {
    "invitation_id": "$fixture.invitation",
    "email": "$any",
    "role": "member",
    "status": "pending",
    "expires_at": "$any"
  },
  "previous_role": null,
  "confirm": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
