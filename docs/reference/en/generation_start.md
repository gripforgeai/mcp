# generation_start

[Tools reference](README.md) / [Create](create.md)

**Start a generation**

Start a generation or an asset process of generator_list. It starts at once when it costs nothing or when the weekly usage of the subscription pays: do not ask. If credits or an included creation would pay, nothing starts: say the cost of confirmation, get a clear yes from the user, then call again with confirm. Recipe: mcp/guides/generate.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `spend` |
| Cost | Nothing to confirm while the weekly usage of the subscription pays. When credits or an included creation would pay, the cost is announced and nothing starts before `confirm` |
| Answer | A job, at once: the work goes on after the answer. Or a cost to confirm: nothing was started. |
| Effect | Writes |
| Called twice with the same arguments | Same effect as once |
| Since version | 1.0.0 |
| Page of the site | Create a 3D model, Create a texture or a sky, Create an animation, Create a HUD, 3D model studio, Texture and sky studio, Animation studio, HUD studio, HUD theme studio |
| Need it answers | Know what a generation costs before it is paid. Start a generation and follow it. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `generator` | `string` | yes | Generator id from generator_list. Example: model3d.generate. |
| `params` | `object` | yes | Parameters of this generator: generator_get gives their schema. versionId takes a version_id of asset_get; left out: the latest ready version. |
| `confirm` | `string` | no | Only after an answer that has confirmation, and a clear yes of the user to that cost: its confirm value. One yes covers one start, for one hour. |
| `idempotency_key` | `string` | yes | Any unique string, the same in the call that confirms. Same key = same job, never charged twice. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `job` | `object \| null` | yes | Null: not started, see confirmation. cost, charged: in credits, null if the subscription pays; a failure is not charged. next: the next call, tool and args. |
| `job.id` | `string` | yes | Pass it as job_id. |
| `job.kind` | `"generation" \| "import" \| "studio"` | yes |  |
| `job.status` | `"queued" \| "running" \| "waiting_user" \| "succeeded" \| "failed" \| "cancelled"` | yes |  |
| `job.progress` | `number \| null` | yes |  |
| `job.title` | `string \| null` | no | Name for the user. |
| `job.cost` | `number \| null` | no | Cost in credits. Null when the account sees no cost. |
| `job.charged` | `number \| null` | no | Credits really charged, nothing for a failure. Null when the subscription pays. |
| `job.poll_after_s` | `number \| null` | no | Seconds to wait before job_get. Null when the job is over. |
| `job.created_at` | `string` | no | When it was asked for: ISO 8601, UTC. |
| `job.result` | `object \| null` | no |  |
| `job.result.assets` | `object[]` | yes |  |
| `job.result.assets[].asset_id` | `string` | yes |  |
| `job.result.assets[].version` | `integer \| null` | no |  |
| `job.result.assets[].name` | `string` | yes |  |
| `job.result.assets[].category` | `string` | yes | 3d, texture, sky, hud, animation… |
| `job.result.assets[].studio_url` | `string \| null` | no |  |
| `job.result.assets[].proposal` | `boolean` | no | True for a generated image that is not kept yet. |
| `job.result.values` | `object` | no | What was made or found instead of an asset: a HUD theme, the advice of an analysis, a place shown. |
| `job.error` | `object \| null` | no |  |
| `job.error.code` | `string` | yes |  |
| `job.error.message` | `string` | yes |  |
| `job.error.how_to_fix` | `string` | yes |  |
| `job.error.url` | `string \| null` | no | Page to give to the user. |
| `job.error.fields` | `object \| null` | no | By path of the faulty argument, as /params/type. |
| `job.error.fields.*` | `string[]` | no |  |
| `job.error.retry_after_s` | `number \| null` | no | Seconds to wait before calling again. |
| `job.studio_url` | `string \| null` | no |  |
| `job.next` | `object \| null` | no | The next call, ready to send. |
| `job.next.tool` | `string` | yes |  |
| `job.next.args` | `object` | yes |  |
| `confirmation` | `object \| null` | yes | A cost to tell the user before the start. Null once started. |
| `confirmation.pays` | `"credits" \| "included"` | yes | credits: purchased credits. included: a creation given by the subscription or bought in a pack. |
| `confirmation.credits` | `number \| null` | yes | Purchased credits it costs, never charged above: say "N credits". Null when an included creation pays. |
| `confirmation.units` | `object \| null` | yes | Included creations it costs: say "1 model, 4 of 5 left". Null when credits pay. |
| `confirmation.units.kind` | `string` | yes | models, concepts (1 per image), textures, animations, vfx, huds… |
| `confirmation.units.count` | `integer` | yes | How many it takes. |
| `confirmation.units.left` | `integer` | yes | Left now, before this start. |
| `confirmation.units.total` | `integer` | yes | Out of how many. |
| `confirmation.out_of_pack` | `string[]` | yes | Options asked for that stop an included creation from paying. |
| `confirmation.confirm` | `string` | yes | After a clear yes of the user to this cost, call again: same arguments, and this value. |
| `confirmation.parts` | `object[]` | no | The price of each thing, when several are paid at once. |
| `confirmation.parts[].part` | `string` | yes |  |
| `confirmation.parts[].credits` | `number` | yes |  |
| `confirmation.notes` | `object` | no | What the game will not have as asked. Tell it before the yes. |
| `confirmation.notes.simplified` | `string[]` | yes |  |
| `confirmation.notes.postponed` | `string[]` | yes |  |
| `confirmation.notes.assumed` | `string[]` | yes |  |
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
| `generation.category_unavailable` | Nothing was started: the category that would receive the result is not available for the moment. Tell the user, and try again later. |
| `game.simpler` | Nothing is blocked, and the work has started. Tell the user what message lists: the parts of the game that are simpler, or left for later. Then go on, and ask nothing. |
| `credits.cannot_pay` | Nothing was started. Give the user the message and the link in "url" to unblock the account, then call again with the same arguments. |
| `credits.payment_changed` | Nothing was started nor charged: what would pay changed while it was being started. Call again with the same arguments and the same idempotency_key, without confirm. If it has a cost to confirm, the answer announces it: tell the user, and confirm only once they agree. |
| `disk_usage.over` | The storage of the account is over its limit. Ask the user to free space or to get more, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it, on the page "API keys" of their account. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project, a game or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, game_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### Put a model in game format: free, it starts at once

