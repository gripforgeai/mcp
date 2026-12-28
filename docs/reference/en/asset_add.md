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
| `asset.category_not_found` | Use a category of the site, such as 3d, texture, sky, hud, animation, image or sound: the message lists them, and doc_search "asset labels" gives their main types and licenses. If asset_add, clip_extract, material_extract or pack_save answers this, nothing was made: the site has closed the category that the new asset needs. Tell the user. |
| `asset.kind_category` | Use a main type of this category, or leave "kind" out: the message lists those it takes, and doc_search "asset labels" lists them for every category. If asset_add answers this, nothing was made: the site has closed the main type of the asset to copy. Tell the user. |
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
