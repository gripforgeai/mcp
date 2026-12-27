# asset_add

[Tools reference](README.md) / [My assets and community](assets.md)

**Copy an asset into My assets**

Copy an asset into the assets of the user: one of the community, or one of their own (asset_id). A free copy with its files, that can then be changed. It takes storage, and each call makes a new copy. The description, the images and the publication are not copied. project_id sorts the copy into a project. A community pack comes with the assets it holds, in a project of its own.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `write` |
| Cost | Free |
| Answer | At once |
| Effect | Writes |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Page of the site | Community asset page, Community assets, My assets |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `community_id` | `string` | no | Published version, from asset_search with scope community. Give either community_id or asset_id. |
| `asset_id` | `string` | no | Asset of the space of this key to copy, with its ready versions. Not a pack. Give either community_id or asset_id. |
| `project_id` | `string` | no | Project that takes the copy, from project_list. Left out: no project. Not with a community pack. |
| `name` | `string` | no | Name of the copy. Left out: the same name. Not with asset_id. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `asset` | `object` | yes | The copy. |
| `asset.asset_id` | `string` | yes |  |
| `asset.version` | `integer \| null` | no |  |
| `asset.name` | `string` | yes |  |
| `asset.category` | `string` | yes | 3d, texture, sky, hud, animation… |
| `asset.studio_url` | `string \| null` | no |  |
| `asset.proposal` | `boolean` | no | True for a generated image that is not kept yet. |
| `project_id` | `string \| null` | no | Project of the copy. Null: none. |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `asset.version_not_found` | This version does not exist, or is no longer published. Read the versions with asset_get, or a current community_id with asset_search. |
| `asset.not_found` | There is no such asset in the space of this key. Read its asset_id with asset_search, then call again. |
| `asset.asset_project_not_found` | There is no such project in the space of this key. Read its project_id with project_list, then call again. |
| `asset.pack_copy` | Nothing was copied. A pack of the user is not copied: pack_save with the same items makes a second pack. A community pack takes no project_id: call again without it, then move the pack and its items together with project_save. |
| `disk_usage.over` | The storage of the account is over its limit. Ask the user to free space or to get more, then call again. |
| `disk_usage.quota_exceeded` | There is not enough storage left for this file. Ask the user to free space or to get more, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### Add a published texture

Call:

```json
{
  "name": "asset_add",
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
    "studio_url": "$any",
    "proposal": false
  },
  "project_id": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Add a published texture to a project

Call:

```json
{
  "name": "asset_add",
  "arguments": {
    "community_id": "$fixture.communityTexture",
    "project_id": "$fixture.project"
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
    "studio_url": "$any",
    "proposal": false
  },
  "project_id": "$fixture.project",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Copy one of my models into a project

Call:

```json
{
  "name": "asset_add",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "project_id": "$fixture.project"
  }
}
```

Result:

```json
{
  "asset": {
    "asset_id": "$any",
    "version": "$any",
    "name": "$any",
    "category": "3d",
    "studio_url": "$any",
    "proposal": false
  },
  "project_id": "$fixture.project",
  "warnings": "$any"
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