Call:

```json
{
  "name": "generation_start",
  "arguments": {
    "generator": "model3d.etalon",
    "params": {
      "assetId": "$fixture.asset3d"
    },
    "idempotency_key": "doc-etalon-1"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$any",
    "kind": "generation",
    "status": "queued",
    "progress": 0,
    "title": "$any",
    "cost": 0,
    "charged": 0,
    "poll_after_s": 10,
    "result": null,
    "error": null,
    "studio_url": null,
    "next": {
      "tool": "job_get",
      "args": {
        "job_id": "$any"
      }
    }
  },
  "confirmation": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### A subscriber: the weekly usage pays, it starts at once

Call:

```json
{
  "name": "generation_start",
  "arguments": {
    "generator": "model3d.generate",
    "params": {
      "image": "$fixture.concept",
      "type": "object",
      "profil": "standard"
    },
    "idempotency_key": "doc-well-usage-1"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$any",
    "kind": "generation",
    "status": "queued",
    "progress": 0,
    "title": "$any",
    "cost": null,
    "charged": null,
    "poll_after_s": 20,
    "result": null,
    "error": null,
    "studio_url": null,
    "next": {
      "tool": "job_get",
      "args": {
        "job_id": "$any"
      }
    }
  },
  "confirmation": null,
  "warnings": "$any"
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Credits would pay: the cost is announced, nothing starts

Call:

```json
{
  "name": "generation_start",
  "arguments": {
    "generator": "model3d.generate",
    "params": {
      "image": "$fixture.concept",
      "type": "object",
      "profil": "standard"
    },
    "idempotency_key": "doc-well-1"
  }
}
```

Result:

```json
{
  "job": null,
  "confirmation": {
    "pays": "credits",
    "credits": 10,
    "units": null,
    "out_of_pack": [],
    "confirm": "$any"
  },
  "warnings": "$any"
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### The user said yes to 10 credits: the same call, with confirm

Call:

```json
{
  "name": "generation_start",
  "arguments": {
    "generator": "model3d.generate",
    "params": {
      "image": "$fixture.concept",
      "type": "object",
      "profil": "standard"
    },
    "confirm": "$fixture.confirmCredits",
    "idempotency_key": "doc-well-1"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$any",
    "kind": "generation",
    "status": "queued",
    "progress": 0,
    "title": "$any",
    "cost": 10,
    "charged": 0,
    "poll_after_s": 20,
    "result": null,
    "error": null,
    "studio_url": null,
    "next": {
      "tool": "job_get",
      "args": {
        "job_id": "$any"
      }
    }
  },
  "confirmation": null,
  "warnings": "$any"
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### A model bought in a pack would pay: 1 model, 5 of 5 left

Call:

```json
{
  "name": "generation_start",
  "arguments": {
    "generator": "model3d.generate",
    "params": {
      "image": "$fixture.concept",
      "type": "object",
      "profil": "standard"
    },
    "idempotency_key": "doc-well-pack-1"
  }
}
```

Result:

```json
{
  "job": null,
  "confirmation": {
    "pays": "included",
    "credits": null,
    "units": {
      "kind": "models",
      "count": 1,
      "left": 5,
      "total": 5
    },
    "out_of_pack": [],
    "confirm": "$any"
  },
  "warnings": "$any"
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### An option that the pack does not cover: credits would pay

Call:

```json
{
  "name": "generation_start",
  "arguments": {
    "generator": "model3d.generate",
    "params": {
      "image": "$fixture.concept",
      "type": "object",
      "profil": "standard",
      "options": [
        "finesse=ultra"
      ]
    },
    "idempotency_key": "doc-well-pack-2"
  }
}
```

Result:

```json
{
  "job": null,
  "confirmation": {
    "pays": "credits",
    "credits": 13,
    "units": null,
    "out_of_pack": [
      "finesse=ultra"
    ],
    "confirm": "$any"
  },
  "warnings": "$any"
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
