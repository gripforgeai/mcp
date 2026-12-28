# asset_get

[Tools reference](README.md) / [My assets and community](assets.md)

**Read an asset**

Asset details: description, tags, kind, licenses, versions, files, images, link of its studio, items of a pack. Give asset_id for an asset of the user, or community_id for a published one. The files are those of the current version. A process adds a version that is not current: give its number to read it. The next process starts from the latest ready version, unless it gets a version_id.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `read` |
| Cost | Free |
| Answer | At once |
| Effect | Reads only |
| Since version | 1.0.0 |
| Page of the site | Asset page, Community asset page |
| Need it answers | Find an asset, own or from the community. Find or publish a HUD asset. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | no | Asset of the space of this key. Give either asset_id or community_id. |
| `community_id` | `string` | no | Published version, from asset_search. Give either asset_id or community_id. |
| `version` | `integer` | no | Version whose files are listed, with asset_id. Left out: the current one. |
| `download_urls` | `boolean` | no | true: give a temporary address to each file listed. Each one counts as a download: choose with roles. |
| `roles` | `string[]` | no | Only the files with these roles. Example: main. Left out: every file. |
| `textures` | `"normal" \| "compressed"` | no | compressed, with asset_id and download_urls: the main GLB of a model with lighter textures (KTX2). The other files stay as they are. |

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
| `community_id` | `string \| null` | no | Published version that was read. Null for an asset of the user. |
| `project_id` | `string \| null` | no | Project of "My assets" it is sorted into. Null: none, or a published asset. |
| `description` | `string \| null` | yes |  |
| `kind` | `string \| null` | yes |  |
| `tags` | `string[]` | yes |  |
| `published_by` | `string \| null` | no | Space that published it. |
| `licenses` | `string[]` | no | Codes of its licenses. Example: cc0. |
| `versions` | `object[]` | yes | The 50 last ones, latest first. Only the one read, for a published asset. |
| `versions[].version` | `integer` | yes |  |
| `versions[].version_id` | `string` | yes | Id of the version: what versionId takes in the params of a generator. |
| `versions[].status` | `"processing" \| "ready" \| "failed"` | yes |  |
| `versions[].is_current` | `boolean` | yes |  |
| `versions[].is_published` | `boolean` | yes |  |
| `versions[].notes` | `string \| null` | no |  |
| `versions[].created_at` | `string` | yes |  |
| `versions[].size_bytes` | `integer` | no | All its files. |
| `versions[].used_by` | `object[]` | no | What uses this version. Only for an asset of the user. |
| `versions[].used_by[].kind` | `string` | yes | pack, hud… |
| `versions[].used_by[].name` | `string \| null` | yes | Null when it is in another space. |
| `versions[].original_removed` | `boolean` | no | true: the user deleted the file it was made from. |
| `versions[].error` | `string \| null` | no | Why it failed. |
| `files` | `object[]` | yes | Files of the version read, with these roles if any were given. |
| `files[].file_id` | `string` | yes |  |
| `files[].name` | `string` | yes |  |
| `files[].role` | `string` | yes | main: the asset itself. compiled: the HUD as the game takes it. Others: original, preview, thumbnail, texture, lod… |
| `files[].map` | `string \| null` | no | Map of a texture (color, normal, roughness, orm…) or face of a sky (px, nx…) that it holds. |
| `files[].content_type` | `string` | yes |  |
| `files[].size_bytes` | `integer` | yes |  |
| `files[].sha256` | `string \| null` | yes |  |
| `files[].url` | `string \| null` | no | Send no key to it. Null when this file cannot be downloaded, or while it is being prepared. Compressed: name, size_bytes and sha256 are its own. |
| `files[].url_expires_at` | `string \| null` | no | ISO 8601. Afterwards, ask for another address. |
| `media` | `object[]` | no | Images and videos of its page, in their order. asset_update (media) changes them. |
| `media[].media_id` | `string` | yes |  |
| `media[].kind` | `"image" \| "video"` | yes |  |
| `media[].url` | `string` | yes | Address of the image, which may expire, or of the page of the video. |
| `media[].caption` | `string \| null` | yes |  |
| `media[].cover` | `boolean` | yes | True for the image shown on the card of the asset. One at most; without one, the first image. |
| `pack_version_id` | `string \| null` | no | Only for a pack of the user: id of the version whose content was read. It is the base_version_id of pack_save. |
| `pack_items` | `object[]` | no | Only for a pack: its content, to read item by item with asset_id and version, or community_id. Both are null for a deleted asset. |
| `pack_items[].asset_id` | `string \| null` | yes | Asset of this space. |
| `pack_items[].community_id` | `string \| null` | yes | Published version of another space. |
| `pack_items[].version` | `integer \| null` | yes |  |
| `pack_items[].name` | `string \| null` | yes |  |
| `pack_items[].category` | `string \| null` | yes |  |
| `pack_items[].licenses` | `string[]` | yes |  |
| `pack_items[].latest_version` | `integer \| null` | no | Its latest ready version: higher than version, the item can be updated. Null in another space. |
| `pack_items[].published` | `boolean` | no | false: once the pack is published, nobody else sees this item. |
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
| `disk_usage.over` | The storage of the account is over its limit. Ask the user to free space or to get more, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |

