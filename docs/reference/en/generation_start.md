# generation_start

[Tools reference](README.md) / [Create](create.md)

**Start a generation**

Start a generation or an asset process listed by generator_list. May cost credits: show generation_quote first, get a clear yes from the user for this start, then pass its max_cost. One yes covers one start. Returns a job at once; read it with job_get. A process adds a version to the asset, which does not become the current one.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `spend` |
| Cost | May cost credits, never more than `max_cost` |
| Answer | A job, at once. The work goes on after the answer. |
| Effect | Writes |
| Called twice with the same arguments | Same effect as once |
| Since version | 1.0.0 |
| Page of the site | Create a 3D model, Create a texture or a sky, Create an animation, Create a HUD, 3D model studio, Texture and sky studio, Animation studio, HUD studio, HUD theme studio |
| Need it answers | Start a generation and follow it. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `generator` | `string` | yes | Generator id from generator_list. Example: model3d.generate. |
| `params` | `object` | yes | Parameters of this generator: generator_get gives their schema. versionId takes a version_id of asset_get; left out: the latest ready version. |
| `max_cost` | `number` | yes | Highest cost accepted, in credits: copy it from generation_quote. Nothing starts above it. A quoted cost is never charged above it, rounded down. |
| `idempotency_key` | `string` | yes | Any unique string. Same key = same job, never charged twice. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `job` | `object` | yes |  |
| `job.id` | `string` | yes | Pass it as job_id. |
| `job.kind` | `"generation" \| "import" \| "studio"` | yes |  |
| `job.status` | `"queued" \| "running" \| "waiting_user" \| "succeeded" \| "failed" \| "cancelled"` | yes |  |
| `job.progress` | `number \| null` | yes |  |
| `job.title` | `string \| null` | no | Name for the user, in the language of the request. |
| `job.cost` | `number \| null` | no | Cost in credits. Null when the account sees no cost. |
| `job.charged` | `number \| null` | no | Credits really charged. Nothing is charged for a failure. |
| `job.poll_after_s` | `number \| null` | no | Seconds to wait before job_get. Null when the job is over. |
| `job.result` | `object \| null` | no |  |
| `job.result.assets` | `object[]` | yes |  |
| `job.result.assets[].asset_id` | `string` | yes |  |
| `job.result.assets[].version` | `integer \| null` | no |  |
| `job.result.assets[].name` | `string` | yes |  |
| `job.result.assets[].category` | `string` | yes | 3d, texture, sky, hud, animation… |
| `job.result.assets[].studio_url` | `string \| null` | no |  |
| `job.result.assets[].proposal` | `boolean` | no | True for a generated image that is not kept yet. |
| `job.result.values` | `object` | no | What was made instead of an asset. Example: a HUD theme. |
| `job.error` | `object \| null` | no |  |
| `job.error.code` | `string` | yes |  |
| `job.error.message` | `string` | yes |  |
| `job.error.how_to_fix` | `string` | yes |  |
| `job.error.url` | `string \| null` | no | Page to give to the user. |
| `job.error.fields` | `object \| null` | no | Messages by path of the faulty argument. Example of a path: /params/type. |
| `job.error.fields.*` | `string[]` | no |  |
| `job.error.retry_after_s` | `number \| null` | no | Seconds to wait before calling again. |
| `job.studio_url` | `string \| null` | no |  |
| `job.next` | `object \| null` | no | The next call, ready to send. |
| `job.next.tool` | `string` | yes |  |
| `job.next.args` | `object` | yes |  |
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
| `cost.over_max` | Nothing was started. Show the user the cost given in the message and get their agreement, then call again with max_cost: {max_cost}. |
| `credits.cannot_pay` | Nothing was started. Give the user the message and the link in "url" to unblock the account, then call again with the same arguments. |
| `disk_usage.over` | The storage of the account is over its limit. Ask the user to free space or to get more, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place, been charged, or made an asset. Do not call again before you know: look with job_list, asset_search and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### Put a model in game format (free)

Call:

```json
{
  "name": "generation_start",
  "arguments": {
    "generator": "model3d.etalon",
    "params": {
      "assetId": "$fixture.asset3d"
    },
    "max_cost": 0,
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
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### A 3D model from a concept image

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
    "max_cost": 10,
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
  "warnings": "$any"
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
