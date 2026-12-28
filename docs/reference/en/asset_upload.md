# asset_upload

[Tools reference](README.md) / [My assets and community](assets.md)

**Upload files**

Upload files of this computer: a new asset (give category and name) or a new version (give asset_id), which does not become the current one. file_path is the main file; files adds the others. analyze only looks at them and advises: do it first. Returns a job of kind import; read it with job_get. Recipe: doc_get mcp/guides/import.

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
| `file_path` | `string` | yes | Absolute path of the main file: the model, the color of a texture, the face px of a sky, or the ZIP. A link is refused. |
| `files` | `object[]` | no | The other files of the same asset, each with file_path or path, and as. They become one asset, never several. |
| `files[].file_path` | `string` | no | Absolute path of another file. |
| `files[].path` | `string` | no | Instead of a file: path of an image inside the main file, a ZIP of maps. Then every map is given this way, color included. |
| `files[].as` | `"color" \| "normal" \| "height" \| "roughness" \| "gloss" \| "metallic" \| "occlusion" \| "opacity" \| "emissive" \| "orm" \| "px" \| "nx" \| "py" \| "ny" \| "pz" \| "nz" \| "blend"` | no | What it is: a map of a texture, a face of a sky, or blend, the Blender source of a model. Needed, except with analyze. |
| `asset_id` | `string` | no | Asset that receives a new version, which does not become the current one. Left out: a new asset. |
| `category` | `string` | no | Needed for a new asset, except pack. Example: 3d, texture, sky, hud, animation, vfx, image, sound. |
| `name` | `string` | no | Needed for a new asset. |
| `kind` | `string` | no | New asset only: main type inside the category. Example: humanoid. |
| `tags` | `string[]` | no | New asset only. |
| `notes` | `string` | no | What this version changes. |
| `normal_format` | `"opengl" \| "directx"` | no | Convention of the normal map sent. Needed when there is one: ask the user rather than guess. |
| `uses` | `string[]` | no | HUD only: version_id of each HUD it uses, from an analysis or asset_get. Left out: those of the version before. |
| `analyze` | `boolean` | no | true: only looks at the files. No asset is made: the job gives advice in result.values. Then call again without it, same files. |
| `analysis_id` | `string` | no | New asset only: id of the job of the analysis of these files. What it measured is kept. |
| `origin` | `object` | no | New asset only: where the file comes from, as the user says. Never invent it: an analysis may suggest it. |
| `origin.author` | `string` | no | Who made it. |
| `origin.license` | `string` | no | License of the file as received. Example: CC-BY-4.0. |
| `origin.copyright` | `string` | no | Copyright notice. |
| `origin.ai_made` | `"yes" \| "no" \| "unknown"` | no | Made by an AI. |
| `origin.ai_tool` | `string` | no | AI or software that made it. |
| `licenses` | `string[]` | no | New asset only: license codes chosen by the user, which add up. Left out: gripforge-only, which can be published; private-only cannot. |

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
| `upload.type_refused` | This type of file is not accepted. Convert the file to one of the types given in the message, then send it with upload_start, or asset_upload in the local package. For an image of an asset page, import nothing: call media_upload, or upload_start with use: media, again with a PNG, JPEG or WebP image. |
| `upload.too_large` | The file is over the size given in the message. Make it lighter, then send it again with upload_start, or asset_upload in the local package. For an image of an asset page, with media_upload, or upload_start with use: media. |
| `upload.not_found` | Do not send the file again at once: this upload may already have become an asset. Look first with job_list, then asset_search. Only if nothing is there, it was cleaned up or never existed: start again with upload_start, or asset_upload in the local package. For an image of an asset page, look at the page with asset_get instead; if it is not there, send it again with media_upload, or upload_start with use: media. |
| `upload.incomplete` | Some parts are missing. Send every part to its address, then call again with the same upload_id: upload_finish for a file to import, asset_update (media) for an image of an asset page. In the local package: call asset_upload again, or media_upload for an image of a page. |
| `upload.not_pending` | This upload is already finished or refused. Look for its import with job_list, then its asset with asset_search, before sending the file again. For an image of an asset page, look at the page with asset_get instead; if it is not there, send it again with media_upload, or upload_start with use: media. |
| `upload.content_refused` | The content of the file does not match its type, and the upload was removed. Check the file, then start again with upload_start, or asset_upload in the local package. For an image of an asset page, with media_upload, or upload_start with use: media. |
| `transfer.failed` | The file was not used: no asset was made, and nothing was written on the computer. Check the internet connection, then call again with the same arguments. |
| `asset.not_found` | There is no such asset in the space of this key. Read its asset_id with asset_search, then call again. |
| `asset.category_not_found` | Use a category of the site, such as 3d, texture, sky, hud, animation, image or sound: the message lists them, and doc_search "asset labels" gives their main types and licenses. If asset_add, clip_extract, material_extract or pack_save answers this, nothing was made: the site has closed the category that the new asset needs. Tell the user. |
| `asset.kind_category` | Use a main type of this category, or leave "kind" out: the message lists those it takes, and doc_search "asset labels" lists them for every category. If asset_add answers this, nothing was made: the site has closed the main type of the asset to copy. Tell the user. |
| `asset.format_to_convert` | This category does not take this format. Send a file in a format given in the message, or choose the category that fits the file. |
| `asset.pack_route` | A pack is made from assets, not from a file: pack_save. For a file, use the category that fits it. |
| `asset.hud_image` | Nothing was made: a HUD is a ZIP, not a picture. To keep this picture as a HUD concept, finish the same upload (or call asset_upload again) as a new asset, with category: image and tags: \["hud"\], and without asset_id. |
| `asset.vfx_invalid` | Nothing was made. Correct in the file what the message lists, then send the corrected file as a new upload. |
| `asset.sky_shape` | Nothing was made: a sky is a sphere (a panorama twice as wide as high, 2:1) or a cube (six faces). Send a file of that shape as a new upload. If it is a plain texture, finish the same upload (or call asset_upload again) as a new asset, with category: texture, and without asset_id. |
| `asset.conversion_unavailable` | Do not send the file again at once: files cannot be converted for the moment. Look first with job_list and asset_search whether the asset was made, tell the user, and try later. If material_extract answers this, nothing was made: call it again later. |
| `asset.conversion_failed` | Do not send the file again by yourself. The asset may be there, with a failed version: look with asset_search. Tell the user what the message says. To try again later, or with a corrected file, give the asset_id of that asset: it gets a new version, not a double. If clip_add, clip_extract, material_extract or material_update itself answers this, nothing was made: tell the user, and call it again later. |
| `asset.analysis_unavailable` | Nothing was made: files cannot be analysed for the moment. The uploads are kept. Import them without analysis: call again without analyze, and say yourself what each file is. |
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

