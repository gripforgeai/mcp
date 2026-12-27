# asset_download

[Tools reference](README.md) / [My assets and community](assets.md)

**Download an asset**

Save the files of an asset in a folder of this computer. Give asset_id for an asset of the user, or community_id for a published one. Each file is checked before it takes its place. A file that is already there is never replaced, unless overwrite is true. Recipe: doc_get mcp/guides/export.

|  |  |
| --- | --- |
| Runs | On your machine, in the npm package |
| Scope of the key | `read` |
| Cost | Free |
| Answer | At once |
| Effect | Writes |
| Called twice with the same arguments | Same effect as once |
| Since version | 1.0.0 |
| Page of the site | 3D model studio |
| Need it answers | Find an asset, own or from the community. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | no | Asset of the space of this key. Give either asset_id or community_id. |
| `community_id` | `string` | no | Published version, from asset_search. Give either asset_id or community_id. |
| `version` | `integer` | no | Version to save, with asset_id. Left out: the current one. |
| `folder` | `string` | yes | Absolute path of an existing folder. Nothing is written outside it. |
| `roles` | `string[]` | no | Only the files with these roles, as asset_get gives them. main: the asset itself. compiled: the HUD as the game takes it. Left out: every file. |
| `textures` | `"normal" \| "compressed"` | no | compressed, with asset_id: the main GLB of a model with lighter textures (KTX2). The other files stay as they are. |
| `overwrite` | `boolean` | no | true: replace the files of the same name. Get the agreement of the user first. |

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
| `files` | `object[]` | yes | Files saved. |
| `files[].file_id` | `string` | yes |  |
| `files[].role` | `string` | yes |  |
| `files[].path` | `string` | yes | Where the file was saved. |
| `files[].size_bytes` | `integer` | yes |  |
| `files[].sha256` | `string` | yes | Fingerprint of what was saved. |
| `files[].verified` | `boolean` | yes | False when GripForge gave no fingerprint: only the size was then checked. |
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
| `asset.file_not_downloadable` | Read the status of the version with asset_get. While it is being prepared, wait; otherwise calling again would change nothing: tell the user which file is concerned, the page of the asset on https://gripforge.ai shows it. With roles, the other files can still be saved. |
| `asset.compressed_preparing` | The compressed copy of this model is being made. Wait a minute, then call again with the same arguments. If it lasts, or the user cannot wait, take the normal model with textures: normal. |
| `asset.compressed_unavailable` | The compressed copy of this model cannot be made for the moment. Do not ask for it again at once: take the normal model with textures: normal, and tell the user. |
| `file.exists` | None of these files was replaced, but others of this asset may already be saved. Choose another folder, or get the agreement of the user to replace these files, then call again with overwrite: true. |
| `file.write_failed` | Check that the disk has room left and that this folder can be written, or choose another folder, then call again. |
| `transfer.failed` | The file was not used: no asset was made, and nothing was written on the computer. Check the internet connection, then call again with the same arguments. |
| `disk_usage.over` | The storage of the account is over its limit. Ask the user to free space or to get more, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |

## Examples

### The model, without its other files

Call:

```json
{
  "name": "asset_download",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "folder": "/projects/castle/assets",
    "roles": [
      "main"
    ]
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
  "files": [
    {
      "file_id": "$any",
      "role": "main",
      "path": "/projects/castle/assets/well.glb",
      "size_bytes": "$any",
      "sha256": "$any",
      "verified": true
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
  "name": "asset_download",
  "arguments": {
    "community_id": "$fixture.communityTexture",
    "folder": "/projects/castle/assets"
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
  "files": [
    {
      "file_id": "$any",
      "role": "main",
      "path": "/projects/castle/assets/stone.ktx2",
      "size_bytes": "$any",
      "sha256": "$any",
      "verified": true
    }
  ],
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### The model alone, with compressed textures

Call:

```json
{
  "name": "asset_download",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "folder": "/projects/castle/assets",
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
  "files": [
    {
      "file_id": "$any",
      "role": "main",
      "path": "/projects/castle/assets/well-ktx2.glb",
      "size_bytes": "$any",
      "sha256": "$any",
      "verified": "$any"
    }
  ],
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
