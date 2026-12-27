# asset_upload

[Tools reference](README.md) / [My assets and community](assets.md)

**Upload a file**

Upload a file of this computer: it becomes a new asset (give category and name) or a new version (give asset_id). One file per call: for the separate maps of a texture or the six faces of a sky, send the user to the Import page. Returns a job of kind import; read it with job_get. After a failed transfer, call again with the same file: what was already sent is kept.

|  |  |
| --- | --- |
| Runs | On your machine, in the npm package |
| Scope of the key | `write` |
| Cost | Free |
| Answer | A job, at once. The work goes on after the answer. |
| Effect | Writes |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Replaces, in the npm package | [upload_start](upload_start.md), [upload_finish](upload_finish.md) |
| Page of the site | Import |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `file_path` | `string` | yes | Absolute path of the file. Its extension gives its type. A link is refused. |
| `asset_id` | `string` | no | Asset that receives a new version, which does not become the current one. Left out: a new asset. |
| `category` | `string` | no | Needed for a new asset, except pack. Example: 3d, texture, sky, hud, animation, image, sound. |
| `name` | `string` | no | Needed for a new asset. |
| `kind` | `string` | no | New asset only: main type inside the category. Example: humanoid. |
| `tags` | `string[]` | no | New asset only. |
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
| `upload.type_refused` | This type of file is not accepted. Convert the file to one of the types given in the message, then send it with upload_start, or asset_upload in the local package. |
| `upload.too_large` | The file is over the size given in the message. Make it lighter, then send it again with upload_start, or asset_upload in the local package. |
| `upload.not_found` | Do not send the file again at once: this upload may already have become an asset. Look first with job_list, then asset_search. Only if nothing is there, it was cleaned up or never existed: start again with upload_start, or asset_upload in the local package. |
| `upload.incomplete` | Some parts are missing. Send every part to its address, then call upload_finish again with the same upload_id. In the local package: call asset_upload again. |
| `upload.not_pending` | This upload is already finished or refused. Look for its import with job_list, then its asset with asset_search, before sending the file again. |
| `upload.content_refused` | The content of the file does not match its type, and the upload was removed. Check the file, then start again with upload_start, or asset_upload in the local package. |
| `transfer.failed` | The file was not used: no asset was made, and nothing was written on the computer. Check the internet connection, then call again with the same arguments. |
| `asset.not_found` | There is no such asset in the space of this key. Read its asset_id with asset_search, then call again. |
| `asset.category_not_found` | Use a category of the site, such as 3d, texture, sky, hud, animation, image or sound. |
| `asset.kind_category` | Use a main type of this category, or leave "kind" out. |
| `asset.format_to_convert` | This category does not take this format. Send a file in a format given in the message, or choose the category that fits the file. |
| `asset.pack_route` | A pack is made on the site from assets, not from a file. Use the category that fits the file. |
| `asset.hud_image` | Nothing was made: a HUD is a ZIP, not a picture. To keep this picture as a HUD concept, finish the same upload (or call asset_upload again) as a new asset, with category: image and tags: \["hud"\], and without asset_id. |
| `asset.vfx_invalid` | Nothing was made. Correct in the file what the message lists, then send the corrected file as a new upload. |
| `asset.conversion_unavailable` | Do not send the file again at once: files cannot be converted for the moment. Look first with job_list and asset_search whether the asset was made, tell the user, and try later. |
| `asset.conversion_failed` | Do not send the file again by yourself. The asset may be there, with a failed version: look with asset_search. Tell the user what the message says. To try again later, or with a corrected file, give the asset_id of that asset: it gets a new version, not a double. |
| `disk_usage.over` | The storage of the account is over its limit. Ask the user to free space or to get more, then call again. |
| `disk_usage.quota_exceeded` | There is not enough storage left for this file. Ask the user to free space or to get more, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place, been charged, or made an asset. Do not call again before you know: look with job_list, asset_search and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### Create an asset

Call:

```json
{
  "name": "asset_upload",
  "arguments": {
    "file_path": "/projects/castle/well.glb",
    "category": "3d",
    "name": "Stone well"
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
    "title": "Stone well",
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

`$any` stands for any value.

### Add a version

Call:

```json
{
  "name": "asset_upload",
  "arguments": {
    "file_path": "/projects/castle/well.glb",
    "asset_id": "$fixture.asset3d",
    "notes": "Lighter roof"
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