### Look at the files before importing them

Call:

```json
{
  "name": "asset_upload",
  "arguments": {
    "file_path": "/projects/castle/bricks_color.png",
    "files": [
      {
        "file_path": "/projects/castle/bricks_normal.png"
      }
    ],
    "analyze": true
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

`$any` stands for any value.

### A texture from separate maps, with its origin and its licenses

Call:

```json
{
  "name": "asset_upload",
  "arguments": {
    "file_path": "/projects/castle/bricks_color.png",
    "files": [
      {
        "file_path": "/projects/castle/bricks_normal.png",
        "as": "normal"
      },
      {
        "file_path": "/projects/castle/bricks_roughness.png",
        "as": "roughness"
      }
    ],
    "normal_format": "opengl",
    "category": "texture",
    "name": "Old bricks",
    "analysis_id": "$fixture.analysis",
    "origin": {
      "license": "CC-BY-4.0",
      "ai_made": "no"
    },
    "licenses": [
      "cc-by-4.0"
    ]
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
    "title": "Old bricks",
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

### A texture from a ZIP of maps

Call:

```json
{
  "name": "asset_upload",
  "arguments": {
    "file_path": "/projects/castle/bricks.zip",
    "files": [
      {
        "path": "bricks_color.png",
        "as": "color"
      },
      {
        "path": "bricks_orm.png",
        "as": "orm"
      }
    ],
    "category": "texture",
    "name": "Old bricks"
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
    "title": "Old bricks",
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

### A sky from its six faces

Call:

```json
{
  "name": "asset_upload",
  "arguments": {
    "file_path": "/projects/castle/evening_px.png",
    "files": [
      {
        "file_path": "/projects/castle/evening_nx.png",
        "as": "nx"
      },
      {
        "file_path": "/projects/castle/evening_py.png",
        "as": "py"
      },
      {
        "file_path": "/projects/castle/evening_ny.png",
        "as": "ny"
      },
      {
        "file_path": "/projects/castle/evening_pz.png",
        "as": "pz"
      },
      {
        "file_path": "/projects/castle/evening_nz.png",
        "as": "nz"
      }
    ],
    "category": "sky",
    "name": "Evening"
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
    "title": "Evening",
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

### A model with its Blender source

Call:

```json
{
  "name": "asset_upload",
  "arguments": {
    "file_path": "/projects/castle/well.glb",
    "files": [
      {
        "file_path": "/projects/castle/well.blend",
        "as": "blend"
      }
    ],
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

### A HUD that uses another one

Call:

```json
{
  "name": "asset_upload",
  "arguments": {
    "file_path": "/projects/castle/inventory.zip",
    "category": "hud",
    "name": "Inventory",
    "uses": [
      "$fixture.hudVersion"
    ]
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
    "title": "Inventory",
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
