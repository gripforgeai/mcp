# game_list

[Tools reference](README.md) / [Game (advanced users)](game.md)

**List games, or read one**

> **Preview.** Not open to everyone yet: it works only once it is in your list. It may still change.

Games kept on GripForge. With game_id: one in full, with its prices, or its hosted server. Changes: game_save. On this computer: game_sync. Recipe: mcp/guides/game.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `read` |
| Cost | Free |
| Answer | At once |
| Effect | Reads only |
| Since version | 1.0.0 |
| Need it answers | Read the state of a game project. Keep a game on GripForge: name it, go back to a version, accept a change, take it on a computer and send it back. Run the server of a game online, and know what it costs. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `game_id` | `string` | no | Left out: the list. |
| `trashed` | `boolean` | no | true: the trash, kept 30 days. |
| `server` | `"state" \| "machines" \| "usage" \| "logs" \| "backups"` | no | With game_id: its server. May not be open yet: on server.closed, tell the user, stop. |
| `backup_id` | `string` | no | Link to this backup. |
| `cursor` | `string` | no | The last next_cursor. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `games` | `object[]` | yes |  |
| `games[].game_id` | `string` | yes |  |
| `games[].name` | `string` | yes |  |
| `games[].head` | `string \| null` | yes | Last commit of main: the game now. Null: empty. |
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
| `details.page.media[].cover` | `boolean` | yes | Image of the card, one at most. None: the first image. |
| `details.clone` | `object` | yes | For game_sync. url: where to unlock. |
| `details.clone.allowed` | `boolean` | yes |  |
| `details.clone.can_push` | `boolean` | yes |  |
| `details.clone.reason` | `"generation_unpaid" \| "unlock_required" \| "subscription_required" \| null` | yes |  |
| `details.clone.unlock_credits` | `number \| null` | yes | Null: not sold. |
| `details.clone.url` | `string \| null` | yes |  |
| `details.branches` | `object[]` | yes | Not main. ia/…: proposed by GripForge: game_save accept. |
| `details.branches[].name` | `string` | yes |  |
| `details.branches[].commit` | `string` | yes |  |
| `details.versions` | `object[]` | yes | Latest first. |
| `details.versions[].version_id` | `string` | yes |  |
| `details.versions[].title` | `string` | yes |  |
| `details.versions[].saved_at` | `string` | yes |  |
| `details.publication` | `object` | yes |  |
| `details.publication.version` | `integer \| null` | yes | Null: not published as it is. |
| `details.publication.commit` | `string \| null` | yes |  |
| `details.publication.targets` | `object[]` | yes | unavailable: not to ask for. reason: why, or the last failure. |
| `details.publication.targets[].target` | `"web" \| "windows" \| "macos" \| "linux" \| "apk" \| "aab" \| "server"` | yes |  |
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
| `server` | `object` | no | See server. |
| `next_cursor` | `string \| null` | yes | For cursor. Null: last page. |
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
| `server.none` | This game has no server for now: nothing to start, set or pay. A game has one when its project holds server code and its web version is online: game_save with share. Tell the user. |
| `server.closed` | The hosting of servers is not open now. Nothing was started. Tell the user, give no date, and do not try again. |
| `server.backup_unknown` | This backup is not there, or no longer. Nothing was done. Read the list again, game_list with server backups, and tell the user which ones are left. Never choose another one for them. |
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

### The hosted server of a game: closed, nobody plays

Call:

```json
{
  "name": "game_list",
  "arguments": {
    "game_id": "$fixture.game",
    "server": "state"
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
  "details": null,
  "server": {
    "state": "off",
    "reason": null,
    "settings": {
      "machine": "small",
      "region": "europe",
      "idleMinutes": 2,
      "maxMatchMinutes": 60,
      "playersPerMatch": 8,
      "keepReady": false,
      "backupMinutes": 5,
      "autoWake": true,
      "capDay": 5,
      "capMonth": null
    },
    "address": "$any",
    "version": "$any",
    "versionNumber": 3,
    "players": 0,
    "creditsPerHour": 0.25,
    "canManage": true,
    "agreement": {
      "at": "$any",
      "creditsPerHour": 0.25,
      "creditsPerGibSent": 0.5,
      "diskCreditsPerMonth": 0.25
    },
    "needsAgreement": false
  },
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### The machines, their price by the hour, and the one suggested

Call:

```json
{
  "name": "game_list",
  "arguments": {
    "game_id": "$fixture.game",
    "server": "machines"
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
  "details": null,
  "server": {
    "machines": [
      {
        "id": "small",
        "label": "Small",
        "cpus": 1,
        "memoryMb": 1024,
        "regions": [
          {
            "id": "europe",
            "label": "Europe",
            "creditsPerHour": 0.25,
            "creditsPerGibSent": 0.5,
            "diskCreditsPerMonth": 0.25
          }
        ]
      },
      {
        "id": "large",
        "label": "Large",
        "cpus": 4,
        "memoryMb": 8192,
        "regions": [
          {
            "id": "europe",
            "label": "Europe",
            "creditsPerHour": null,
            "creditsPerGibSent": null,
            "diskCreditsPerMonth": null
          }
        ]
      }
    ],
    "suggestion": {
      "machine": "small",
      "region": "europe",
      "reason": "$any"
    }
  },
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### What the server used, day by day

Call:

```json
{
  "name": "game_list",
  "arguments": {
    "game_id": "$fixture.game",
    "server": "usage"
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
  "details": null,
  "server": {
    "data": [
      {
        "date": "$any",
        "minutes": 90,
        "matches": 3,
        "sentBytes": 52428800,
        "credits": 1,
        "hours": [
          {
            "start": "$any",
            "minutes": 30,
            "matches": 1,
            "sentBytes": 10485760,
            "credits": 0
          },
          {
            "start": "$any",
            "minutes": 60,
            "matches": 2,
            "sentBytes": 41943040,
            "credits": 1
          }
        ]
      }
    ]
  },
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Its last lines

Call:

```json
{
  "name": "game_list",
  "arguments": {
    "game_id": "$fixture.game",
    "server": "logs"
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
  "details": null,
  "server": {
    "data": [
      {
        "at": "$any",
        "level": "info",
        "source": "match",
        "text": "Match 1 started."
      }
    ]
  },
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### The backups of its database

Call:

```json
{
  "name": "game_list",
  "arguments": {
    "game_id": "$fixture.game",
    "server": "backups"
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
  "details": null,
  "server": {
    "data": [
      {
        "id": "$any",
        "createdAt": "$any",
        "kind": "closing",
        "sizeBytes": 20480,
        "version": "$any",
        "versionNumber": 3,
        "current": true
      },
      {
        "id": "$any",
        "createdAt": "$any",
        "kind": "closing",
        "sizeBytes": 16384,
        "version": "$any",
        "versionNumber": 3,
        "current": false
      }
    ]
  },
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### A link to download one backup

Call:

```json
{
  "name": "game_list",
  "arguments": {
    "game_id": "$fixture.game",
    "server": "backups",
    "backup_id": "$fixture.backup"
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
  "details": null,
  "server": {
    "url": "$any",
    "expiresAt": "$any"
  },
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
