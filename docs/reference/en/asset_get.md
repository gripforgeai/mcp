# asset_get

[Tools reference](README.md) / [My assets and community](assets.md)

**Read an asset**

Asset details: description, tags, kind, versions, files, and the link of its studio. Give asset_id for an asset of the user, or community_id for a published one. Without version, the files are those of the current one: after a process, give the number of the new version. licenses comes with community_id only. download_urls adds a temporary address to each file that may be downloaded.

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
| `download_urls` | `boolean` | no | true: give an address to each file. |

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
| `description` | `string \| null` | yes |  |
| `kind` | `string \| null` | yes |  |
| `tags` | `string[]` | yes |  |
| `published_by` | `string \| null` | no | Space that published it. |
| `licenses` | `string[]` | no |  |
| `versions` | `object[]` | yes | The 20 last ones, latest first. Only the one read, for a published asset. |
| `versions[].version` | `integer` | yes |  |
| `versions[].status` | `"processing" \| "ready" \| "failed"` | yes |  |
| `versions[].is_current` | `boolean` | yes |  |
| `versions[].is_published` | `boolean` | yes |  |
| `versions[].notes` | `string \| null` | no |  |
| `versions[].created_at` | `string` | yes |  |
| `files` | `object[]` | yes | Files of the version read. |
| `files[].file_id` | `string` | yes |  |
| `files[].name` | `string` | yes |  |
| `files[].role` | `string` | yes | main: the asset itself. Others: original, preview, thumbnail, texture, lod… |
| `files[].content_type` | `string` | yes |  |
| `files[].size_bytes` | `integer` | yes |  |
| `files[].sha256` | `string \| null` | yes |  |
| `files[].url` | `string \| null` | no | Send no key to it. Null when this file cannot be downloaded, or while its version is being prepared. |
| `files[].url_expires_at` | `string \| null` | no | ISO 8601. |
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
  "description": null,
  "kind": "$any",
  "tags": [],
  "versions": [
    {
      "version": 1,
      "status": "ready",
      "is_current": true,
      "is_published": false,
      "notes": null,
      "created_at": "$any"
    }
  ],
  "files": [
    {
      "file_id": "$any",
      "name": "$any",
      "role": "main",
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
      "content_type": "$any",
      "size_bytes": "$any",
      "sha256": "$any"
    }
  ],
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
