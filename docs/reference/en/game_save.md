# game_save

[Tools reference](README.md) / [Game (advanced users)](game.md)

**Create or change a game**

> **Preview.** Not open to everyone yet: it works only once it is in your list. It may still change.

Create or rename a game, write its page (present), trash or restore it, accept a branch, go back to a version, put it online for free or take it off (share, unshare), give a one-hour link to try it (preview), run its server, credits by the hour (…\_server). Before share, unshare, trash, accept, roll_back, confirm, removing an image: show what changes, get a clear yes.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `write` |
| Cost | Free |
| Answer | At once |
| Effect | Deletes or stops something |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Need it answers | Keep a game on GripForge: name it, go back to a version, accept a change, take it on a computer and send it back. Run the server of a game online, and know what it costs. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `command` | `"create" \| "rename" \| "present" \| "trash" \| "restore" \| "accept" \| "roll_back" \| "share" \| "unshare" \| "stop" \| "preview" \| "set_server" \| "start_server" \| "stop_server" \| "back_up_server" \| "restore_server"` | yes | share: needs the publish scope. stop: its build. set\_, start_server: spend too. …\_server may not be open yet: on server.closed, tell the user, stop. |
| `game_id` | `string` | no | All but create. |
| `name` | `string` | no | create, rename. |
| `branch` | `string` | no | accept: to merge. |
| `commit` | `string` | no | accept: the one the user saw. |
| `version_id` | `string` | no | roll_back: from game_list. |
| `base` | `string` | no | accept, roll_back, share: head the user saw. |
| `page` | `object` | no | present: only what changes. null empties. |
| `page.title` | `string \| null` | no | null: its name. |
| `page.summary` | `string \| null` | no | 1 or 2 sentences. |
| `page.description` | `string \| null` | no | The full text. |
| `page.media` | `object[]` | no | As media of asset_update. |
| `page.media[].media_id` | `string` | no | One of the page. |
| `page.media[].upload_id` | `string` | no | New image. |
| `page.media[].video_url` | `string` | no | New video. |
| `page.media[].caption` | `string \| null` | no | null: none. |
| `page.media[].cover` | `boolean` | no | Image only. |
| `page.media[].position` | `integer` | no | 0: first. |
| `page.media[].remove` | `true` | no | Gone for good. |
| `settings` | `object` | no | set_server: what changes. |
| `backup_id` | `string` | no | restore_server. |
| `confirm` | `string` | no | …\_server: after a yes. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `game` | `object` | yes |  |
| `game.game_id` | `string` | yes |  |
| `game.name` | `string` | yes |  |
| `game.head` | `string \| null` | yes | Last commit of main: the game now. Null: empty. |
| `game.size_bytes` | `integer` | yes |  |
| `game.updated_at` | `string` | yes |  |
| `game.trashed_at` | `string \| null` | yes |  |
| `game.url` | `string \| null` | yes |  |
| `page` | `object` | no | title null: its name. |
| `page.title` | `string \| null` | yes |  |
| `page.summary` | `string \| null` | yes |  |
| `page.description` | `string \| null` | yes |  |
| `page.media` | `object[]` | yes |  |
| `page.media[].media_id` | `string` | yes |  |
| `page.media[].kind` | `"image" \| "video"` | yes |  |
| `page.media[].url` | `string` | yes | The image (may expire), or the page of the video. |
| `page.media[].caption` | `string \| null` | yes |  |
| `page.media[].cover` | `boolean` | yes | Image of the card, one at most. None: the first image. |
| `server` | `object` | no |  |
| `estimate` | `object` | no |  |
| `confirm` | `string` | no | Nothing done yet. |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |
| `preview` | `object` | no |  |
| `preview.state` | `"building" \| "ready" \| "failed"` | yes |  |
| `preview.url` | `string` | no | Anyone who has it can play. |
| `preview.expires_at` | `string` | no |  |
| `preview.note` | `string` | no |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `game_project.not_found` | No game has this game_id in the space of this key. Read game_list, also with trashed, and ask the user which one they mean. |
| `game_project.trashed` | This game is in the trash. Ask the user whether to take it out: game_save, command restore. |
| `revision_stale` | The game has changed since the user saw it. Read it again with game_list, show what is new, and ask again before calling with its new head. |
| `game_project.branch_not_found` | This branch is not in the game: it may have been accepted already. Read its branches with game_list and its game_id. |
| `game_project.conflict` | The branch and the game changed the same places: nothing was merged. Tell the user which ones, from pieces if it is there, else from message. Then give url, the page of the game, where they may settle this working copy, or ask for the change again on the game as it is now, or merge in a clone (game_sync). |
| `game_project.broken` | Both changes together would break the game: nothing was merged. Tell the user what, from problems, and give url, the page of the game. To correct it: merge in a clone (game_sync), repair, check with sdk_run, then push. |
| `game_project.merged_to_try` | The change is merged. Tell the user what "message" lists: both sides took the same name or the same key there. Offer to play the game to check it. If something is wrong, correct it with them, or go back with roll_back after a clear yes. |
| `game_project.unrelated` | This branch has no common history with the game, so it cannot be accepted. Tell the user, and make the change again from a clone of the game. |
| `game_project.version_not_found` | This version is not in the game. Read its versions with game_list and its game_id. |
| `asset.media_not_found` | There is no such image or video on this page. Read media_id with asset_get, or game_list for a game, then call again. Nothing was changed. |
| `game_presentation.media_limit` | Nothing was changed: the page of a game holds 30 images and videos at most. Ask the user which ones to remove, and send them with remove in the same call, first. |
| `asset.media_video_url` | Nothing was changed: this address is not a video that the site can show. The message names the sites it takes. Ask the user for the address of the page of the video there; a video file is never sent. |
| `asset.media_cover_image` | Nothing was changed: a video is never the cover of an asset or a game. Give cover to an image of the page (kind image in asset_get, or game_list for a game), or add one with upload_id. |
| `upload.not_found` | Do not send the file again at once: this upload may already have become an asset. Look first with job_list, then asset_search. Only if nothing is there, it was cleaned up or never existed: start again with upload_start, or asset_upload in the local package. For an image of an asset page, look at the page with asset_get instead; if it is not there, send it again with media_upload, or upload_start with use: media. |
| `upload.incomplete` | Some parts are missing. Send every part to its address, then call again with the same upload_id: upload_finish for a file to import, asset_update (media) for an image of an asset page. In the local package: call asset_upload again, or media_upload for an image of a page. |
| `upload.not_pending` | This upload is already finished or refused. Look for its import with job_list, then its asset with asset_search, before sending the file again. For an image of an asset page, look at the page with asset_get instead; if it is not there, send it again with media_upload, or upload_start with use: media. |
| `upload.wrong_use` | This upload was started for another use. An image of an asset page starts with upload_start and use "media", then goes to asset_update (media), never to upload_finish. A file to import starts without use, then goes to upload_finish. Start the right upload and send the file again. |
| `upload.content_refused` | The content of the file does not match its type, and the upload was removed. Check the file, then start again with upload_start, or asset_upload in the local package. For an image of an asset page, with media_upload, or upload_start with use: media. |
| `studio.share_unavailable` | Putting games online is not open yet, and nothing was changed. Tell the user, without a date. |
| `studio.web_missing` | The web version of the game as it is now is not ready, and nothing was put online. Read publication.targets in game_list: if web is running, wait; if not, offer game_publish with web, whose price is told first. |
| `studio.server_missing` | Players are using the server of the version online, and the one of this version is not built: the game online stays as it is. Tell the user. For the game as it is now, offer game_publish with web and server, whose cost is told first, then call share again. For an older version, go back to it in the game first, with roll_back. |
| `studio.server_absent` | The game is online: tell the user what does not work yet. Current version of the game: offer to build its server, with game_publish and server, with no need to put it online again. Older version: go back to it in the game first, with roll_back, or keep the current game; build web and server, then put it online with share. The cost is told first. |
| `studio.server_updating` | The server of this game is still changing to the version put online before, and the game online stays as it is. Tell the user, wait a few minutes, read game_list, then call again. |
| `studio.build_starting` | The build is still starting, and was not stopped. Wait a few seconds, then call game_save again with the same arguments. |
| `studio.nothing_to_stop` | Nothing is being built in this game, and nothing was changed: the build may have just ended. Read the game with game_list, and tell the user what it holds. |
| `game.preview_running` | A preview is already being made in this workspace, one at a time. Nothing was started, and nothing is paid: call again in a few minutes. |
| `game.export_service_down` | The build service cannot be reached for the moment. Tell the user, and read game_list again later: do not send the request in a loop. |
| `game_project.no_room` | The space has no room left for this. Tell the user: they can empty the trash or delete assets on the site. Reading and cloning still work. |
| `game_project.git_unavailable` | Give message to the user. If it says that games are not open yet, stop there: trying again changes nothing. Otherwise, read game_list before trying again later: the change may have been made. |
| `game_project.push_refused` | GripForge refused what was sent, and nothing in the game changed: message says why. Correct it, or tell the user, then send it again. |
| `disk_usage.over` | The storage of the account is over its limit. Ask the user to free space or to get more, then call again. |
| `server.none` | This game has no server for now: nothing to start, set or pay. A game has one when its project holds server code and its web version is online: game_save with share. Tell the user. |
| `server.broken` | The machine of this server is broken, and calling again does not start it: the GripForge team is told and restarts it. Its disk and its backups are kept, and nothing is charged meanwhile. Tell the user, and read its state later with game_list. |
| `server.closed` | The hosting of servers is not open now. Nothing was started. Tell the user, give no date, and do not try again. |
| `server.agreement_needed` | The user has not accepted the cost of this server yet, or one of its prices went up since. Nobody can open it, and nothing is paid. Call set_server with the machine and a limit, capDay, tell the user the cost, and send its confirm only after a clear yes. |
| `server.price_changed` | The price changed since it was told. Nothing was set nor paid. Call again without confirm, tell the user the new cost, and wait for a clear yes. |
| `server.price_missing` | This machine has no price yet, so nothing was started. It is not free. Offer one that has a price: game_list with server machines. |
| `server.no_credits` | Not enough credits: the server stays closed, and its backups are kept. Tell the user, who buys credits on the site: account_get gives buy_url. Never buy for them. |
| `server.cap_reached` | The limit that the user set, capDay or capMonth, is reached: the server stays closed. Tell them. Raise it only if they ask, with set_server and a clear yes to its estimate. |
| `server.paused` | The server is paused, or the game is not online. Offline: offer share first. Else read reason with game_list and server state: credits or cap, the user decides; trash, take the game out first; anything else, only GripForge can open it again. Tell the user. |
| `server.backup_failed` | The backup did not work, and no older one was replaced. Read the state and the backups with game_list, and tell the user. Do not start nor restore anything by yourself. |
| `server.backup_unknown` | This backup is not there, or no longer. Nothing was done. Read the list again, game_list with server backups, and tell the user which ones are left. Never choose another one for them. |
| `server.not_ready` | Only a server that is ready can be saved now. Read its state: when it is off, its last backup already holds everything. Do not start it only for that: tell the user. |
| `server.starts_limited` | Too many servers are starting at the same time. Nothing was started nor charged. Wait retry_after_s, then call once more. Do not repeat in a loop: tell the user. |
| `server.too_many` | This account already has as many servers open as it may. Nothing was started. Tell the user, who chooses which one to stop: never stop one for them. |
| `server.update_running` | The game is being updated, and its server with it: it cannot be stopped nor given a backup now. Read its state about every ten seconds, then ask again. Tell the user. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it, on the page "API keys" of their account. |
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
    "commit": "9ab39ab39ab39ab39ab39ab39ab39ab39ab39ab3",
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

