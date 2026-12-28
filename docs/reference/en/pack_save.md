# pack_save

[Tools reference](README.md) / [My assets and community](assets.md)

**Create a pack or replace its content**

Create a pack, or replace the whole content of one: items is the new list, in order. A pack takes assets of one same project, and no pack. To change a pack, give back the pack_version_id read with asset_get: a pack changed since is refused. The version written is not current: asset_update makes it so, if the user accepts. Recipe: doc_get mcp/guides/packs.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `write` |
| Cost | Free |
| Answer | At once |
| Effect | Writes |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Page of the site | My assets |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `pack_id` | `string` | no | asset_id of the pack to change, with base_version_id. Left out: a new pack, which needs name. |
| `base_version_id` | `string` | no | With pack_id: the pack_version_id of the asset_get answer that items come from, or of the last pack_save. It must be the latest version of the pack. |
| `name` | `string` | no | Name of the new pack. Not with pack_id: asset_update renames. |
| `items` | `object[]` | yes | The whole content, in order: what is left out leaves the pack. |
| `items[].asset_id` | `string` | yes | Asset of the space of this key. Not a pack, unless the pack already holds it. |
| `items[].version` | `integer \| null` | yes | Ready version that the pack shows. null: the latest ready one. Give the number read in pack_items to leave an item as it is. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `asset` | `object` | yes | The pack, with the version written. |
| `asset.asset_id` | `string` | yes |  |
| `asset.version` | `integer \| null` | no |  |
| `asset.name` | `string` | yes |  |
| `asset.category` | `string` | yes | 3d, texture, sky, hud, animation… |
| `asset.studio_url` | `string \| null` | no |  |
| `asset.proposal` | `boolean` | no | True for a generated image that is not kept yet. |
| `pack_version_id` | `string` | yes | Id of the version written: the base_version_id of the next change. |
| `is_current` | `boolean` | yes | false: the pack still shows its content of before, until asset_update gets current_version. |
| `project_id` | `string` | yes | Project of the pack: the one of its items. |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `asset.not_found` | There is no such asset in the space of this key. Read its asset_id with asset_search, then call again. |
| `asset.not_a_pack` | Nothing was written: pack_id is not a pack. Find the pack with asset_search and category pack, or leave pack_id out to create one. |
| `asset.pack_changed` | Nothing was written: the pack has a version later than the one given in base_version_id, so its content is no longer the one read. Read the pack again with asset_get and the number of the latest version of versions, apply the change to these pack_items, then call again with the pack_version_id read. |
| `asset.pack_project_mismatch` | Nothing was written: the items of a pack are all in one same project, and none is in no project. asset_get gives the project_id of each. Sort them into one project with project_save, after a clear yes from the user if they leave another one; an asset that is used elsewhere is copied into the project with asset_add instead, which takes storage. |
| `asset.pack_version_invalid` | Nothing was written: the version given for an item does not exist or is not ready; "fields" says which item. Read its versions with asset_get, or give null for the latest ready one. |
| `asset.pack_nested` | Nothing was written: a pack is not added to a pack; "fields" says which item. Take it out of items, or list the assets that it holds instead. |
| `asset.pack_item_not_found` | Nothing was written: an item is not an asset of the space of this key; "fields" says which one. Take it out of items, or copy it first with asset_add when it is a published asset. |
| `asset.category_not_found` | Use a category of the site, such as 3d, texture, sky, hud, animation, image or sound: the message lists them, and doc_search "asset labels" gives their main types and licenses. If asset_add, clip_extract, material_extract or pack_save answers this, nothing was made: the site has closed the category that the new asset needs. Tell the user. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### Create a pack from two assets of one project

Call:

```json
{
  "name": "pack_save",
  "arguments": {
    "name": "Castle walls",
    "items": [
      {
        "asset_id": "$fixture.asset3d",
        "version": null
      },
      {
        "asset_id": "$fixture.texture",
        "version": 1
      }
    ]
  }
}
```

Result:

```json
{
  "asset": {
    "asset_id": "$any",
    "version": 1,
    "name": "Castle walls",
    "category": "pack",
    "studio_url": "$any",
    "proposal": false
  },
  "pack_version_id": "$any",
  "is_current": true,
  "project_id": "$fixture.project",
  "warnings": "$any"
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Bring one item to its latest version, and leave the other as it is

Call:

```json
{
  "name": "pack_save",
  "arguments": {
    "pack_id": "$fixture.pack",
    "base_version_id": "$fixture.packVersion",
    "items": [
      {
        "asset_id": "$fixture.asset3d",
        "version": null
      },
      {
        "asset_id": "$fixture.texture",
        "version": 1
      }
    ]
  }
}
```

Result:

```json
{
  "asset": {
    "asset_id": "$fixture.pack",
    "version": 2,
    "name": "$any",
    "category": "pack",
    "studio_url": "$any",
    "proposal": false
  },
  "pack_version_id": "$any",
  "is_current": false,
  "project_id": "$fixture.project",
  "warnings": "$any"
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Reorder the items, at the versions they have

Call:

```json
{
  "name": "pack_save",
  "arguments": {
    "pack_id": "$fixture.pack",
    "base_version_id": "$fixture.packVersion",
    "items": [
      {
        "asset_id": "$fixture.texture",
        "version": 1
      },
      {
        "asset_id": "$fixture.asset3d",
        "version": 1
      }
    ]
  }
}
```

Result:

```json
{
  "asset": {
    "asset_id": "$fixture.pack",
    "version": "$any",
    "name": "$any",
    "category": "pack",
    "studio_url": "$any",
    "proposal": false
  },
  "pack_version_id": "$any",
  "is_current": false,
  "project_id": "$fixture.project",
  "warnings": "$any"
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
