# studio_open

[Tools reference](README.md) / [Studios](studios.md)

**Open a studio**

> **Planned.** This tool is not available yet.

Open an existing asset in its studio, for work by hand: scale, paint, rig, face, HUD; not the HUD theme studio. Returns a link, valid for a short time, and a job: job_get says when the user has saved, and which version was created. The field opened says whether to give the link to the user, or a window already shows it. Opening starts and changes nothing.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `write` |
| Cost | Free |
| Answer | A job, at once. The work goes on after the answer. |
| Effect | Writes |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Page of the site | Studio on its own page, 3D model studio, Texture and sky studio, Animation studio, HUD studio |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | yes | Asset of the space of this key, from asset_search. |
| `tab` | `string` | no | Tab to show first. In the 3D studio: mesh, texture, face or export. |
| `version` | `integer` | no | Version to open. Left out: the latest one. |
| `state` | `object` | no | View and settings to show, named as in the address of the studio. Example: {"light": "sunset"}. |
| `state.*` | `string \| number \| boolean` | no |  |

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
| `asset.not_found` | There is no such asset in the space of this key. Read its asset_id with asset_search, then call again. |
| `asset.version_not_found` | This version does not exist, or is no longer published. Read the versions with asset_get, or a current community_id with asset_search. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in the account page of https://gripforge.ai. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | This service is not available right now and nothing was charged. Tell the user and try again later. |

## Examples

### Let the user paint a model

Call:

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "tab": "texture"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$any",
    "kind": "studio",
    "status": "waiting_user",
    "progress": null
  },
  "url": "$any",
  "opened": "link",
  "expires_at": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Local package: a window opens on the computer

Call:

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "tab": "mesh"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$any",
    "kind": "studio",
    "status": "waiting_user",
    "progress": null
  },
  "url": "$any",
  "opened": "window",
  "expires_at": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Local package: no window opens, the link is given

Call:

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "tab": "face"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$any",
    "kind": "studio",
    "status": "waiting_user",
    "progress": null
  },
  "url": "$any",
  "opened": "link",
  "expires_at": "$any",
  "warnings": [
    {
      "code": "studio.window_off",
      "message": "The studio window is turned off on this computer.",
      "how_to_fix": "Give \"url\" to the user."
    }
  ]
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
