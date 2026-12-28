# asset_publish

[Tools reference](README.md) / [My assets and community](assets.md)

**Publish or withdraw an asset**

Publish one version of an asset to the community, where anyone may see and add it, or withdraw it. First the user chooses its licenses; then get a clear yes from the user for this asset and version. Imported file: have them confirm the right to share it. Pack: tell them the items nobody else will see. Copies stay after withdrawal. Recipe: doc_get mcp/guides/publish.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `publish` |
| Cost | Free |
| Answer | At once |
| Effect | Writes |
| Called twice with the same arguments | Same effect as once |
| Since version | 1.0.0 |
| Page of the site | Asset page |
| Need it answers | Find or publish a HUD asset. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | yes | Asset of the space of this key, from asset_search. |
| `version` | `integer` | yes | Version to publish or withdraw. asset_get lists them. |
| `published` | `boolean` | yes | true: publish. false: withdraw. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `asset` | `object` | yes | The asset, with the version published or withdrawn. |
| `asset.asset_id` | `string` | yes |  |
| `asset.version` | `integer \| null` | no |  |
| `asset.name` | `string` | yes |  |
| `asset.category` | `string` | yes | 3d, texture, sky, hud, animation… |
| `asset.studio_url` | `string \| null` | no |  |
| `asset.proposal` | `boolean` | no | True for a generated image that is not kept yet. |
| `published` | `boolean` | yes |  |
| `community_id` | `string \| null` | yes | Null once withdrawn. |
| `url` | `string \| null` | yes | Public page. Null once withdrawn. |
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
| `asset.license_private` | Nothing was published: this asset has the license private-only, which forbids it. Tell the user. If they choose other licenses, set them with asset_update (licenses), then publish again. |
| `asset.license_invalid` | A license code does not exist for this category: the message lists the codes it takes, and doc_search "asset labels" says what each one allows. Let the user choose among them, then set them with asset_update (licenses), or at the import. After asset_add, clip_extract or material_extract, nothing was made: the new asset cannot take a license of the asset it comes from. Tell the user. |
| `asset.license_conflict` | These licenses cannot be combined: the message names both. For a HUD, they may be those of a HUD it uses. Tell the user, who chooses other licenses (asset_update, licenses) or replaces the HUD used in the HUD studio. After asset_add, clip_extract or material_extract, nothing was made: these licenses are those of the asset given and of what it was made from. |
| `asset.license_source` | Nothing changed: a version holds content taken from other assets, an animation or a texture for instance, and the asset must have their licenses; the message names the missing ones. Tell the user. If private-only is among them, do not add it: the asset cannot be published with this content. Otherwise, to publish: if the user agrees, add them with asset_update (licenses), then publish again. A license that a published version needs cannot be taken off. |
| `asset.hud_use_unpublished` | This HUD uses another one that is not published. With the agreement of the user, publish the one named in the message first, then call again. |
| `asset.hud_use_unavailable` | This HUD uses another one that is no longer published. The user must replace it in the HUD studio, then publish the new version. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### Publish the first version

Call:

```json
{
  "name": "asset_publish",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "version": 1,
    "published": true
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
    "studio_url": "$any"
  },
  "published": true,
  "community_id": "$any",
  "url": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Withdraw it

Call:

```json
{
  "name": "asset_publish",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "version": 1,
    "published": false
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
    "studio_url": "$any"
  },
  "published": false,
  "community_id": null,
  "url": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
