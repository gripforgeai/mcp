# game_save

[Tools reference](README.md) / [Game (advanced users)](game.md)

**Create or change a game**

> **Planned.** This tool is not available yet.

Create a game on GripForge, rename it, put it in the trash or take it out, accept a branch that GripForge proposes, go back to a version. Before trash, accept and roll_back: show what changes, get a clear yes from the user. Nothing is lost: each adds a version, the trash keeps 30 days.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `write` |
| Cost | Free |
| Answer | At once |
| Effect | Writes |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Need it answers | Keep a game on GripForge: name it, go back to a version, accept a change, take it on a computer and send it back. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `command` | `"create" \| "rename" \| "trash" \| "restore" \| "accept" \| "roll_back"` | yes | What to do. restore takes it out of the trash. |
| `game_id` | `string` | no | From game_list. All but create. |
| `name` | `string` | no | create, rename. |
| `branch` | `string` | no | accept: the branch to merge into the game. |
| `version_id` | `string` | no | roll_back: from game_list. |
| `base` | `string` | no | Needed by accept and roll_back: head of the game that the user saw. Changed since: refused. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `game` | `object` | yes |  |
| `game.game_id` | `string` | yes |  |
| `game.name` | `string` | yes |  |
| `game.head` | `string \| null` | yes | Last commit of main: the game as it is now. Null: empty. |
| `game.size_bytes` | `integer` | yes |  |
| `game.updated_at` | `string` | yes |  |
| `game.trashed_at` | `string \| null` | yes |  |
| `game.url` | `string \| null` | yes |  |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `game_project.not_found` | No game has this game_id in the space of this key. Read game_list, also with trashed, and ask the user which one they mean. |
| `game_project.trashed` | This game is in the trash. Ask the user whether to take it out: game_save, command restore. |
| `revision_stale` | The game has changed since the user saw it. Read it again with game_list, show what is new, and ask again before calling with its new head. |
| `game_project.branch_not_found` | This branch is not in the game: it may have been accepted already. Read its branches with game_list and its game_id. |
| `game_project.conflict` | The branch and the game changed the same place: nothing was merged. Tell the user which files, from message. Then either ask for the change again on the game as it is now, or merge them in a clone (game_sync). |
| `game_project.unrelated` | This branch has no common history with the game, so it cannot be accepted. Tell the user, and make the change again from a clone of the game. |
| `game_project.version_not_found` | This version is not in the game. Read its versions with game_list and its game_id. |
| `game_project.no_room` | The space has no room left for this. Tell the user: they can empty the trash or delete assets on the site. Reading and cloning still work. |
| `game_project.git_unavailable` | The games cannot be reached for the moment. Read game_list before trying again later: the change may have been made. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project, a game or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, game_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### Create a game

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "create",
    "name": "Castle"
  }
}
```

Result:

```json
{
  "game": {
    "game_id": "$any",
    "name": "Castle",
    "head": null,
    "size_bytes": "$any",
    "updated_at": "$any",
    "trashed_at": null,
    "url": "$any"
  },
  "warnings": []
}
```

`$any` stands for any value.

### Accept the change that the user has looked at

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "accept",
    "game_id": "$fixture.game",
    "branch": "ia/moat",
    "base": "4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c"
  }
}
```

Result:

```json
{
  "game": {
    "game_id": "$any",
    "name": "Castle",
    "head": "$any",
    "size_bytes": "$any",
    "updated_at": "$any",
    "trashed_at": null,
    "url": "$any"
  },
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Go back to an earlier version

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "roll_back",
    "game_id": "$fixture.game",
    "version_id": "$fixture.gameversion",
    "base": "4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c"
  }
}
```

Result:

```json
{
  "game": {
    "game_id": "$any",
    "name": "Castle",
    "head": "$any",
    "size_bytes": "$any",
    "updated_at": "$any",
    "trashed_at": null,
    "url": "$any"
  },
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Rename a game

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "rename",
    "game_id": "$fixture.game",
    "name": "Old castle"
  }
}
```

Result:

```json
{
  "game": {
    "game_id": "$any",
    "name": "Old castle",
    "head": "4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c",
    "size_bytes": "$any",
    "updated_at": "$any",
    "trashed_at": null,
    "url": "$any"
  },
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Put a game in the trash

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "trash",
    "game_id": "$fixture.game"
  }
}
```

Result:

```json
{
  "game": {
    "game_id": "$any",
    "name": "Castle",
    "head": "4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c",
    "size_bytes": "$any",
    "updated_at": "$any",
    "trashed_at": "$any",
    "url": "$any"
  },
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
