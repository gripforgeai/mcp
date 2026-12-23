# upload_finish

[Tools reference](README.md) / [My assets and community](assets.md)

**Finish an upload**

> **Planned.** This tool is not available yet.

Finish an upload once every part is sent: creates a new asset (give category and name) or a new version of an asset (give asset_id). The file is checked, and converted if needed. Returns a job of kind import; read it with job_get.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `write` |
| Cost | Free |
| Answer | A job, at once. The work goes on after the answer. |
| Effect | Writes |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Page of the site | Import, 3D model studio, Texture and sky studio, HUD studio |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `upload_id` | `string` | yes | From upload_start. |
| `asset_id` | `string` | no | Asset that receives a new version. Left out: a new asset. |
| `category` | `string` | no | Needed for a new asset. Example: 3d, texture, sky, hud, animation, image, sound. |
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
| `job.progress` | `number \| null` | yes | Percentage. |
| `job.title` | `string \| null` | no |  |
| `job.cost` | `number \| null` | no | Cost in credits. Null when the account sees no cost. |
| `job.charged` | `number \| null` | no | Credits really charged. Nothing is charged for a failure. |
| `job.poll_after_s` | `number \| null` | no | Seconds to wait before job_get. Null when the job is over. |
| `job.result` | `object \| null` | no |  |
| `job.result.assets` | `object[]` | yes |  |
| `job.result.assets[].asset_id` | `string` | yes |  |
| `job.result.assets[].version` | `integer \| null` | no | Version number. |
| `job.result.assets[].name` | `string` | yes |  |
| `job.result.assets[].category` | `string` | yes | 3d, texture, sky, hud, animation… |
| `job.result.assets[].studio_url` | `string \| null` | no | Studio page of this asset. |
| `job.result.assets[].proposal` | `boolean` | no | True for a generated image that is not kept yet. |
| `job.result.values` | `object` | no | What was made when no asset is created: assets is then empty. Example: a HUD theme. |
| `job.error` | `object \| null` | no |  |
| `job.error.code` | `string` | yes | Stable code. |
| `job.error.message` | `string` | yes |  |
| `job.error.how_to_fix` | `string` | yes | What to do before calling again. |
| `job.error.url` | `string \| null` | no | Page to give to the user. |
| `job.error.fields` | `object \| null` | no | Messages by path of the faulty argument. |
| `job.error.fields.*` | `string[]` | no |  |
| `job.error.retry_after_s` | `number \| null` | no | Seconds to wait before calling again. |
| `job.studio_url` | `string \| null` | no |  |
| `job.next` | `object \| null` | no | The next call, ready to send. |
| `job.next.tool` | `string` | yes |  |
| `job.next.args` | `object` | yes |  |
| `url` | `string` | no | Page to open, for a job of kind studio. |
| `opened` | `"link" \| "window"` | no | window: the page is already on the screen of the user. link: give url to the user; in the local package, a warning says why. |
| `expires_at` | `string` | no | When url stops working (ISO 8601). |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes | Stable code. |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes | What to do about it. |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `upload.not_found` | This upload does not exist or was cleaned up. Start again with upload_start, or asset_upload in the local package. |
| `upload.incomplete` | Some parts are missing. Send every part to its address, then call upload_finish again with the same upload_id. In the local package: call asset_upload again. |
| `upload.not_pending` | This upload is already finished or refused. Look for its import with job_list before sending the file again. |
| `upload.content_refused` | The content of the file does not match its type, and the upload was removed. Check the file, then start again with upload_start, or asset_upload in the local package. |
| `asset.not_found` | There is no such asset in the space of this key. Read its asset_id with asset_search, then call again. |
| `asset.category_not_found` | Use a category of the site, such as 3d, texture, sky, hud, animation, image or sound. |
| `asset.kind_category` | Use a main type of this category, or leave "kind" out. |
| `asset.format_to_convert` | This category does not take this format. Send a file in a format given in the message, or choose the category that fits the file. |
| `disk_usage.over` | The storage of the account is over its limit. Ask the user to free space or to get more, then call again. |
| `disk_usage.quota_exceeded` | There is not enough storage left for this file. Ask the user to free space or to get more, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in the account page of https://gripforge.ai. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | This service is not available right now and nothing was charged. Tell the user and try again later. |

## Examples

### Create an asset

Call:

```json
{
  "name": "upload_finish",
  "arguments": {
    "upload_id": "$fixture.upload",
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
    "status": "$any",
    "progress": "$any",
    "cost": 0
  },
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Add a version

Call:

```json
{
  "name": "upload_finish",
  "arguments": {
    "upload_id": "$fixture.upload",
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
    "status": "$any",
    "progress": "$any",
    "cost": 0
  },
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
