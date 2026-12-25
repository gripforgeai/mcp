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
| `params` | `object` | yes | Parameters of this generator. Their schema comes from generator_get. |

## Result

What is marked **Planned** is not returned yet.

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
| `quote.payment` | `object \| null` | yes | **Planned.** What would pay, never shared between two sources. Null when it is free. |
| `quote.payment.source` | `"subscription" \| "pack" \| "credits" \| null` | yes | **Planned.** subscription: weekly usage, or creations of the month when units has some. pack: creations bought once. Null: nothing can pay. |
| `quote.payment.included` | `boolean` | yes | **Planned.** Free: first rig of a model already paid by an included creation. |
| `quote.payment.units` | `object` | yes | **Planned.** Included creations it takes, by type. With one here, no credit is charged. |
| `quote.payment.units.*` | `integer` | no | **Planned.** |
| `quote.payment.units_left` | `object` | yes | **Planned.** Creations of this type left afterwards. |
| `quote.payment.units_left.*` | `integer` | no | **Planned.** |
| `quote.payment.out_of_pack` | `string[]` | yes | **Planned.** Options asked for that stop an included creation from paying. |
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

## Planned examples

What is marked **Planned** is not returned yet.

### Paid by a model bought in a pack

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
    "max_cost": 10,
    "payment": {
      "source": "pack",
      "included": false,
      "units": {
        "models": 1
      },
      "units_left": {
        "models": 4
      },
      "out_of_pack": []
    }
  },
  "warnings": "$any"
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### A subscriber: the weekly usage pays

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
    "mode": "subscriber",
    "cost": null,
    "lines": null,
    "can_pay": true,
    "reason": null,
    "balance_after": null,
    "usage_percent": 40,
    "max_cost": 0,
    "payment": {
      "source": "subscription",
      "included": false,
      "units": {},
      "units_left": {},
      "out_of_pack": []
    }
  },
  "warnings": "$any"
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### An option that the pack does not cover: credits pay

Call:

```json
{
  "name": "generation_quote",
  "arguments": {
    "generator": "model3d.generate",
    "params": {
      "image": "$fixture.concept",
      "type": "object",
      "profil": "standard",
      "options": [
        "finesse=ultra"
      ]
    }
  }
}
```

Result:

```json
{
  "quote": {
    "mode": "credits",
    "cost": 13,
    "lines": "$any",
    "can_pay": true,
    "reason": null,
    "balance_after": "$any",
    "usage_percent": null,
    "max_cost": 13,
    "payment": {
      "source": "credits",
      "included": false,
      "units": {},
      "units_left": {},
      "out_of_pack": [
        "finesse=ultra"
      ]
    }
  },
  "warnings": "$any"
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
