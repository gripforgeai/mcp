# studio_open

[Tools reference](README.md) / [Studios](studios.md)

**Open a studio**

Open an asset by hand: 3D model, texture, sky, animation, HUD, theme, visual effect. Unless opened says window, give url to the user. Some tabs open without signing in, with a job: job_get says what was saved or shown. Tab place: the user shows a spot (image, texture, model). Tab face: a character. Animation: a rigged model. Skeleton, size, LOD not by hand, or no screen: generator_list.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `write` |
| Cost | Free |
| Answer | A job, at once. The work goes on after the answer. |
| Effect | Writes |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Page of the site | Studio on its own page, Studio to show a place, 3D model studio, Texture and sky studio, Animation studio, HUD studio, HUD theme studio, VFX studio |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | yes | Asset of the space of this key, from asset_search. |
| `tab` | `"preview" \| "mesh" \| "texture" \| "rig" \| "face" \| "dressing" \| "animation" \| "export" \| "pinceau" \| "cartes" \| "phrase" \| "edit" \| "request" \| "settings" \| "code" \| "colors" \| "shapes" \| "texts" \| "icons" \| "editor" \| "source" \| "place"` | no | Tab to show first, of the studio of this asset: doc_search "studio settings". place: the user shows a spot instead. |
| `version` | `integer` | no | Version to open. Left out: the latest one, the only one that dressing and edit open: another gives validation.failed. |
| `settings` | `object` | no | View and settings already in place. Their values, by studio and tab: doc_search "studio settings". Example: {"light": "sunset"}. |
| `settings.*` | `string \| number \| boolean \| any[] \| object` | no |  |

### Settings of each page

- [3D model studio: settings](settings-studio-3d.md)
- [Texture and sky studio: settings](settings-studio-texture.md)
- [Animation studio: settings](settings-studio-animation.md)
- [HUD studio: settings](settings-studio-hud.md)
- [HUD theme studio: settings](settings-studio-theme.md)
- [VFX studio: settings](settings-studio-vfx.md)
- [Studio to show a place: settings](settings-studio-place.md)

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `job` | `object \| null` | yes | Follows what the user does. Null when GripForge cannot follow this page. |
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
| `job.result.values` | `object` | no | What was made or found instead of an asset, or shown by the user. Example: a HUD theme, the advice of an analysis before an import, a place shown. |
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
| `url` | `string` | yes | Page to open, for the user. GripForge writes it: never build or change one. |
| `opened` | `"link" \| "window"` | yes | window: already on the screen of the user. link: give url to the user. |
| `expires_at` | `string \| null` | yes | When url stops working (ISO 8601). Null for a normal page of the site. |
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
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |

## Examples

### Let the user paint a model

Call:

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "tab": "texture",
    "settings": {
      "light": "sunset"
    }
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
    "progress": null,
    "poll_after_s": 30
  },
  "url": "$any",
  "opened": "link",
  "expires_at": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Show a model and its motions

Call:

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "tab": "preview"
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
    "progress": null,
    "poll_after_s": 30
  },
  "url": "$any",
  "opened": "link",
  "expires_at": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Let the user change the motions of an animation

Call:

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.animation",
    "tab": "edit"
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
    "progress": null,
    "poll_after_s": 30
  },
  "url": "$any",
  "opened": "link",
  "expires_at": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Ask the user to show a spot on a model

Call:

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "tab": "place"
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
    "progress": null,
    "poll_after_s": 30
  },
  "url": "$any",
  "opened": "link",
  "expires_at": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Show how a texture repeats

Call:

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.texture",
    "version": 1,
    "settings": {
      "seamless": true,
      "tile": 2
    }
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
    "progress": null,
    "poll_after_s": 30
  },
  "url": "$any",
  "opened": "link",
  "expires_at": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### A HUD, without a tab: the normal page of the site, on the request, and no job

Call:

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.hud"
  }
}
```

Result:

```json
{
  "job": null,
  "url": "$any",
  "opened": "link",
  "expires_at": null,
  "warnings": [
    {
      "code": "page.login_required",
      "message": "$any",
      "how_to_fix": "$any"
    }
  ]
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Let the user change a visual effect

Call:

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.vfx",
    "tab": "editor"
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
    "progress": null,
    "poll_after_s": 30
  },
  "url": "$any",
  "opened": "link",
  "expires_at": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
