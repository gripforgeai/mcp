# account_get

[Tools reference](README.md) / [Space](space.md)

**Read the account**

Account, space and storage of the current key, and what pays a generation: weekly usage of the subscription in percent, included creations left (X of Y), credits, what pays first. Call it first: it says what the key may do, what blocks the account and where to buy credits. Recipe: doc_get mcp/guides/credits.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `read` |
| Cost | Free |
| Answer | At once |
| Effect | Reads only |
| Since version | 1.0.0 |
| Page of the site | Home, Account, Team, Usage |
| Need it answers | Read the account, its space, what pays and what is left. |

## Arguments

None.

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `account` | `object` | yes |  |
| `account.email` | `string` | yes |  |
| `key` | `object` | yes |  |
| `key.scopes` | `string[]` | yes | What this key may do: read, write, spend, publish, delete, team. Any other value: newer than this list. |
| `workspace` | `object` | yes | The space of the key. Every tool works in it. |
| `workspace.workspace_id` | `string` | yes |  |
| `workspace.name` | `string` | yes |  |
| `other_workspaces` | `object[]` | yes | Other spaces of the account. Each one needs its own key. |
| `other_workspaces[].workspace_id` | `string` | yes |  |
| `other_workspaces[].name` | `string` | yes |  |
| `credits` | `object` | yes |  |
| `credits.mode` | `"credits" \| "subscriber"` | yes | How the account pays. |
| `credits.pays` | `"quota" \| "included" \| "credits" \| null` | yes | First reserve of spend_first that is not empty. quota: starts ask nothing. included only pays its own types. Null: nothing can pay. |
| `credits.spend_first` | `"quota" \| "included" \| "credits"` | yes | What pays first: quota is the weekly usage of the subscription, included the creations of units, credits the purchased credits. |
| `credits.balance` | `number \| null` | yes | Purchased credits left. Null when the account does not show them. |
| `credits.usage_percent` | `number \| null` | yes | Part of the weekly usage of the subscription already used. Null without a subscription. |
| `credits.alert_percent` | `integer` | yes | From this part of the weekly usage, the answers carry the warning credits.quota_near. 80 by default. |
| `credits.week_ends_at` | `string \| null` | yes | When usage_percent starts again from 0 (ISO 8601). Null without a subscription. |
| `credits.units` | `object[]` | yes | Included creations left, by type. Empty: none. |
| `credits.units[].kind` | `string` | yes | models, concepts (one per image), textures, animations, vfx, huds… |
| `credits.units[].left` | `integer` | yes | Left now: say "left of total". |
| `credits.units[].total` | `integer` | yes | Out of how many: those of the month, plus those bought once. |
| `credits.units[].month_left` | `integer` | yes | Those of left that the subscription gave, lost at month_ends_at. The others do not expire. |
| `credits.month_ends_at` | `string \| null` | yes | Until when month_left can be used (ISO 8601). Null without a subscription. |
| `credits.blocked_reason` | `"disk_quota_exceeded" \| "payment_overdue" \| "email_unverified" \| null` | yes | Why the account can only read, if it does. |
| `credits.buy_url` | `string` | yes | Usage page of the account, for the user: it leads to the offers and to credits. |
| `disk` | `object` | yes |  |
| `disk.used_bytes` | `integer` | yes |  |
| `disk.quota_bytes` | `integer` | yes |  |
| `disk.percent` | `number` | yes |  |
| `disk.state` | `"ok" \| "warning" \| "full" \| "over"` | yes | over: sending and adding files is refused. |
| `client` | `object \| null` | yes | Local package in use, from the version it announces. Null without it. |
| `client.version` | `string` | yes |  |
| `client.latest` | `string` | yes | Newest version known to GripForge, or the one in use when it is newer. |
| `client.outdated` | `boolean` | yes |  |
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
    "pays": "credits",
    "spend_first": "quota",
    "balance": "$any",
    "usage_percent": null,
    "alert_percent": 80,
    "week_ends_at": null,
    "units": [],
    "month_ends_at": null,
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

### A subscriber: the weekly usage pays, read as a percentage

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
    "mode": "subscriber",
    "pays": "quota",
    "spend_first": "quota",
    "balance": "$any",
    "usage_percent": 40,
    "alert_percent": 80,
    "week_ends_at": "$any",
    "units": [
      {
        "kind": "models",
        "left": 9,
        "total": 10,
        "month_left": 9
      },
      {
        "kind": "concepts",
        "left": 30,
        "total": 30,
        "month_left": 30
      }
    ],
    "month_ends_at": "$any",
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

### A subscriber close to the weekly limit: the warning says so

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
    "mode": "subscriber",
    "pays": "quota",
    "spend_first": "quota",
    "balance": "$any",
    "usage_percent": 85,
    "alert_percent": 80,
    "week_ends_at": "$any",
    "units": [],
    "month_ends_at": "$any",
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
  "warnings": [
    {
      "code": "credits.quota_near",
      "message": "$any",
      "how_to_fix": "$any"
    }
  ]
}
```

`$any` stands for any value.

### Without a subscription: creations bought once pay first, then credits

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
    "pays": "included",
    "spend_first": "included",
    "balance": 120,
    "usage_percent": null,
    "alert_percent": 80,
    "week_ends_at": null,
    "units": [
      {
        "kind": "models",
        "left": 5,
        "total": 5,
        "month_left": 0
      }
    ],
    "month_ends_at": null,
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
