# asset_delete

[Tools reference](README.md) / [My assets and community](assets.md)

**Delete versions of an asset**

> **Planned.** This tool is not available yet.

Delete for good a version of an asset, its old versions, or the original file of a version. Two steps. Without confirm, nothing is deleted: the answer lists what would go, what stays and why, and what will no longer be possible. Show it, get a clear yes from the user, then call again with the confirm it gave. Never the current, published or used version. A whole asset: target asset gives the link.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `delete` |
| Cost | Free |
| Answer | At once |
| Effect | Deletes or stops something |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Page of the site | Asset page |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | yes | Asset of the space of this key, from asset_search. |
| `target` | `"version" \| "old_versions" \| "original" \| "asset"` | yes | version: one version. old_versions: several, with keep_last or before. original: only the original file of a version. asset: nothing is deleted, see url. |
| `version` | `integer` | no | With version or original: the number of the version, from asset_get. Never with old_versions. |
| `keep_last` | `integer` | no | With old_versions: keeps this many of the latest versions. Give either keep_last or before. |
| `before` | `integer` | no | With old_versions: deletes the versions whose number is lower. Give either keep_last or before. |
| `confirm` | `string` | no | Left out: a preview. To delete: the confirm of the preview that the user accepted, with the same arguments. An empty one is refused. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `deleted` | `boolean` | yes | false: a preview, nothing was deleted. true: removed is gone for good. |
| `removed` | `object[]` | yes | What is deleted, or would be: a whole version, or only its original file. |
| `removed[].version` | `integer` | yes |  |
| `removed[].version_id` | `string` | yes |  |
| `removed[].size_bytes` | `integer` | yes | Space it frees. |
| `removed[].notes` | `string \| null` | yes |  |
| `removed[].files` | `string[]` | yes | Names of the files deleted. |
| `kept` | `object[]` | yes | The versions that stay, and why. |
| `kept[].version` | `integer` | yes |  |
| `kept[].reasons` | `string[]` | yes | current, published, used, processing, busy (a work reads it), not_targeted. Any other value: newer than this list. |
| `kept[].used_by` | `object[]` | yes |  |
| `kept[].used_by[].kind` | `string` | yes | pack, hud… |
| `kept[].used_by[].name` | `string \| null` | yes | Null when it is in another space. |
| `lost` | `string[]` | yes | What will no longer be possible afterwards, in sentences: tell them to the user before they say yes. |
| `freed_bytes` | `integer` | yes |  |
| `confirm` | `string \| null` | yes | Preview: what to send back to delete exactly this. Null when nothing can be deleted, or once it is done. |
| `url` | `string \| null` | yes | With target asset: the page where the user deletes the whole asset. Null otherwise. |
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
| `asset.version_current` | Nothing was deleted: this is the current version. If the user wants it gone, make another ready version current with asset_update (current_version), then read a new preview. |
| `asset.version_published` | Nothing was deleted: this version is published. With the agreement of the user, withdraw it with asset_publish, then read a new preview. Copies already added to other spaces stay. |
| `asset.version_in_use` | Nothing was deleted: a pack or a HUD uses this version. The preview names them in kept (used_by). Tell the user. A pack: pack_save writes its content without this version, or with another one; once the user accepts, asset_update makes that new version of the pack the current one (current_version); then asset_delete, on the pack, takes off its versions that still hold it. A HUD: the user changes it first, on the site. |
| `asset.version_processing` | Nothing was deleted: this version is still being prepared, or a generation is reading it. Follow the work with job_list, then read a new preview once it has ended. |
| `asset.original_not_found` | Nothing was deleted: this version has no original file, or it was already deleted (original_removed in asset_get). There is nothing to free here. |
| `asset.original_busy` | Nothing was deleted: a work is reading this original. Follow it with job_list, then read a new preview once it has ended. |
| `asset.original_only_file` | Nothing was deleted: the original is the only file of this version, which would be left empty. To free its space, delete the version itself (target version), if the user agrees. |
| `asset.delete_changed` | Nothing was deleted: what would be deleted is no longer what the user accepted. Call again without confirm, show the new preview to the user, and get a new clear yes. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### Preview: what deleting one version would remove

Call:

```json
{
  "name": "asset_delete",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "target": "version",
    "version": 2
  }
}
```

Result:

```json
{
  "deleted": false,
  "removed": [
    {
      "version": 2,
      "version_id": "$any",
      "size_bytes": "$any",
      "notes": "$any",
      "files": "$any"
    }
  ],
  "kept": [],
  "lost": "$any",
  "freed_bytes": "$any",
  "confirm": "$any",
  "url": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Delete it, once the user has said yes to that preview

Call:

```json
{
  "name": "asset_delete",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "target": "version",
    "version": 2,
    "confirm": "$fixture.deleteConfirm"
  }
}
```

Result:

```json
{
  "deleted": true,
  "removed": [
    {
      "version": 2,
      "version_id": "$any",
      "size_bytes": "$any",
      "notes": "$any",
      "files": "$any"
    }
  ],
  "kept": [],
  "lost": "$any",
  "freed_bytes": "$any",
  "confirm": null,
  "url": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Preview: keep the two latest versions

Call:

```json
{
  "name": "asset_delete",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "target": "old_versions",
    "keep_last": 2
  }
}
```

Result:

```json
{
  "deleted": false,
  "removed": "$any",
  "kept": "$any",
  "lost": "$any",
  "freed_bytes": "$any",
  "confirm": "$any",
  "url": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Preview: the versions before the third one

Call:

```json
{
  "name": "asset_delete",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "target": "old_versions",
    "before": 3
  }
}
```

Result:

```json
{
  "deleted": false,
  "removed": "$any",
  "kept": "$any",
  "lost": "$any",
  "freed_bytes": "$any",
  "confirm": "$any",
  "url": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Preview: only the original file of a version, even a published one

Call:

```json
{
  "name": "asset_delete",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "target": "original",
    "version": 1
  }
}
```

Result:

```json
{
  "deleted": false,
  "removed": [
    {
      "version": 1,
      "version_id": "$any",
      "size_bytes": "$any",
      "notes": "$any",
      "files": "$any"
    }
  ],
  "kept": [],
  "lost": "$any",
  "freed_bytes": "$any",
  "confirm": "$any",
  "url": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### A whole asset: the link to give to the user

Call:

```json
{
  "name": "asset_delete",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "target": "asset"
  }
}
```

Result:

```json
{
  "deleted": false,
  "removed": [],
  "kept": [],
  "lost": [],
  "freed_bytes": 0,
  "confirm": null,
  "url": "$any",
  "warnings": [
    {
      "code": "asset.delete_on_site",
      "message": "$any",
      "how_to_fix": "$any"
    }
  ]
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
