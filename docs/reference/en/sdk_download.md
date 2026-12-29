# sdk_download

[Tools reference](README.md) / [Game (advanced users)](game.md)

**Install the SDK of games**

Download a version of the GripForge SDK, check it and install it on this computer. Only when the user asks for it: tell them the size and the folder, from sdk_list. Without version: the current one. Versions stay side by side, and none is ever updated by itself. While status is downloading, call again after poll_after_s seconds.

|  |  |
| --- | --- |
| Runs | On your machine, in the npm package |
| Scope of the key | None: works without a key |
| Cost | Free |
| Answer | At once |
| Effect | Writes |
| Called twice with the same arguments | Same effect as once |
| Since version | 1.0.0 |
| Need it answers | Install the SDK, then create, check and play a game on this computer. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `version` | `string` | no | A version of sdk_list, such as v1.2.0. A branch, only when the user names it. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `version` | `string` | yes |  |
| `status` | `"downloading" \| "installed"` | yes |  |
| `path` | `string` | yes |  |
| `size_bytes` | `integer` | yes |  |
| `received_bytes` | `integer` | yes |  |
| `poll_after_s` | `integer \| null` | yes |  |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `sdk.system_unsupported` | Tell the user that no version exists for this system yet. Do not look for another way: there is none. |
| `sdk.channel_unavailable` | Check the connection of this computer, then call again later. The versions already installed still work. |
| `sdk.version_unknown` | Read the versions with sdk_list, and let the user choose one. |
| `sdk.disk_space` | Tell the user how much is needed. They can free some room, or set GRIPFORGE_SDK_DIR to a folder of another disk. |
| `sdk.folder_taken` | Tell the user this path. They can move or delete it, then call sdk_download again. Do not delete it yourself. |
| `sdk.archive_refused` | Call sdk_download again, once: it starts from the beginning. If it is refused again, tell the user and stop. |
| `transfer.failed` | The file was not used: no asset was made, and nothing was written on the computer. Check the internet connection, then call again with the same arguments. |
| `file.write_failed` | Check that the disk has room left and that this folder can be written, or choose another folder, then call again. |

## Examples

### Install the current version

Call:

```json
{
  "name": "sdk_download",
  "arguments": {}
}
```

Result:

```json
{
  "version": "v1.2.0",
  "status": "downloading",
  "path": "/data/gripforge/sdk/v1.2.0",
  "size_bytes": 170000000,
  "received_bytes": 92000000,
  "poll_after_s": 5,
  "warnings": []
}
```

### Install a given version

Call:

```json
{
  "name": "sdk_download",
  "arguments": {
    "version": "v1.1.0"
  }
}
```

Result:

```json
{
  "version": "v1.1.0",
  "status": "installed",
  "path": "/data/gripforge/sdk/v1.1.0",
  "size_bytes": 168000000,
  "received_bytes": 168000000,
  "poll_after_s": null,
  "warnings": []
}
```
