# generation_quote

[Tools reference](README.md) / [Create](create.md)

**Quote a generation**

Cost of a generation before starting it, and whether the account can pay. Nothing is started and nothing is charged. Show the result to the user, get their agreement, then call generation_start with the same params and the max_cost given here.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `read` |
| Cost | Free |
| Answer | At once |
| Effect | Reads only |
| Since version | 1.0.0 |
| Page of the site | Create a 3D model, Create a texture or a sky, Create an animation, Create a HUD |
| Need it answers | Know what a generation costs before starting it. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `generator` | `string` | yes | Generator id from generator_list. Example: model3d.generate. |
| `params` | `object` | yes | Parameters of this generator: generator_get gives their schema. versionId takes a version_id of asset_get; left out: the latest ready version. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `quote` | `object` | yes |  |
| `quote.mode` | `"credits" \| "subscriber"` | yes | How the account pays. |
| `quote.cost` | `number \| null` | yes | Cost in credits. Null when the account sees no cost. |
| `quote.lines` | `object[] \| null` | no | Detail of the cost. |
| `quote.lines[].key` | `string` | yes | Identifier of the line, not a text for the user. |
| `quote.lines[].credits` | `number` | yes |  |
| `quote.can_pay` | `boolean` | yes |  |
| `quote.reason` | `string \| null` | no | Why the account cannot pay. |
| `quote.balance_after` | `number \| null` | no | Credits left afterwards. |
| `quote.usage_percent` | `number \| null` | no | Part of the subscription already used. |
| `quote.max_cost` | `number` | yes | Value to pass to the tool that spends. |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `generation.unknown_option` | This generator does not exist. Read the identifiers with generator_list. |
| `generation.invalid_params` | Correct the parameters listed in "fields", each by its path (example: /params/type). generator_get gives the exact schema of this generator. |
| `generation.option_inactive` | This generator is not available for the moment. Choose another one with generator_list. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |

## Examples

### A 3D model from an image

Call:

```json
{
  "name": "generation_quote",
  "arguments": {
    "generator": "model3d.generate",
    "params": {
      "image": "$fixture.concept",
      "type": "object",
      "profil": "standard"
    }
  }
}
```

Result:

```json
{
  "quote": {
    "mode": "credits",
    "cost": 10,
    "lines": "$any",
    "can_pay": true,
    "reason": null,
    "balance_after": "$any",
    "usage_percent": null,
    "max_cost": 10
  },
  "warnings": "$any"
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### A free process

Call:

```json
{
  "name": "generation_quote",
  "arguments": {
    "generator": "model3d.etalon",
    "params": {
      "assetId": "$fixture.asset3d"
    }
  }
}
```

Result:

```json
{
  "quote": {
    "mode": "credits",
    "cost": 0,
    "lines": [],
    "can_pay": true,
    "reason": null,
    "balance_after": "$any",
    "usage_percent": null,
    "max_cost": 0
  },
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
