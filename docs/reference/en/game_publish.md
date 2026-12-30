# game_publish

[Tools reference](README.md) / [Game (advanced users)](game.md)

**Publish a game**

> **Preview.** Not open to everyone yet: it works only once it is in your list. It may still change.

Publish a game as it is now: a numbered version, one archive with the targets asked for. Always in credits: tell the cost per target, get a clear yes from the user, then call again with confirm. Then job_get; web ready: offer game_save share. Recipe: mcp/guides/game.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `spend` |
| Cost | Nothing to confirm while the weekly usage of the subscription pays. When credits or an included creation would pay, the cost is announced and nothing starts before `confirm` |
| Answer | A job, at once: the work goes on after the answer. Or a cost to confirm: nothing was started. |
| Effect | Writes |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Need it answers | Publish the game and get a link. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `game_id` | `string` | yes | From game_list. |
| `targets` | `("web" \| "windows" \| "macos" \| "linux" \| "apk" \| "aab" \| "server")[]` | yes | Only those the user asks for, available in game_list. apk, aab: Android. server: its server. |
| `confirm` | `string` | no | As in generation_start, 15 minutes, after a clear yes to the cost. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `job` | `object \| null` | yes | Null: see confirmation. cost, charged: in credits, null if the subscription pays; a failure is not charged. next: the next call, tool and args. |
| `job.id` | `string` | yes | Pass it as job_id. |
| `job.kind` | `"generation" \| "import" \| "studio"` | yes |  |
| `job.status` | `"queued" \| "running" \| "waiting_user" \| "succeeded" \| "failed" \| "cancelled"` | yes |  |
| `job.progress` | `number \| null` | yes |  |
| `job.title` | `string \| null` | no | Name for the user. |
| `job.cost` | `number \| null` | no | Cost in credits. Null when the account sees no cost. |
| `job.charged` | `number \| null` | no | Credits really charged, nothing for a failure. Null when the subscription pays. |
| `job.poll_after_s` | `number \| null` | no | Seconds to wait before job_get. Null when the job is over. |
| `job.created_at` | `string` | no | When it was asked for: ISO 8601, UTC. |
| `job.result` | `object \| null` | no |  |
| `job.result.assets` | `object[]` | yes |  |
| `job.result.assets[].asset_id` | `string` | yes |  |
| `job.result.assets[].version` | `integer \| null` | no |  |
| `job.result.assets[].name` | `string` | yes |  |
| `job.result.assets[].category` | `string` | yes | 3d, texture, sky, hud, animation… |
| `job.result.assets[].studio_url` | `string \| null` | no |  |
| `job.result.assets[].proposal` | `boolean` | no | True for a generated image that is not kept yet. |
| `job.result.values` | `object` | no | What was made or found instead of an asset: a HUD theme, the advice of an analysis, a place shown. |
| `job.error` | `object \| null` | no |  |
| `job.error.code` | `string` | yes |  |
| `job.error.message` | `string` | yes |  |
| `job.error.how_to_fix` | `string` | yes |  |
| `job.error.url` | `string \| null` | no | Page to give to the user. |
| `job.error.fields` | `object \| null` | no | By path of the faulty argument, as /params/type. |
| `job.error.fields.*` | `string[]` | no |  |
| `job.error.retry_after_s` | `number \| null` | no | Seconds to wait before calling again. |
| `job.studio_url` | `string \| null` | no |  |
| `job.next` | `object \| null` | no | The next call, ready to send. |
| `job.next.tool` | `string` | yes |  |
| `job.next.args` | `object` | yes |  |
| `confirmation` | `object \| null` | yes | To tell the user first. Null once started. |
| `confirmation.pays` | `"credits" \| "included"` | yes | credits: purchased credits. included: a creation given by the subscription or bought in a pack. |
| `confirmation.credits` | `number \| null` | yes | Purchased credits it costs, never charged above: say "N credits". Null when an included creation pays. |
| `confirmation.units` | `object \| null` | yes | Included creations it costs: say "1 model, 4 of 5 left". Null when credits pay. |
| `confirmation.units.kind` | `string` | yes | models, concepts (1 per image), textures, animations, vfx, huds… |
| `confirmation.units.count` | `integer` | yes | How many it takes. |
| `confirmation.units.left` | `integer` | yes | Left now, before this start. |
| `confirmation.units.total` | `integer` | yes | Out of how many. |
| `confirmation.out_of_pack` | `string[]` | yes | Options asked for that stop an included creation from paying. |
| `confirmation.confirm` | `string` | yes | After a clear yes of the user to this cost, call again: same arguments, and this value. |
| `confirmation.parts` | `object[]` | no | The price of each thing, when several are paid at once. |
| `confirmation.parts[].part` | `string` | yes |  |
| `confirmation.parts[].credits` | `number` | yes |  |
| `confirmation.notes` | `object` | no | What the game will not have as asked. Tell it before the yes. |
| `confirmation.notes.simplified` | `string[]` | yes |  |
| `confirmation.notes.postponed` | `string[]` | yes |  |
| `confirmation.notes.assumed` | `string[]` | yes |  |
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
| `game_project.git_unavailable` | Give message to the user. If it says that games are not open yet, stop there: trying again changes nothing. Otherwise, read game_list before trying again later: the change may have been made. |
| `disk_usage.over` | The storage of the account is over its limit. Ask the user to free space or to get more, then call again. |
| `game.export_soon` | This target is coming soon. Tell the user, give no date, and offer those that are available in game_list. |
| `game.export_no_server` | This game has no server, so there is no server to build, and nothing was started. Tell the user; the other targets do not need it. |
| `game.export_server_late` | The web version of this game was built without its server, so both have to be built together, and nothing was started nor charged. Tell the user, and if they want it, call game_publish again with web and server: the cost of both is told first. |
| `game.export_not_online` | This game has a server, and a version to install has to know where to reach it. If its build had started, its credits are given back. Put the game online first, with share of game_save if the user agrees, then ask for this target again. |
| `game.export_no_price` | This target has no price yet, so it cannot be asked for. Tell the user: it is not free, and there is no date. Offer those that are available in game_list. |
| `game.export_service_down` | The build service cannot be reached for the moment. Tell the user, and read game_list again later: do not send the request in a loop. |
| `credits.cannot_pay` | Nothing was started. Give the user the message and the link in "url" to unblock the account, then call again with the same arguments. |
| `credits.payment_changed` | Nothing was started nor charged: what would pay changed while it was being started. Call again with the same arguments and the same idempotency_key, without confirm. If it has a cost to confirm, the answer announces it: tell the user, and confirm only once they agree. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it, on the page "API keys" of their account. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project, a game or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, game_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### The cost of two targets: nothing has started

Call:

```json
{
  "name": "game_publish",
  "arguments": {
    "game_id": "$fixture.game",
    "targets": [
      "web",
      "windows"
    ]
  }
}
```

Result:

```json
{
  "job": null,
  "confirmation": {
    "pays": "credits",
    "credits": "$any",
    "units": null,
    "out_of_pack": [],
    "parts": [
      {
        "part": "web",
        "credits": "$any"
      },
      {
        "part": "windows",
        "credits": "$any"
      }
    ],
    "confirm": "$any"
  },
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### The user said yes

Call:

```json
{
  "name": "game_publish",
  "arguments": {
    "game_id": "$fixture.game",
    "targets": [
      "web",
      "windows"
    ],
    "confirm": "$fixture.confirm"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$any",
    "kind": "generation",
    "status": "queued",
    "progress": 0,
    "title": "$any",
    "cost": "$any",
    "charged": 0,
    "poll_after_s": 10,
    "result": null,
    "error": null,
    "studio_url": null,
    "next": {
      "tool": "job_get",
      "args": {
        "job_id": "$any"
      }
    }
  },
  "confirmation": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
