# game_list

[Tools reference](README.md) / [Game (advanced users)](game.md)

**List games, or read one**

> **Planned.** This tool is not available yet.

Games that the user keeps on GripForge. With game_id: that game in full, its branches, versions and publications. Changes: game_save. On this computer: game_sync. Recipe: mcp/guides/game.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `read` |
| Cost | Free |
| Answer | At once |
| Effect | Reads only |
| Since version | 1.0.0 |
| Need it answers | Read the state of a game project. Keep a game on GripForge: name it, go back to a version, accept a change, take it on a computer and send it back. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `game_id` | `string` | no | The game to read in full. Left out: the list. |
| `trashed` | `boolean` | no | true: those in the trash, kept 30 days. |
| `cursor` | `string` | no | next_cursor of the previous page. Leave out for the first one. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `games` | `object[]` | yes |  |
| `games[].game_id` | `string` | yes |  |
| `games[].name` | `string` | yes |  |
| `games[].head` | `string \| null` | yes | Commit at the top of main: what the game is now. Null: nothing in it yet. |
| `games[].size_bytes` | `integer` | yes |  |
| `games[].updated_at` | `string` | yes |  |
| `games[].trashed_at` | `string \| null` | yes | When it was put in the trash. Null: it is not there. |
| `games[].url` | `string \| null` | yes | Its page on the site, for the user. |
| `details` | `object \| null` | yes | Null for the list. |
| `details.branches` | `object[]` | yes | Other than main: ia/… holds what GripForge proposes, to accept with game_save. |
| `details.branches[].name` | `string` | yes |  |
| `details.branches[].commit` | `string` | yes |  |
| `details.versions` | `object[]` | yes | Latest first, 30 at most. |
| `details.versions[].version_id` | `string` | yes |  |
| `details.versions[].title` | `string` | yes |  |
| `details.versions[].saved_at` | `string` | yes |  |
| `details.publications` | `object[]` | yes |  |
| `details.publications[].version` | `string` | yes |  |
| `details.publications[].commit` | `string` | yes |  |
| `details.publications[].targets` | `string[]` | yes |  |
| `details.publications[].zip` | `object \| null` | yes | One archive with every target. Null while it is being built. |
| `details.publications[].zip.url` | `string` | yes |  |
| `details.publications[].zip.size_bytes` | `integer` | yes |  |
| `details.publications[].zip.sha256` | `string` | yes |  |
| `details.publications[].play_url` | `string \| null` | yes | Where the web target is played. |
| `next_cursor` | `string \| null` | yes | Pass it as cursor to read on. Null on the last page. |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `game.not_found` | No game has this game_id in the space of this key. Read game_list, also with trashed, and ask the user which one they mean. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |

## Examples

### The games of the user

Call:

```json
{
  "name": "game_list",
  "arguments": {}
}
```

Result:

```json
{
  "games": "$any",
  "details": null,
  "next_cursor": null,
  "warnings": []
}
```

`$any` stands for any value.

### One game, with a change to accept

Call:

```json
{
  "name": "game_list",
  "arguments": {
    "game_id": "$fixture.game"
  }
}
```

Result:

```json
{
  "games": [
    {
      "game_id": "$any",
      "name": "Castle",
      "head": "4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c",
      "size_bytes": "$any",
      "updated_at": "$any",
      "trashed_at": null,
      "url": "$any"
    }
  ],
  "details": {
    "branches": [
      {
        "name": "ia/moat",
        "commit": "9ab39ab39ab39ab39ab39ab39ab39ab39ab39ab3"
      }
    ],
    "versions": "$any",
    "publications": [
      {
        "version": "1.0.0",
        "commit": "4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c",
        "targets": [
          "web"
        ],
        "zip": {
          "url": "$any",
          "size_bytes": "$any",
          "sha256": "$any"
        },
        "play_url": "$any"
      }
    ]
  },
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
