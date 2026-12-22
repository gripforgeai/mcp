# account_get

[Tools reference](README.md) / [Space](space.md)

**Read the account**

> **Planned.** This tool is not available yet.

Account, space, credits, subscription usage and storage of the current key. Call it first: it says what the key may do, what blocks the account and where to buy credits.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `read` |
| Cost | Free |
| Answer | At once |
| Effect | Reads only |
| Since version | 1.0.0 |
| Page of the site | Home, Account, Team, Usage |
| Need it answers | Read the account, its space and its credits. |

## Arguments

None.

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `account` | `object` | yes |  |
| `account.email` | `string` | yes |  |
| `key` | `object` | yes |  |
| `key.scopes` | `("read" \| "write" \| "spend" \| "publish")[]` | yes | What this key may do. |
| `workspace` | `object` | yes | The space of the key. Every tool works in it. |
| `workspace.workspace_id` | `string` | yes |  |
| `workspace.name` | `string` | yes |  |
| `other_workspaces` | `object[]` | yes | Other spaces of the account. Each one needs its own key. |
| `other_workspaces[].workspace_id` | `string` | yes |  |
| `other_workspaces[].name` | `string` | yes |  |
| `credits` | `object` | yes |  |
| `credits.mode` | `"credits" \| "subscriber"` | yes | How the account pays. |
| `credits.balance` | `number \| null` | yes | Purchased credits left. Null when the account does not show them. |
| `credits.usage_percent` | `number \| null` | yes | Part of the subscription already used. Null without a subscription. |
| `credits.blocked_reason` | `"disk_quota_exceeded" \| "payment_overdue" \| "email_unverified" \| null` | yes | Why the account can only read, if it does. |
| `credits.buy_url` | `string` | yes | Page to buy credits, for the user. |
| `disk` | `object` | yes |  |
| `disk.used_bytes` | `integer` | yes |  |
| `disk.quota_bytes` | `integer` | yes |  |
| `disk.percent` | `number` | yes |  |
| `disk.state` | `"ok" \| "warning" \| "full" \| "over"` | yes | over: sending and adding files is refused. |
| `client` | `object \| null` | yes | Local package in use. Null without it. |
| `client.version` | `string` | yes |  |
| `client.latest` | `string` | yes |  |
| `client.outdated` | `boolean` | yes |  |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes | Stable code. |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes | What to do about it. |

## Errors

| Code | What to do |
| --- | --- |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in the account page of https://gripforge.ai. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | This service is not available right now and nothing was charged. Tell the user and try again later. |

## Examples

### What this key may do, and with what

Call:

```json
{
  "name": "account_get",
  "arguments": {}
}
```

Result:

```json
{
  "account": {
    "email": "$any"
  },
  "key": {
    "scopes": [
      "read"
    ]
  },
  "workspace": {
    "workspace_id": "$any",
    "name": "$any"
  },
  "other_workspaces": [],
  "credits": {
    "mode": "credits",
    "balance": "$any",
    "usage_percent": null,
    "blocked_reason": null,
    "buy_url": "$any"
  },
  "disk": {
    "used_bytes": 0,
    "quota_bytes": "$any",
    "percent": 0,
    "state": "ok"
  },
  "client": null,
  "warnings": []
}
```

`$any` stands for any value.
