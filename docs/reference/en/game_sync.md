# game_sync

[Tools reference](README.md) / [Game (advanced users)](game.md)

**Take a game on this computer, send it back**

> **Preview.** Not open to everyone yet: it works only once it is in your list. It may still change.

Take a game of GripForge on this computer and send the changes back, with Git: clone, pull, push. With a subscription, or the game unlocked. Never replaces a change of either side. Recipe: mcp/guides/game.

|  |  |
| --- | --- |
| Runs | On your machine, in the npm package |
| Scope of the key | `project_read` |
| Cost | Free |
| Answer | At once |
| Effect | Writes |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Need it answers | Keep a game on GripForge: name it, go back to a version, accept a change, take it on a computer and send it back. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `command` | `"clone" \| "pull" \| "push"` | yes | push: needs project_write too. |
| `folder` | `string` | yes | Absolute path. clone: a new folder, or an empty one. pull, push: that clone. |
| `game_id` | `string` | no | clone: from game_list. |
| `branch` | `string` | no | clone, pull: the one to work on. push: the one that receives. Left out: the current one. |
| `message` | `string` | no | push: first commits every change in the folder, but what .gitignore leaves out. |
| `big_files` | `boolean` | no | clone, pull. false: without the models, images and sounds. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `game_id` | `string` | yes |  |
| `folder` | `string` | yes |  |
| `branch` | `string` | yes |  |
| `commit` | `string \| null` | yes | What the folder holds now. Null: an empty game. |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `game.git_missing` | Tell the user what to install: Git 2.31 or later, from git-scm.com, or Git LFS, from git-lfs.com, for the models, images and sounds. Do not install it yourself without their agreement. |
| `game.not_a_clone` | Give the folder that game_sync made with the command clone. For a game that was made elsewhere on this computer: clone its game_id in another folder, put the files there, then push. |
| `game.behind` | Nothing was sent nor replaced. If message names a branch that starts with work/, the commits of this folder are also kept there. Pull first. If pull says this again, both sides changed: in the folder, git merge origin/main (or the branch named), without network. Settle each file in conflict with the user, git add, git commit, then push. If it cannot be settled: git merge --abort, push with that work/ branch in branch, then accept with game_save. Never force. |
| `game.changes_left` | Nothing was replaced. Show these files to the user, then push with a message that says what changed, or ask whether to put them aside. |
| `game.conflict_marks` | Nothing was sent, and nothing was committed. In each file named in message, settle the conflict with the user: keep what they choose, and remove the lines \<\<\<\<\<\<\<, ======= and \>\>\>\>\>\>\>. If they are already in a commit, commit the corrected files, then push again. A file that shows such lines as an example: indent them. |
| `game_project.push_refused` | GripForge refused what was sent, and nothing in the game changed: message says why. Correct it, or tell the user, then send it again. |
| `game.git_failed` | Read the message: it is what Git said. Look at the folder with git status before trying once more, and tell the user if it fails again. |
| `game_project.not_found` | No game has this game_id in the space of this key. Read game_list, also with trashed, and ask the user which one they mean. |
| `game_project.trashed` | This game is in the trash. Ask the user whether to take it out: game_save, command restore. |
| `game_project.branch_not_found` | This branch is not in the game: it may have been accepted already. Read its branches with game_list and its game_id. |
| `game.subscriber_only` | Having this game on a computer takes the subscription, or unlocking it with credits, on the site. Tell the user, give them message and the link in "url". Never pay for it yourself, and do not look for another way. |
| `game.free_not_cloned` | A game made for free cannot be cloned: it can be played and changed on the site. Tell the user, give them message and the link in "url". Never pay for anything yourself, and do not look for another way. |
| `game_project.no_room` | The space has no room left for this. Tell the user: they can empty the trash or delete assets on the site. Reading and cloning still work. |
| `game_project.git_unavailable` | Give message to the user. If it says that games are not open yet, stop there: trying again changes nothing. Otherwise, read game_list before trying again later: the change may have been made. |
| `file.write_failed` | Check that the disk has room left and that this folder can be written, or choose another folder, then call again. |
| `service.no_answer` | Check the internet connection. If the call starts or changes something, it may have worked: look with job_list or asset_get first. To start a generation again, use the same idempotency_key. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it, on the page "API keys" of their account. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project, a game or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, game_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### Take a game on this computer

Call:

```json
{
  "name": "game_sync",
  "arguments": {
    "command": "clone",
    "game_id": "$fixture.game",
    "folder": "/projects/castle"
  }
}
```

Result:

```json
{
  "game_id": "$any",
  "folder": "/projects/castle",
  "branch": "main",
  "commit": "4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Send the changes to a branch

Call:

```json
{
  "name": "game_sync",
  "arguments": {
    "command": "push",
    "folder": "/projects/castle",
    "branch": "moat",
    "message": "Dig a moat"
  }
}
```

Result:

```json
{
  "game_id": "$any",
  "folder": "/projects/castle",
  "branch": "moat",
  "commit": "$any",
  "warnings": []
}
```

`$any` stands for any value.

### Bring what changed

Call:

```json
{
  "name": "game_sync",
  "arguments": {
    "command": "pull",
    "folder": "/projects/castle"
  }
}
```

Result:

```json
{
  "game_id": "$any",
  "folder": "/projects/castle",
  "branch": "main",
  "commit": "$any",
  "warnings": []
}
```

`$any` stands for any value.
