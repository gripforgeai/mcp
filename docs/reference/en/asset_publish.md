# asset_publish

[Tools reference](README.md) / [My assets and community](assets.md)

**Publish or withdraw an asset**

> **Planned.** This tool is not available yet.

Publish one version of an asset to the community, where anyone may see it and add it to their assets, or withdraw it. Ask the user before publishing. Copies already added by others stay after a withdrawal.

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
| `asset.version` | `integer \| null` | no | Version number. |
| `asset.name` | `string` | yes |  |
| `asset.category` | `string` | yes | 3d, texture, sky, hud, animation… |
| `asset.studio_url` | `string \| null` | no | Studio page of this asset. |
| `asset.proposal` | `boolean` | no | True for a generated image that is not kept yet. |
| `published` | `boolean` | yes |  |
| `community_id` | `string \| null` | yes | Null once withdrawn. |
| `url` | `string \| null` | yes | Public page. Null once withdrawn. |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes | Stable code. |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes | What to do about it. |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `asset.not_found` | There is no such asset in the space of this key. Read its asset_id with asset_search, then call again. |
| `asset.version_not_found` | This version does not exist, or is no longer published. Read the versions with asset_get, or a current community_id with asset_search. |
| `asset.version_not_ready` | This version is still being prepared, or its preparation failed. Read its status with asset_get, then use a version that is ready. |
| `asset.license_private` | The license of this asset keeps it private. Tell the user: only they can choose another license, in the page of the asset. |
| `asset.license_conflict` | The licenses of this HUD and of the HUDs it uses cannot be combined: the message names both. Tell the user: only they can change a license, or replace the HUD used, on the site. |
| `asset.hud_use_unpublished` | This HUD uses another one that is not published. With the agreement of the user, publish the one named in the message first, then call again. |
| `asset.hud_use_unavailable` | This HUD uses another one that is no longer published. The user must replace it in the HUD studio, then publish the new version. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in the account page of https://gripforge.ai. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | This service is not available right now and nothing was charged. Tell the user and try again later. |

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
