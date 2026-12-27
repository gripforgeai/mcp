# account_update

[Tools reference](README.md) / [Space](space.md)

**Choose what pays first**

> **Planned.** This tool is not available yet.

Change what pays a generation first (subscription usage, included creations or credits), or the part of the weekly usage from which a warning is given. Only when the user explicitly asks; never to work around an empty reserve. It applies to the whole account, in every space. A generation already started keeps its setting. Nothing is bought or charged.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `spend` |
| Cost | Free |
| Answer | At once |
| Effect | Writes |
| Called twice with the same arguments | Same effect as once |
| Since version | 1.0.0 |
| Page of the site | Usage |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `spend_first` | `"quota" \| "included" \| "credits"` | no | Order. quota: weekly usage, included creations, credits. included: creations, usage, credits. credits: credits, usage, creations. |
| `alert_percent` | `integer` | no | Part of the weekly usage, in percent, from which the answers warn that the limit is near. 80 by default. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `spend_first` | `"quota" \| "included" \| "credits"` | yes | The order now in place. account_get gives what is left. |
| `alert_percent` | `integer` | yes | The warning threshold now in place. |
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
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### The user asked that included creations pay first

Call:

```json
{
  "name": "account_update",
  "arguments": {
    "spend_first": "included"
  }
}
```

Result:

```json
{
  "spend_first": "included",
  "alert_percent": 80,
  "warnings": []
}
```

### The user asked to be warned from 60 % of the weekly usage

Call:

```json
{
  "name": "account_update",
  "arguments": {
    "alert_percent": 60
  }
}
```

Result:

```json
{
  "spend_first": "quota",
  "alert_percent": 60,
  "warnings": []
}
```
