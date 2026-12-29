# asset_update

[Tools reference](README.md) / [My assets and community](assets.md)

**Change or keep an asset**

Change name, description, tags, category, main type (kind), licenses, current version of an asset, a version note, or the images of its page (media). model3d.autorig takes humanoid, mob, creature. A new version is not current: current_version makes it so, if the user accepts. keep saves a proposed image. Pack: pack_save. Recipe: mcp/guides/versions.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `write` |
| Cost | Free |
| Answer | At once |
| Effect | Deletes or stops something |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Page of the site | Edit an asset, Asset page, Create a 3D model |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | yes | Asset of the space of this key, from asset_search. What is left out does not change. |
| `name` | `string` | no | New name. |
| `description` | `string \| null` | no | New description, in the language of the account. null removes it. |
| `tags` | `string[]` | no | Replaces the whole list. With keep: added to it, and at least one is needed. |
| `category` | `string` | no | Moves the asset to this category, except pack. Give kind too, or null. All codes: doc_search "asset labels". |
| `kind` | `string \| null` | no | New main type inside the category. Example: humanoid. null removes it. All codes: doc_search "asset labels". |
| `licenses` | `string[]` | no | License codes chosen by the user, which replace the list. A published version: the key also needs the publish scope. Codes: doc_search "asset labels". |
| `current_version` | `integer` | no | Version shown and used by default. It must be ready. |
| `notes` | `string \| null` | no | New note of the version notes_version, published or not. null removes it. |
| `notes_version` | `integer` | no | Version whose note changes. Goes with notes. |
| `media` | `object[]` | no | Images and videos of the page to add, change or remove, done in this order. Those not named stay as they are. asset_get lists them. |
| `media[].media_id` | `string` | no | One already on the page, from asset_get, to change or remove. Else give upload_id or video_url, never two of the three. |
| `media[].upload_id` | `string` | no | New image: an upload from upload_start with use media, all its parts sent. No upload_finish. Local package: media_upload. |
| `media[].video_url` | `string` | no | New video: the address of its page on a video site that GripForge shows. A refusal names them. No file is sent. |
| `media[].caption` | `string \| null` | no | Caption, in the language of the account. null removes it. Left out: unchanged. |
| `media[].cover` | `boolean` | no | true: the image of the card of the asset, in place of the one before. false: no longer. An image only. |
| `media[].position` | `integer` | no | Place on the page, 0 first: the others move. Left out: a new one goes last, another one stays where it is. |
| `media[].remove` | `true` | no | With media_id alone: takes it off the page, and deletes the image for good. Only when the user asks. |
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
| `media` | `object[]` | no | With media: every image and video of the page afterwards, in its order. |
| `media[].media_id` | `string` | yes |  |
| `media[].kind` | `"image" \| "video"` | yes |  |
| `media[].url` | `string` | yes | Address of the image, which may expire, or of the page of the video. |
| `media[].caption` | `string \| null` | yes |  |
| `media[].cover` | `boolean` | yes | True for the image shown on the card of the asset. One at most; without one, the first image. |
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
| `asset.category_not_found` | Use a category of the site, such as 3d, texture, sky, hud, animation, image or sound: the message lists them, and doc_search "asset labels" gives their main types and licenses. If asset_add, clip_extract, material_extract or pack_save answers this, nothing was made: the site has closed the category that the new asset needs. Tell the user. |
| `asset.kind_category` | Use a main type of this category, or leave "kind" out: the message lists those it takes, and doc_search "asset labels" lists them for every category. If asset_add answers this, nothing was made: the site has closed the main type of the asset to copy. Tell the user. |
| `asset.license_invalid` | A license code does not exist for this category: the message lists the codes it takes, and doc_search "asset labels" says what each one allows. Let the user choose among them, then set them with asset_update (licenses), or at the import. After asset_add, clip_extract or material_extract, nothing was made: the new asset cannot take a license of the asset it comes from. Tell the user. |
| `asset.license_conflict` | These licenses cannot be combined: the message names both. For a HUD, they may be those of a HUD it uses. Tell the user, who chooses other licenses (asset_update, licenses) or replaces the HUD used in the HUD studio. After asset_add, clip_extract or material_extract, nothing was made: these licenses are those of the asset given and of what it was made from. |
| `asset.license_source` | Nothing changed: a version holds content taken from other assets, an animation or a texture for instance, and the asset must have their licenses; the message names the missing ones. Tell the user. If private-only is among them, do not add it: the asset cannot be published with this content. Otherwise, to publish: if the user agrees, add them with asset_update (licenses), then publish again. A license that a published version needs cannot be taken off. |
| `asset.media_not_found` | There is no such image or video on the page of this asset. Read media_id with asset_get, then call again. Nothing was changed. |
| `asset.media_limit` | Nothing was changed: the page of an asset holds 30 images and videos at most. Ask the user which ones to remove, and send them with remove in the same call. |
| `asset.media_video_url` | Nothing was changed: this address is not a video that the site can show. The message names the sites it takes. Ask the user for the address of the page of the video there; a video file is never sent. |
| `asset.media_cover_image` | Nothing was changed: a video is never the image of the card of an asset. Give cover to an image of the page (kind image in asset_get), or add one with upload_id. |
| `upload.not_found` | Do not send the file again at once: this upload may already have become an asset. Look first with job_list, then asset_search. Only if nothing is there, it was cleaned up or never existed: start again with upload_start, or asset_upload in the local package. For an image of an asset page, look at the page with asset_get instead; if it is not there, send it again with media_upload, or upload_start with use: media. |
| `upload.incomplete` | Some parts are missing. Send every part to its address, then call again with the same upload_id: upload_finish for a file to import, asset_update (media) for an image of an asset page. In the local package: call asset_upload again, or media_upload for an image of a page. |
| `upload.not_pending` | This upload is already finished or refused. Look for its import with job_list, then its asset with asset_search, before sending the file again. For an image of an asset page, look at the page with asset_get instead; if it is not there, send it again with media_upload, or upload_start with use: media. |
| `upload.wrong_use` | This upload was started for another use. An image of an asset page starts with upload_start and use "media", then goes to asset_update (media), never to upload_finish. A file to import starts without use, then goes to upload_finish. Start the right upload and send the file again. |
| `upload.content_refused` | The content of the file does not match its type, and the upload was removed. Check the file, then start again with upload_start, or asset_upload in the local package. For an image of an asset page, with media_upload, or upload_start with use: media. |
| `disk_usage.over` | The storage of the account is over its limit. Ask the user to free space or to get more, then call again. |
| `disk_usage.quota_exceeded` | There is not enough storage left for this file. Ask the user to free space or to get more, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project, a game or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, game_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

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

### Add an image that was sent, as the image of the card

Call:

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "media": [
      {
        "upload_id": "$fixture.uploadMedia",
        "caption": "The well, at dusk",
        "cover": true
      }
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
  "media": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Add a video, and put an image first

Call:

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "media": [
      {
        "video_url": "$fixture.videoUrl"
      },
      {
        "media_id": "$fixture.media",
        "position": 0
      }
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
  "media": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Remove an image from the page, because the user asked

Call:

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "media": [
      {
        "media_id": "$fixture.media",
        "remove": true
      }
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
  "media": "$any",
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
