# asset_search

[Tools reference](README.md) / [My assets and community](assets.md)

**Search assets**

Find assets (3D models, textures, skies, animations, HUD, images, sounds) among those of the user or of the community, with the filters of the site. proposals lists the images proposed by a generation and not kept yet. Then read one with asset_get.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `read` |
| Cost | Free |
| Answer | At once |
| Effect | Reads only |
| Since version | 1.0.0 |
| Page of the site | My assets, Community assets, Create a 3D model |
| Need it answers | Find an asset, own or from the community. Find or publish a HUD asset. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `scope` | `"mine" \| "community"` | no | mine: the space of this key. community: published by anyone. |
| `query` | `string` | no | Words of the name, the tags or the description. In the community: of the name only. |
| `category` | `string` | no | Example: 3d, texture, sky, hud, animation, image, sound. |
| `kind` | `string` | no | Main type inside the category. Example: humanoid. |
| `tags` | `string[]` | no | The asset has all of them. |
| `status` | `"processing" \| "ready" \| "failed"` | no | State of the last version. Only with scope mine. |
| `license` | `string` | no | License code. Only with scope community. Example: cc0. |
| `proposals` | `boolean` | no | true: only the images proposed by a generation and not kept yet. Only with scope mine. |
| `project_id` | `string` | no | Only the assets of this project, from project_list. "none": those in no project. Only with scope mine. |
| `order` | `"recent" \| "oldest" \| "updated" \| "name" \| "name_desc" \| "kind" \| "size" \| "status" \| "popular"` | no | popular: scope community, the most added first. recent: both. The others: scope mine; size, the largest first. |
| `response_format` | `"concise" \| "detailed"` | no | detailed adds tags, size, preview, publisher and licenses. |
| `cursor` | `string` | no | next_cursor of the previous page. Leave out for the first one. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `assets` | `object[]` | yes |  |
| `assets[].asset_id` | `string` | yes |  |
| `assets[].community_id` | `string` | no | Published version, to pass to asset_get or asset_add. Only with scope community. |
| `assets[].version` | `integer \| null` | no |  |
| `assets[].name` | `string` | yes |  |
| `assets[].category` | `string` | yes |  |
| `assets[].kind` | `string \| null` | no |  |
| `assets[].status` | `"processing" \| "ready" \| "failed" \| null` | no |  |
| `assets[].proposal` | `boolean` | no |  |
| `assets[].studio_url` | `string \| null` | no |  |
| `assets[].project_id` | `string \| null` | no | Project of "My assets" it is sorted into. Null: none. Only with scope mine. |
| `assets[].tags` | `string[]` | no |  |
| `assets[].size_bytes` | `integer \| null` | no |  |
| `assets[].thumbnail_url` | `string \| null` | no | Signed address, for a short time. |
| `assets[].published_by` | `string \| null` | no |  |
| `assets[].licenses` | `string[]` | no |  |
| `total` | `integer` | yes |  |
| `next_cursor` | `string \| null` | yes | Pass it as cursor to read on. Null on the last page. |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `asset.category_not_found` | Use a category of the site, such as 3d, texture, sky, hud, animation, image or sound: the message lists them, and doc_search "asset labels" gives their main types and licenses. If asset_add, clip_extract, material_extract or pack_save answers this, nothing was made: the site has closed the category that the new asset needs. Tell the user. |
| `asset.asset_project_not_found` | There is no such project in the space of this key. Read its project_id with project_list, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |

## Examples

### My 3D models

Call:

```json
{
  "name": "asset_search",
  "arguments": {
    "scope": "mine",
    "category": "3d"
  }
}
```

Result:

```json
{
  "assets": [
    {
      "asset_id": "$fixture.asset3d",
      "version": 1,
      "name": "$any",
      "category": "3d",
      "kind": "$any",
      "status": "ready",
      "proposal": false,
      "studio_url": "$any",
      "project_id": null
    }
  ],
  "total": "$any",
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### The most added textures of the community

Call:

```json
{
  "name": "asset_search",
  "arguments": {
    "scope": "community",
    "category": "texture",
    "order": "popular",
    "response_format": "detailed"
  }
}
```

Result:

```json
{
  "assets": [
    {
      "asset_id": "$any",
      "community_id": "$fixture.communityTexture",
      "version": 1,
      "name": "$any",
      "category": "texture",
      "kind": null,
      "tags": [],
      "size_bytes": "$any",
      "thumbnail_url": "$any",
      "published_by": "$any",
      "licenses": [
        "cc0"
      ]
    }
  ],
  "total": "$any",
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Images proposed by a generation

Call:

```json
{
  "name": "asset_search",
  "arguments": {
    "proposals": true
  }
}
```

Result:

```json
{
  "assets": [
    {
      "asset_id": "$fixture.concept",
      "version": 1,
      "name": "$any",
      "category": "image",
      "kind": null,
      "status": "ready",
      "proposal": true,
      "studio_url": null,
      "project_id": null
    }
  ],
  "total": "$any",
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### The assets of a project, the largest first

Call:

```json
{
  "name": "asset_search",
  "arguments": {
    "project_id": "$fixture.project",
    "order": "size"
  }
}
```

Result:

```json
{
  "assets": "$any",
  "total": "$any",
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### The assets that are in no project

Call:

```json
{
  "name": "asset_search",
  "arguments": {
    "project_id": "none"
  }
}
```

Result:

```json
{
  "assets": "$any",
  "total": "$any",
  "next_cursor": null,
  "warnings": []
}
```

`$any` stands for any value.