## Examples

### A model and its files

Call:

```json
{
  "name": "asset_get",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "download_urls": true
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
  "community_id": null,
  "project_id": null,
  "description": null,
  "kind": "$any",
  "tags": [],
  "licenses": [
    "gripforge-only"
  ],
  "versions": [
    {
      "version": 1,
      "version_id": "$any",
      "status": "ready",
      "is_current": true,
      "is_published": false,
      "notes": null,
      "created_at": "$any",
      "size_bytes": "$any",
      "used_by": [],
      "original_removed": false,
      "error": null
    }
  ],
  "files": [
    {
      "file_id": "$any",
      "name": "$any",
      "role": "main",
      "map": null,
      "content_type": "model/gltf-binary",
      "size_bytes": "$any",
      "sha256": "$any",
      "url": "$any",
      "url_expires_at": "$any"
    }
  ],
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### A published texture

Call:

```json
{
  "name": "asset_get",
  "arguments": {
    "community_id": "$fixture.communityTexture"
  }
}
```

Result:

```json
{
  "asset": {
    "asset_id": "$any",
    "version": 1,
    "name": "$any",
    "category": "texture",
    "studio_url": null
  },
  "community_id": "$fixture.communityTexture",
  "description": null,
  "kind": null,
  "tags": [],
  "published_by": "$any",
  "licenses": [
    "cc0"
  ],
  "versions": [
    {
      "version": 1,
      "version_id": "$fixture.communityTexture",
      "status": "ready",
      "is_current": true,
      "is_published": true,
      "notes": null,
      "created_at": "$any"
    }
  ],
  "files": [
    {
      "file_id": "$any",
      "name": "$any",
      "role": "main",
      "map": "$any",
      "content_type": "$any",
      "size_bytes": "$any",
      "sha256": "$any"
    }
  ],
  "media": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### The model alone, with compressed textures

Call:

```json
{
  "name": "asset_get",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "download_urls": true,
    "roles": [
      "main"
    ],
    "textures": "compressed"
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
  "community_id": null,
  "project_id": null,
  "description": null,
  "kind": "$any",
  "tags": [],
  "licenses": [
    "gripforge-only"
  ],
  "versions": [
    {
      "version": 1,
      "version_id": "$any",
      "status": "ready",
      "is_current": true,
      "is_published": false,
      "notes": null,
      "created_at": "$any",
      "size_bytes": "$any",
      "used_by": [],
      "original_removed": false,
      "error": null
    }
  ],
  "files": [
    {
      "file_id": "$any",
      "name": "$any",
      "role": "main",
      "map": null,
      "content_type": "model/gltf-binary",
      "size_bytes": "$any",
      "sha256": "$any",
      "url": "$any",
      "url_expires_at": "$any"
    }
  ],
  "warnings": "$any"
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### What a pack contains

Call:

```json
{
  "name": "asset_get",
  "arguments": {
    "asset_id": "$fixture.pack"
  }
}
```

Result:

```json
{
  "asset": {
    "asset_id": "$fixture.pack",
    "version": 1,
    "name": "$any",
    "category": "pack",
    "studio_url": "$any",
    "proposal": false
  },
  "community_id": null,
  "project_id": "$fixture.project",
  "description": null,
  "kind": null,
  "tags": [],
  "licenses": "$any",
  "versions": "$any",
  "files": [],
  "pack_version_id": "$any",
  "pack_items": [
    {
      "asset_id": "$any",
      "community_id": null,
      "version": 1,
      "name": "$any",
      "category": "3d",
      "licenses": [
        "gripforge-only"
      ],
      "latest_version": "$any",
      "published": "$any"
    },
    {
      "asset_id": "$any",
      "community_id": null,
      "version": 1,
      "name": "$any",
      "category": "texture",
      "licenses": "$any",
      "latest_version": "$any",
      "published": "$any"
    }
  ],
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
