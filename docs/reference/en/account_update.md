# account_update

[Tools reference](README.md) / [Space](space.md)

**Choose what pays first**

> **Planned.** This tool is not available yet.

Change what pays first for a generation: subscription usage, included creations or credits. Only when the user explicitly asks; never to work around an empty allowance. It applies to the whole account, in every space. A generation already started keeps the setting it had. Nothing is bought or charged.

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
| `spend_first` | `"quota" \| "included" \| "credits"` | yes | Order. quota: weekly usage, included creations, credits. included: creations, usage, credits. credits: credits, usage, creations. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `spend_first` | `"quota" \| "included" \| "credits"` | yes | The setting now in place. account_get gives what is left. |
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
| `tool.outcome_unknown` | The action may have taken place, been charged, or made an asset. Do not call again before you know: look with job_list, asset_search and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### The user asks to use the creations of their pack first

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
  "warnings": []
}
```

### The user goes back to the automatic order

Call:

```json
{
  "name": "account_update",
  "arguments": {
    "spend_first": "quota"
  }
}
```

Result:

```json
{
  "spend_first": "quota",
  "warnings": []
}
```
