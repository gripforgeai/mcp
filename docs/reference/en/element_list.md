# element_list

[Tools reference](README.md) / [My assets and community](assets.md)

**List the elements of a model**

Elements inside a 3D model or an animation: clips, skeleton and bones, materials and their maps, LOD levels, weapon grip, face shapes. They are all in its main GLB file: asset_get lists the files, this tool what that file holds. Export: clip_extract, material_extract. Import: clip_add, material_update. Recipe: doc_get mcp/guides/elements.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `read` |
| Cost | Free |
| Answer | At once |
| Effect | Reads only |
| Since version | 1.0.0 |
| Page of the site | 3D model studio, Animation studio |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | yes | 3D model or animation of the space of this key, from asset_search. |
| `version` | `integer` | no | Version read. Left out: the current one. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `asset` | `object` | yes |  |
| `asset.asset_id` | `string` | yes |  |
| `asset.version` | `integer \| null` | no |  |
| `asset.name` | `string` | yes |  |
| `asset.category` | `string` | yes | 3d, texture, sky, hud, animation… |
| `asset.studio_url` | `string \| null` | no |  |
| `asset.proposal` | `boolean` | no | True for a generated image that is not kept yet. |
| `clips` | `object[]` | yes |  |
| `clips[].name` | `string` | yes |  |
| `clips[].duration_s` | `number` | yes |  |
| `clips[].loop` | `boolean` | yes |  |
| `clips[].root_motion` | `boolean` | yes | true: the body moves forward, not on the spot. |
| `clips[].kind` | `string \| null` | yes | idle, walk, run, attack, hit, death, jump, reload, crouch… Null: not recognised. |
| `skeleton` | `object \| null` | yes | Null without bones. bones: the GripForge names set at import (biped-gripforge-v1 for a humanoid); a custom rig keeps its own. |
| `skeleton.rig` | `string \| null` | yes | humanoid, quadruped, bird or custom. Null: not known. |
| `skeleton.bones` | `string[]` | yes |  |
| `materials` | `object[]` | yes |  |
| `materials[].index` | `integer` | yes | Its rank in the file: it tells one material, even without a name. |
| `materials[].name` | `string \| null` | yes | Null: it has no name. Two materials may have the same. |
| `materials[].maps` | `string[]` | yes | Images it has: color, normal, orm, occlusion, emissive… Empty: a plain colour. |
| `lods` | `object[]` | yes | Levels of detail in the file, 0 first. Empty: none. |
| `lods[].level` | `integer` | yes |  |
| `lods[].triangles` | `integer` | yes |  |
| `grip` | `boolean` | yes | true: the file says where a hand holds it. |
| `face_shapes` | `integer` | yes | Number of face shapes. 0: no face to animate. |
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
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |

## Examples

### A rigged model and what it holds

Call:

```json
{
  "name": "element_list",
  "arguments": {
    "asset_id": "$fixture.rigged3d"
  }
}
```

Result:

```json
{
  "asset": {
    "asset_id": "$fixture.rigged3d",
    "version": "$any",
    "name": "$any",
    "category": "3d",
    "studio_url": "$any",
    "proposal": false
  },
  "clips": [
    {
      "name": "walk",
      "duration_s": "$any",
      "loop": true,
      "root_motion": "$any",
      "kind": "walk"
    },
    {
      "name": "run",
      "duration_s": "$any",
      "loop": "$any",
      "root_motion": "$any",
      "kind": "run"
    }
  ],
  "skeleton": {
    "rig": "humanoid",
    "bones": "$any"
  },
  "materials": [
    {
      "index": 0,
      "name": "$any",
      "maps": "$any"
    }
  ],
  "lods": "$any",
  "grip": "$any",
  "face_shapes": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### A model with neither skeleton nor clip

Call:

```json
{
  "name": "element_list",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "version": 1
  }
}
```

Result:

```json
{
  "asset": {
    "asset_id": "$fixture.asset3d",
    "version": 1,
    "name": "$any",
    "category": "3d",
    "studio_url": "$any",
    "proposal": false
  },
  "clips": [],
  "skeleton": null,
  "materials": "$any",
  "lods": [],
  "grip": false,
  "face_shapes": 0,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
