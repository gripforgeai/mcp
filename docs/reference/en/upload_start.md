# upload_start

[Tools reference](README.md) / [My assets and community](assets.md)

**Start an upload**

> **Planned.** This tool is not available yet.

Upload a file, first step: returns the addresses where to send its bytes with PUT, without any key. Send every part, then call upload_finish, which makes it an asset or a new version. Models, textures, images, sounds, HUD archives.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `write` |
| Cost | Free |
| Answer | At once |
| Effect | Writes |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Page of the site | Import |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `file_name` | `string` | yes | Name with its extension, without folder. |
| `content_type` | `string` | yes | Real type of the file. Example: model/gltf-binary, image/png. |
| `size_bytes` | `integer` | yes | Exact size of the file. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `upload_id` | `string` | yes | Pass it to upload_finish. |
| `parts` | `object[]` | yes | One part: PUT the whole file with the header Content-Type. Several: PUT each slice without header. |
| `parts[].number` | `integer` | yes |  |
| `parts[].url` | `string` | yes |  |
| `part_size_bytes` | `integer` | yes | Part n starts at (n - 1) x part_size_bytes. The last one may be shorter. |
| `expires_at` | `string` | yes | When the addresses stop working (ISO 8601). |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes | Stable code. |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes | What to do about it. |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `upload.type_refused` | This type of file is not accepted. Convert the file to one of the types given in the message, then send it with upload_start, or asset_upload in the local package. |
| `upload.too_large` | The file is over the size given in the message. Make it lighter, then send it again with upload_start, or asset_upload in the local package. |
| `disk_usage.over` | The storage of the account is over its limit. Ask the user to free space or to get more, then call again. |
| `disk_usage.quota_exceeded` | There is not enough storage left for this file. Ask the user to free space or to get more, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in the account page of https://gripforge.ai. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | This service is not available right now and nothing was charged. Tell the user and try again later. |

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
