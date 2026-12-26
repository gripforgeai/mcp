# element_add

[Tools reference](README.md) / [My assets and community](assets.md)

**Put an animation or a texture on a model**

> **Planned.** This tool is not available yet.

Import an animation or a texture into a 3D model, from an asset of the user: the clips of an animation go onto a rigged model, fitted to its bones; a texture goes onto one material. Makes a new version, which does not become the current one. A file of the computer first becomes an asset with asset_upload, a community asset with asset_add. Returns a job of kind import; read it with job_get.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `write` |
| Cost | Free |
| Answer | A job, at once. The work goes on after the answer. |
| Effect | Writes |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Page of the site | 3D model studio |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | yes | 3D model of the space of this key that receives the element. |
| `version` | `integer` | no | Version of the model to start from. Left out: the latest ready one. |
| `from_asset_id` | `string` | yes | Animation or texture of the space of this key to put on the model. |
| `from_version` | `integer` | no | Version of it that is read. Left out: its current one. |
| `clips` | `string[]` | no | With an animation: only these clips of it, by the names of element_list. Left out: all of them. |
| `material` | `string` | no | With a texture, required: the material of the model that receives it, by its name in element_list. |
| `notes` | `string` | no | What this version changes. |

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
| `job.result.values` | `object` | no | What was made or found instead of an asset. Example: a HUD theme, or the advice of an analysis before an import. |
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
| `asset.not_found` | There is no such asset in the space of this key. Read its asset_id with asset_search, then call again. |
| `asset.version_not_found` | This version does not exist, or is no longer published. Read the versions with asset_get, or a current community_id with asset_search. |
| `asset.version_not_ready` | This version is still being prepared, or its preparation failed. Read its status with asset_get, then use a version that is ready. |
| `asset.element_not_found` | Nothing was made: this version has no clip, material or map of that name. Read the exact names with element_list, then call again. |
| `asset.element_source` | Nothing was made: asset_id must be a 3D model, and from_asset_id an animation or a texture of this space with a ready version. A file of the computer first becomes an asset with asset_upload, a community asset with asset_add. |
| `asset.not_rigged` | Nothing was made: this model has no skeleton, so no clip can move it. If the user agrees, make one with the generator model3d.autorig, then call again: the latest ready version is taken. |
| `asset.clips_incompatible` | Nothing was made: too few bones of these clips exist on this model. Compare the bones of both with element_list and tell the user; another animation may fit, or they fit this one by hand with studio_open, tab animation. |
| `asset.material_no_uv` | Nothing was made: this material has no UV, so no image can be put on it. Tell the user, and offer another material from element_list. |
| `disk_usage.over` | The storage of the account is over its limit. Ask the user to free space or to get more, then call again. |
| `disk_usage.quota_exceeded` | There is not enough storage left for this file. Ask the user to free space or to get more, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### Every clip of an animation onto a rigged model

Call:

```json
{
  "name": "element_add",
  "arguments": {
    "asset_id": "$fixture.rigged3d",
    "from_asset_id": "$fixture.animation"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$any",
    "kind": "import",
    "status": "running",
    "progress": null,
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

### Only two clips, from a version of the animation

Call:

```json
{
  "name": "element_add",
  "arguments": {
    "asset_id": "$fixture.rigged3d",
    "from_asset_id": "$fixture.animation",
    "from_version": 1,
    "clips": [
      "walk",
      "run"
    ],
    "notes": "Walk and run added"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$any",
    "kind": "import",
    "status": "running",
    "progress": null,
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

### A texture onto one material

Call:

```json
{
  "name": "element_add",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "from_asset_id": "$fixture.texture",
    "material": "$fixture.materialName"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$any",
    "kind": "import",
    "status": "running",
    "progress": null,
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