### Stop the build of a game

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "stop",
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

### Write the page of a game, with an image and a video

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "present",
    "game_id": "$fixture.game",
    "page": {
      "title": "Castle at dusk",
      "summary": "Hold the keep until dawn.",
      "media": [
        {
          "upload_id": "$fixture.uploadMedia",
          "caption": "The keep",
          "cover": true
        },
        {
          "video_url": "$fixture.videoUrl"
        }
      ]
    }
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
    "trashed_at": null,
    "url": "$any"
  },
  "page": {
    "title": "Castle at dusk",
    "summary": "Hold the keep until dawn.",
    "description": null,
    "media": "$any"
  },
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Put an image first, and take another one off

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "present",
    "game_id": "$fixture.game",
    "page": {
      "media": [
        {
          "media_id": "$fixture.gamemedia",
          "remove": true
        },
        {
          "media_id": "$fixture.gamemedia2",
          "position": 0,
          "cover": true
        }
      ]
    }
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
    "trashed_at": null,
    "url": "$any"
  },
  "page": {
    "title": null,
    "summary": null,
    "description": null,
    "media": [
      {
        "media_id": "$any",
        "kind": "image",
        "url": "$any",
        "caption": null,
        "cover": true
      }
    ]
  },
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### The user said yes: the web version goes online

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "share",
    "game_id": "$fixture.game",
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

