# media_upload

[Tools reference](README.md) / [My assets and community](assets.md)

**Add an image of this computer to an asset page**

Send an image of this computer and add it to the page of an asset of the user, after the ones already there: what people see of it in "My assets" and, once published, in the community. cover makes it the image of its card. Returns every image and video of the page. To order, caption, remove, or add a video: asset_update (media). It is not an import: a file to work on goes with asset_upload.

|  |  |
| --- | --- |
| Runs | On your machine, in the npm package |
| Scope of the key | `write` |
| Cost | Free |
| Answer | At once |
| Effect | Writes |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Page of the site | Edit an asset |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `file_path` | `string` | yes | Absolute path of the image, such as a PNG, a JPEG or a WebP. A link is refused. |
| `asset_id` | `string` | yes | Asset of the space of this key whose page gets the image, from asset_search. |
| `caption` | `string` | no | Caption shown under the image, in the language of the account. |
| `cover` | `true` | no | Makes it the image of the card of the asset, in place of the one before. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | yes |  |
| `media` | `object[]` | yes | Every image and video of the page, in its order, the new image included. |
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
| `upload.type_refused` | This type of file is not accepted. Convert the file to one of the types given in the message, then send it with upload_start, or asset_upload in the local package. For an image of an asset page, import nothing: call media_upload, or upload_start with use: media, again with a PNG, JPEG or WebP image. |
| `upload.too_large` | The file is over the size given in the message. Make it lighter, then send it again with upload_start, or asset_upload in the local package. For an image of an asset page, with media_upload, or upload_start with use: media. |
| `upload.not_found` | Do not send the file again at once: this upload may already have become an asset. Look first with job_list, then asset_search. Only if nothing is there, it was cleaned up or never existed: start again with upload_start, or asset_upload in the local package. For an image of an asset page, look at the page with asset_get instead; if it is not there, send it again with media_upload, or upload_start with use: media. |
| `upload.incomplete` | Some parts are missing. Send every part to its address, then call again with the same upload_id: upload_finish for a file to import, asset_update (media) for an image of an asset page. In the local package: call asset_upload again, or media_upload for an image of a page. |
| `upload.not_pending` | This upload is already finished or refused. Look for its import with job_list, then its asset with asset_search, before sending the file again. For an image of an asset page, look at the page with asset_get instead; if it is not there, send it again with media_upload, or upload_start with use: media. |
| `upload.content_refused` | The content of the file does not match its type, and the upload was removed. Check the file, then start again with upload_start, or asset_upload in the local package. For an image of an asset page, with media_upload, or upload_start with use: media. |
| `upload.wrong_use` | This upload was started for another use. An image of an asset page starts with upload_start and use "media", then goes to asset_update (media), never to upload_finish. A file to import starts without use, then goes to upload_finish. Start the right upload and send the file again. |
| `transfer.failed` | The file was not used: no asset was made, and nothing was written on the computer. Check the internet connection, then call again with the same arguments. |
| `asset.not_found` | There is no such asset in the space of this key. Read its asset_id with asset_search, then call again. |
| `asset.media_limit` | Nothing was changed: the page of an asset holds 30 images and videos at most. Ask the user which ones to remove, and send them with remove in the same call. |
| `disk_usage.over` | The storage of the account is over its limit. Ask the user to free space or to get more, then call again. |
| `disk_usage.quota_exceeded` | There is not enough storage left for this file. Ask the user to free space or to get more, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### A screenshot of the computer becomes the image of the card

Call:

```json
{
  "name": "media_upload",
  "arguments": {
    "file_path": "/projects/castle/well_preview.png",
    "asset_id": "$fixture.asset3d",
    "caption": "The well, at dusk",
    "cover": true
  }
}
```

Result:

```json
{
  "asset_id": "$fixture.asset3d",
  "media": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
