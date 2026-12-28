# upload_start

[Tools reference](README.md) / [My assets and community](assets.md)

**Start an upload**

Upload a file, first step: returns the addresses where to send its bytes with PUT, without any key. Send every part, then call upload_finish; several files: one upload_start each. After a cut, upload_id alone returns the missing parts. An upload lives 24 hours. Models, textures, images, sounds, HUD archives. Recipe: doc_get mcp/guides/import.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `write` |
| Cost | Free |
| Answer | At once |
| Effect | Writes |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Page of the site | Import, Edit an asset |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `file_name` | `string` | no | New upload: name with its extension, without folder. Goes with content_type and size_bytes. |
| `content_type` | `string` | no | Real type of the file. Example: model/gltf-binary, image/png. |
| `size_bytes` | `integer` | no | Exact size of the file. |
| `use` | `"asset" \| "media"` | no | asset: a file to import with upload_finish. media: an image of an asset page; send its parts, then give upload_id to asset_update (media). |
| `upload_id` | `string` | no | Upload to go on with, alone: no other argument. It must be one of this account, not finished yet. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `upload_id` | `string` | yes | Pass it to upload_finish. |
| `parts` | `object[]` | yes | One part in all: PUT the whole file with the header Content-Type. Several: PUT each slice without header. With upload_id: only the missing ones. |
| `parts[].number` | `integer` | yes | Place of the part in the file. |
| `parts[].url` | `string` | yes |  |
| `part_size_bytes` | `integer` | yes | Part n starts at (n - 1) x part_size_bytes. The last one may be shorter. |
| `expires_at` | `string` | yes | When the addresses stop working (ISO 8601). |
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
| `upload.not_pending` | This upload is already finished or refused. Look for its import with job_list, then its asset with asset_search, before sending the file again. For an image of an asset page, look at the page with asset_get instead; if it is not there, send it again with media_upload, or upload_start with use: media. |
| `upload.not_found` | Do not send the file again at once: this upload may already have become an asset. Look first with job_list, then asset_search. Only if nothing is there, it was cleaned up or never existed: start again with upload_start, or asset_upload in the local package. For an image of an asset page, look at the page with asset_get instead; if it is not there, send it again with media_upload, or upload_start with use: media. |
| `disk_usage.over` | The storage of the account is over its limit. Ask the user to free space or to get more, then call again. |
| `disk_usage.quota_exceeded` | There is not enough storage left for this file. Ask the user to free space or to get more, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### A small model, in one part

Call:

```json
{
  "name": "upload_start",
  "arguments": {
    "file_name": "well.glb",
    "content_type": "model/gltf-binary",
    "size_bytes": 1048576
  }
}
```

Result:

```json
{
  "upload_id": "$any",
  "parts": [
    {
      "number": 1,
      "url": "$any"
    }
  ],
  "part_size_bytes": 1048576,
  "expires_at": "$any",
  "warnings": []
}
```

`$any` stands for any value.

### Over 16 MiB, in several parts

Call:

```json
{
  "name": "upload_start",
  "arguments": {
    "file_name": "castle.glb",
    "content_type": "model/gltf-binary",
    "size_bytes": 20971520
  }
}
```

Result:

```json
{
  "upload_id": "$any",
  "parts": [
    {
      "number": 1,
      "url": "$any"
    },
    {
      "number": 2,
      "url": "$any"
    },
    {
      "number": 3,
      "url": "$any"
    }
  ],
  "part_size_bytes": 8388608,
  "expires_at": "$any",
  "warnings": []
}
```

`$any` stands for any value.

### An image for the page of an asset

Call:

```json
{
  "name": "upload_start",
  "arguments": {
    "file_name": "well_preview.png",
    "content_type": "image/png",
    "size_bytes": 524288,
    "use": "media"
  }
}
```

Result:

```json
{
  "upload_id": "$any",
  "parts": [
    {
      "number": 1,
      "url": "$any"
    }
  ],
  "part_size_bytes": 524288,
  "expires_at": "$any",
  "warnings": []
}
```

`$any` stands for any value.

### Go on after a cut: the two parts still missing

Call:

```json
{
  "name": "upload_start",
  "arguments": {
    "upload_id": "$fixture.cutUpload"
  }
}
```

Result:

```json
{
  "upload_id": "$fixture.cutUpload",
  "parts": [
    {
      "number": 2,
      "url": "$any"
    },
    {
      "number": 3,
      "url": "$any"
    }
  ],
  "part_size_bytes": 8388608,
  "expires_at": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