### The user said yes: the game is no longer online

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "unshare",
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
    "trashed_at": null,
    "url": "$any"
  },
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Try the game without putting it online

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "preview",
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
    "head": "$any",
    "size_bytes": "$any",
    "updated_at": "$any",
    "trashed_at": null,
    "url": "$any"
  },
  "preview": {
    "state": "building"
  },
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### The cost of the server by the hour: nothing has started

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "start_server",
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
    "trashed_at": null,
    "url": "$any"
  },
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
  "estimate": {
    "creditsPerHour": 0.25,
    "creditsPerGibSent": 0.5,
    "diskCreditsPerMonth": 0.25,
    "creditsPerDayMax": 5,
    "balance": 40,
    "hoursLeft": 160
  },
  "confirm": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### The user said yes: the server opens

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "start_server",
    "confirm": "$fixture.confirm",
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
    "trashed_at": null,
    "url": "$any"
  },
  "server": {
    "state": "starting",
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
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### What other settings would cost: nothing has changed

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "set_server",
    "settings": {
      "keepReady": true,
      "capDay": 10
    },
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
    "trashed_at": null,
    "url": "$any"
  },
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
  "estimate": {
    "creditsPerHour": 0.25,
    "creditsPerGibSent": 0.5,
    "diskCreditsPerMonth": 0.25,
    "creditsPerDayMax": 10,
    "balance": 40,
    "hoursLeft": 160
  },
  "confirm": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### The user said yes to these settings

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "set_server",
    "settings": {
      "keepReady": true,
      "capDay": 10
    },
    "confirm": "$fixture.confirm",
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
    "trashed_at": null,
    "url": "$any"
  },
  "server": {
    "state": "off",
    "reason": null,
    "settings": {
      "machine": "small",
      "region": "europe",
      "idleMinutes": 2,
      "maxMatchMinutes": 60,
      "playersPerMatch": 8,
      "keepReady": true,
      "backupMinutes": 5,
      "autoWake": true,
      "capDay": 10,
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
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Stop the server: it saves first

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "stop_server",
    "game_id": "$fixture.opengame"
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
    "trashed_at": null,
    "url": "$any"
  },
  "server": {
    "state": "draining",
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
    "players": 2,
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
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Save its database now

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "back_up_server",
    "game_id": "$fixture.opengame"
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
    "trashed_at": null,
    "url": "$any"
  },
  "server": {
    "state": "ready",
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
    "players": 2,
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
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Before an older backup comes back: nothing has changed

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "restore_server",
    "backup_id": "$fixture.backup",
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
    "trashed_at": null,
    "url": "$any"
  },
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
  "confirm": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### The user said yes: the backup comes back

Call:

```json
{
  "name": "game_save",
  "arguments": {
    "command": "restore_server",
    "backup_id": "$fixture.backup",
    "confirm": "$fixture.confirm",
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
    "trashed_at": null,
    "url": "$any"
  },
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
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
