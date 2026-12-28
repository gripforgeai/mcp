# material_extract

[Tools reference](README.md) / [My assets and community](assets.md)

**Extract a material as a texture**

Export a material of a 3D model as a new texture asset, its maps as files; with map, that image alone. Give the name of the material, or its index, from element_list. The model does not change. Returns a job of kind import; then asset_download saves the files. Recipe: doc_get mcp/guides/elements.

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
| `asset_id` | `string` | yes | 3D model of the space of this key, from asset_search. |
| `version` | `integer` | no | Version read. Left out: the current one. |
| `material` | `string` | no | Name of the material, from element_list. One without any image becomes a plain colour. |
| `material_index` | `integer` | no | Its index in element_list, in place of material: for one without a name, or whose name another one has. |
| `map` | `"color" \| "normal" \| "orm" \| "occlusion" \| "emissive"` | no | Only this map of it, which becomes the color of the new texture. Left out: every map it has. |
| `name` | `string` | no | Name of the new asset. Left out: made from the model and the element. |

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
| `asset.element_source` | Nothing was made: an asset given is not of the kind that this tool takes, its file cannot be read, or the files weigh more than 256 MiB together: the message then says so, and only the studio (studio_open) can do it. asset_id is a 3D model, or an animation where the tool says so; from_asset_id is an animation for clip_add, a texture for material_update, of this space and with a ready version. A file of the computer first becomes an asset with asset_upload, a community asset with asset_add. |
| `asset.element_not_found` | Nothing was made: the version read has no clip, material or map of that name. Read the exact names with element_list, then call again. |
| `asset.category_not_found` | Use a category of the site, such as 3d, texture, sky, hud, animation, image or sound: the message lists them, and doc_search "asset labels" gives their main types and licenses. If asset_add, clip_extract, material_extract or pack_save answers this, nothing was made: the site has closed the category that the new asset needs. Tell the user. |
| `asset.conversion_unavailable` | Do not send the file again at once: files cannot be converted for the moment. Look first with job_list and asset_search whether the asset was made, tell the user, and try later. If material_extract answers this, nothing was made: call it again later. |
| `asset.conversion_failed` | Do not send the file again by yourself. The asset may be there, with a failed version: look with asset_search. Tell the user what the message says. To try again later, or with a corrected file, give the asset_id of that asset: it gets a new version, not a double. If clip_add, clip_extract, material_extract or material_update itself answers this, nothing was made: tell the user, and call it again later. |
| `asset.license_invalid` | A license code does not exist for this category: the message lists the codes it takes, and doc_search "asset labels" says what each one allows. Let the user choose among them, then set them with asset_update (licenses), or at the import. After asset_add, clip_extract or material_extract, nothing was made: the new asset cannot take a license of the asset it comes from. Tell the user. |
| `asset.license_conflict` | These licenses cannot be combined: the message names both. For a HUD, they may be those of a HUD it uses. Tell the user, who chooses other licenses (asset_update, licenses) or replaces the HUD used in the HUD studio. After asset_add, clip_extract or material_extract, nothing was made: these licenses are those of the asset given and of what it was made from. |
| `disk_usage.over` | The storage of the account is over its limit. Ask the user to free space or to get more, then call again. |
| `disk_usage.quota_exceeded` | There is not enough storage left for this file. Ask the user to free space or to get more, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### A material of a model as a new texture

Call:

```json
{
  "name": "material_extract",
  "arguments": {
    "asset_id": "$fixture.rigged3d",
    "material": "$fixture.materialName",
    "name": "Worn leather"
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

### Only the normal map of a material, by its index, in a version

Call:

```json
{
  "name": "material_extract",
  "arguments": {
    "asset_id": "$fixture.rigged3d",
    "version": 1,
    "material_index": 0,
    "map": "normal"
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
