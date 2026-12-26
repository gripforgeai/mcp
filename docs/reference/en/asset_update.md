# asset_update

[Tools reference](README.md) / [My assets and community](assets.md)

**Change or keep an asset**

Change name, description, tags, category, main type (kind), licenses or current version of an asset, or a version's note. model3d.autorig takes kinds humanoid, mob, creature; the studio's face tab, a character (kind humanoid or tag character). A new version is not current: current_version makes it so, if the user accepts. keep saves a proposed image. Images: on the site. Pack content: pack_save.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `write` |
| Cost | Free |
| Answer | At once |
| Effect | Writes |
| Called twice with the same arguments | Same effect as once |
| Since version | 1.0.0 |
| Page of the site | Edit an asset, Asset page, Create a 3D model |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | yes | Asset of the space of this key, from asset_search. What is left out does not change. |
| `name` | `string` | no | New name. |
| `description` | `string \| null` | no | New description, in the language of the account. null removes it. |
| `tags` | `string[]` | no | Replaces the whole list. With keep: added to it, and at least one is needed. |
| `category` | `string` | no | Moves the asset to this category, except pack. The kind must suit it: give kind too, or null. |
| `kind` | `string \| null` | no | New main type inside the category. Example: humanoid. null removes it. |
| `licenses` | `string[]` | no | License codes chosen by the user, which replace the list. If a version is published, the key also needs the publish scope. |
| `current_version` | `integer` | no | Version shown and used by default. It must be ready. |
| `notes` | `string \| null` | no | New note of the version notes_version, published or not. null removes it. |
| `notes_version` | `integer` | no | Version whose note changes. Goes with notes. |
| `keep` | `true` | no | Saves a proposed image. Needs tags that say its use (example: 3d, humanoid); name is optional; no other argument. |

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
| `description` | `string \| null` | yes |  |
| `tags` | `string[]` | yes |  |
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
| `asset.category_not_found` | Use a category of the site, such as 3d, texture, sky, hud, animation, image or sound. |
| `asset.kind_category` | Use a main type of this category, or leave "kind" out. |
| `asset.license_invalid` | A license code does not exist for this category: the message lists the codes it takes. Let the user choose among them, then set them with asset_update (licenses), or at the import. |
| `asset.license_conflict` | These licenses cannot be combined: the message names both. For a HUD, they may be those of a HUD it uses. Tell the user, who chooses other licenses (asset_update, licenses) or replaces the HUD used in the HUD studio. |
| `asset.license_source` | Nothing changed: a version holds content taken from other assets, an animation or a texture for instance, and the asset must have their licenses; the message names the missing ones. Tell the user. To publish: if the user agrees, add them with asset_update (licenses), then publish again. A license that a published version needs cannot be taken off. |
| `disk_usage.over` | The storage of the account is over its limit. Ask the user to free space or to get more, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack or a project, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### Rename and tag

Call:

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "name": "Stone well",
    "tags": [
      "village",
      "stone"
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
    "name": "Stone well",
    "category": "3d",
    "studio_url": "$any",
    "proposal": false
  },
  "description": null,
  "tags": [
    "village",
    "stone"
  ],
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Correct the main type

Call:

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "kind": "humanoid"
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
  "description": null,
  "tags": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Change the note of a version

Call:

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "notes": "Lighter roof",
    "notes_version": 1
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
  "description": null,
  "tags": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Set the licenses that the user chose

Call:

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "licenses": [
      "cc-by-4.0"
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
  "description": null,
  "tags": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Keep a proposed image

Call:

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.concept",
    "keep": true,
    "tags": [
      "3d"
    ]
  }
}
```

Result:

```json
{
  "asset": {
    "asset_id": "$fixture.concept",
    "version": 1,
    "name": "$any",
    "category": "image",
    "studio_url": null,
    "proposal": false
  },
  "description": null,
  "tags": [
    "3d"
  ],
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
