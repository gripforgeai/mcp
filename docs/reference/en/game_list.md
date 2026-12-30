# game_list

[Tools reference](README.md) / [Game (advanced users)](game.md)

**List games, or read one**

> **Preview.** Not open to everyone yet: it works only once it is in your list. It may still change.

Games that the user keeps on GripForge. With game_id: that game in full, with the price of each target. Changes: game_save. On this computer: game_sync. Recipe: mcp/guides/game.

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
| `cursor` | `string` | no | next_cursor of the previous page. First one: leave out. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `games` | `object[]` | yes |  |
| `games[].game_id` | `string` | yes |  |
| `games[].name` | `string` | yes |  |
| `games[].head` | `string \| null` | yes | Last commit of main: the game as it is now. Null: empty. |
| `games[].size_bytes` | `integer` | yes |  |
| `games[].updated_at` | `string` | yes |  |
| `games[].trashed_at` | `string \| null` | yes |  |
| `games[].url` | `string \| null` | yes |  |
| `details` | `object \| null` | yes | Null for the list. |
| `details.page` | `object` | yes | title null: its name. |
| `details.page.title` | `string \| null` | yes |  |
| `details.page.summary` | `string \| null` | yes |  |
| `details.page.description` | `string \| null` | yes |  |
| `details.page.media` | `object[]` | yes |  |
| `details.page.media[].media_id` | `string` | yes |  |
| `details.page.media[].kind` | `"image" \| "video"` | yes |  |
| `details.page.media[].url` | `string` | yes | The image (may expire), or the page of the video. |
| `details.page.media[].caption` | `string \| null` | yes |  |
| `details.page.media[].cover` | `boolean` | yes | The image of the card. One at most; without one, the first image. |
| `details.clone` | `object` | yes | For game_sync. url: where to unlock. |
| `details.clone.allowed` | `boolean` | yes |  |
| `details.clone.can_push` | `boolean` | yes |  |
| `details.clone.reason` | `"generation_unpaid" \| "unlock_required" \| "subscription_required" \| null` | yes |  |
| `details.clone.unlock_credits` | `number \| null` | yes | Null: not sold. |
| `details.clone.url` | `string \| null` | yes |  |
| `details.branches` | `object[]` | yes | Not main. ia/…: proposed by GripForge, to accept with game_save. |
| `details.branches[].name` | `string` | yes |  |
| `details.branches[].commit` | `string` | yes |  |
| `details.versions` | `object[]` | yes | Latest first. |
| `details.versions[].version_id` | `string` | yes |  |
| `details.versions[].title` | `string` | yes |  |
| `details.versions[].saved_at` | `string` | yes |  |
| `details.publication` | `object` | yes |  |
| `details.publication.version` | `integer \| null` | yes | Null: never published as it is now. |
| `details.publication.commit` | `string \| null` | yes |  |
| `details.publication.targets` | `object[]` | yes | unavailable: not to ask for. reason: why, or the last failure. |
| `details.publication.targets[].target` | `"web" \| "windows" \| "macos" \| "linux" \| "apk" \| "aab"` | yes |  |
| `details.publication.targets[].state` | `"available" \| "unavailable" \| "running" \| "ready"` | yes |  |
| `details.publication.targets[].credits` | `number \| null` | yes |  |
| `details.publication.targets[].note` | `string` | yes |  |
| `details.publication.targets[].reason` | `string` | no |  |
| `details.publication.targets[].detail` | `string` | no |  |
| `details.publication.zip` | `object \| null` | yes | url: 10 minutes. |
| `details.publication.zip.url` | `string` | yes |  |
| `details.publication.zip.size_bytes` | `integer` | yes |  |
| `details.publication.zip.sha256` | `string` | yes |  |
| `details.publication.play_url` | `string \| null` | yes | Null: not online. |
| `details.playtest` | `object \| null` | no | passed: it starts, the hero moves, no more. not_played: no fault. |
| `details.playtest.state` | `"passed" \| "failed" \| "not_played"` | yes |  |
| `details.playtest.message` | `string` | yes |  |
| `details.playtest.branch` | `string` | yes |  |
| `details.playtest.commit` | `string \| null` | yes |  |
| `next_cursor` | `string \| null` | yes | Pass as cursor. Null: last page. |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `game_project.not_found` | No game has this game_id in the space of this key. Read game_list, also with trashed, and ask the user which one they mean. |
| `game_project.git_unavailable` | Give message to the user. If it says that games are not open yet, stop there: trying again changes nothing. Otherwise, read game_list before trying again later: the change may have been made. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it, on the page "API keys" of their account. |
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
    "page": "$any",
    "clone": {
      "allowed": true,
      "can_push": true,
      "reason": null,
      "unlock_credits": null,
      "url": null
    },
    "branches": [
      {
        "name": "ia/moat",
        "commit": "9ab39ab39ab39ab39ab39ab39ab39ab39ab39ab3"
      }
    ],
    "versions": "$any",
    "publication": {
      "version": 1,
      "commit": "4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c",
      "targets": "$any",
      "zip": {
        "url": "$any",
        "size_bytes": "$any",
        "sha256": "$any"
      },
      "play_url": "$any"
    }
  },
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
