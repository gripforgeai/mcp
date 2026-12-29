# sdk_list

[Tools reference](README.md) / [Game (advanced users)](game.md)

**SDK of games: versions**

The GripForge SDK, to make games on this computer: versions to download, with their size, those installed, the folder, the games being played. Downloads nothing. supported is false when no version exists for this system. Recipe: doc_get mcp/guides/game.

|  |  |
| --- | --- |
| Runs | On your machine, in the npm package |
| Scope of the key | None: works without a key |
| Cost | Free |
| Answer | At once |
| Effect | Reads only |
| Since version | 1.0.0 |
| Need it answers | Install the SDK, then create, check and play a game on this computer. |

## Arguments

None.

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `supported` | `boolean` | yes |  |
| `folder` | `string` | yes |  |
| `available` | `object[]` | yes |  |
| `available[].version` | `string` | yes |  |
| `available[].kind` | `"version" \| "branch"` | yes |  |
| `available[].current` | `boolean` | yes |  |
| `available[].built_at` | `string \| null` | yes |  |
| `available[].size_bytes` | `integer \| null` | yes | About 3 times more once installed. |
| `available[].installed` | `boolean` | yes |  |
| `installed` | `object[]` | yes |  |
| `installed[].version` | `string` | yes |  |
| `installed[].path` | `string` | yes |  |
| `installed[].installed_at` | `string` | yes |  |
| `running` | `object[]` | yes |  |
| `running[].project` | `string` | yes |  |
| `running[].url` | `string` | yes |  |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |

## Examples

### Before the first installation

Call:

```json
{
  "name": "sdk_list",
  "arguments": {}
}
```

Result:

```json
{
  "supported": true,
  "folder": "/data/gripforge/sdk",
  "available": [
    {
      "version": "v1.2.0",
      "kind": "version",
      "current": true,
      "built_at": "2027-01-15T10:00:00Z",
      "size_bytes": 170000000,
      "installed": false
    }
  ],
  "installed": [],
  "running": [],
  "warnings": []
}
```
