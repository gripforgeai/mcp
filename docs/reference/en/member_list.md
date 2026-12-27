# member_list

[Tools reference](README.md) / [Space](space.md)

**Read the team of the space**

> **Planned.** This tool is not available yet.

Team of the space of this key: its members with their role, and the invitations still open. can_manage says whether the account of the key may invite, change a role or remove someone. It gives the e-mail addresses of other people: use them only for what the user asks. Changes nothing. The spaces of the user: account_get.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `team` |
| Cost | Free |
| Answer | At once |
| Effect | Reads only |
| Since version | 1.0.0 |
| Page of the site | Team |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `cursor` | `string` | no | next_cursor of the previous page. Leave out for the first one. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `members` | `object[]` | yes | Members of the space, the owner first. A long team comes page by page. |
| `members[].member_id` | `string` | yes |  |
| `members[].email` | `string` | yes |  |
| `members[].name` | `string \| null` | yes |  |
| `members[].role` | `"owner" \| "admin" \| "member"` | yes | owner: one per space, it pays for it. admin: manages the name, the members and the invitations. member: uses the space. |
| `invitations` | `object[]` | yes | Invitations not accepted yet, pending or expired, the latest first: 100 at most, with the first page only. Empty unless can_manage. |
| `invitations[].invitation_id` | `string` | yes |  |
| `invitations[].email` | `string` | yes |  |
| `invitations[].role` | `"admin" \| "member"` | yes | Role that the person gets when they accept. |
| `invitations[].status` | `"pending" \| "expired"` | yes | expired: its link no longer works. member_save with invitation_id sends a new one. |
| `invitations[].expires_at` | `string` | yes | When its link stops working (ISO 8601): 7 days after it was sent. |
| `can_manage` | `boolean` | yes | True when the account of the key is owner or admin of the space: member_save and member_delete can work. |
| `next_cursor` | `string \| null` | yes | Pass it as cursor to read on. Null on the last page. |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |

## Examples

### The members of the space, and one invitation still open

Call:

```json
{
  "name": "member_list",
  "arguments": {}
}
```

Result:

```json
{
  "members": "$any",
  "invitations": [
    {
      "invitation_id": "$fixture.invitation",
      "email": "$any",
      "role": "member",
      "status": "pending",
      "expires_at": "$any"
    }
  ],
  "can_manage": true,
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
