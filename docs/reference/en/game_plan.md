# game_plan

[Tools reference](README.md) / [Game (advanced users)](game.md)

**Plan a game**

> **Planned.** This tool is not available yet.

Plan a game before making it: templates, kits and steps, from a few words or a plan to complete, at once or step by step. Then job_get. Questions and calculated plans are free. If credits or an included creation would pay, nothing starts: say the cost, get a clear yes from the user, then call again with confirm. Recipe: doc_get mcp/guides/game.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `spend` |
| Cost | Nothing to confirm while the weekly usage of the subscription pays. When credits or an included creation would pay, the cost is announced and nothing starts before `confirm` |
| Answer | A job, at once: the work goes on after the answer. Or a cost to confirm: nothing was started. |
| Effect | Writes |
| Called twice with the same arguments | Same effect as once |
| Since version | 1.0.0 |
| Need it answers | Turn an idea of a game into a plan that can be followed step by step. Know what a generation costs before it is paid. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `prompt` | `string` | yes | The game in the words of the user, a few or many. With scope docs: the subject. |
| `scope` | `"all" \| "templates" \| "kits" \| "templates+kits" \| "docs"` | no | all by default. A part alone: calculated, free. |
| `mode` | `"full" \| "step"` | no | step: one question at a time, with scope all only. full by default. |
| `answers` | `object[]` | no | Every answer so far. |
| `answers[].question_id` | `string` | yes | The one of the question. |
| `answers[].choice` | `string` | yes | choice of an option, or the words of the user. |
| `plan` | `string` | no | A plan already written, to complete: kept word for word. |
| `engine` | `"gripforge" \| "godot" \| "unreal" \| "unity"` | no | Left out: read in prompt. Only gripforge is open; the others are coming soon, and the answer says so, free. |
| `platforms` | `("web" \| "desktop" \| "mobile")[]` | no | Where it is played. |
| `assets` | `("generation" \| "community")[]` | no | What the user allows beyond the official assets. Left out: nothing. A plan makes and adds none. |
| `sdk_version` | `string` | no | As in sdk_list; of a branch, its current build. The current version by default. |
| `language` | `string` | no | Language of the plan: two letters, en by default. |
| `calculated_only` | `boolean` | no | true: always free, less detailed. |
| `confirm` | `string` | no | As in generation_start: only after a clear yes of the user to the cost of confirmation. |
| `idempotency_key` | `string` | yes | Unique string: new for each request, each answer and after a failed job; the same to confirm, or after an error without a job. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `job` | `object \| null` | yes | Null: not started, see confirmation. cost, charged: in credits, null if the subscription pays; a failure is not charged. next: the next call, tool and args. |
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
| `job.result.values` | `object` | no | What was made or found instead of an asset, or shown by the user. Example: a HUD theme, the advice of an analysis before an import, a place shown. |
| `job.error` | `object \| null` | no |  |
| `job.error.code` | `string` | yes |  |
| `job.error.message` | `string` | yes |  |
| `job.error.how_to_fix` | `string` | yes |  |
| `job.error.url` | `string \| null` | no | Page to give to the user. |
| `job.error.fields` | `object \| null` | no | Messages by path of the faulty argument. Example of a path: /params/type. |
| `job.error.fields.*` | `string[]` | no |  |
| `job.error.retry_after_s` | `number \| null` | no | Seconds to wait before calling again. |
| `job.studio_url` | `string \| null` | no |  |
| `job.next` | `object \| null` | no | The next call, ready to send. |
| `job.next.tool` | `string` | yes |  |
| `job.next.args` | `object` | yes |  |
| `confirmation` | `object \| null` | yes | A cost to announce to the user before anything starts. Null when the job was started. |
| `confirmation.pays` | `"credits" \| "included"` | yes | credits: purchased credits. included: a creation given by the subscription or bought in a pack. |
| `confirmation.credits` | `number \| null` | yes | Purchased credits it costs, never charged above: say "N credits". Null when an included creation pays. |
| `confirmation.units` | `object \| null` | yes | Included creations it costs: say "1 model, 4 of 5 left". Null when credits pay. |
| `confirmation.units.kind` | `string` | yes | models, concepts (one per image), textures, animations, vfx, huds… |
| `confirmation.units.count` | `integer` | yes | How many it takes. |
| `confirmation.units.left` | `integer` | yes | Left now, before this start. |
| `confirmation.units.total` | `integer` | yes | Out of how many. |
| `confirmation.out_of_pack` | `string[]` | yes | Options asked for that stop an included creation from paying. |
| `confirmation.confirm` | `string` | yes | After a clear yes of the user to this cost, call again with the same arguments and this value. |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `game.not_a_game` | No plan was made, and it is free: the request does not describe a game. Ask the user what they want to play, then call again with a new idempotency_key. For an asset alone, see generator_list. |
| `game.sdk_version_unknown` | No plan was made, and it is free: this version of the SDK does not exist. Leave sdk_version out for the current one, or give one that sdk_list shows, with a new idempotency_key. |
| `game.sdk_unavailable` | No plan was made, and it is free: the server cannot read the SDK for the moment. Try again later: same idempotency_key if there was no job, a new one if a job failed. Or make the game without a plan: doc_get mcp/guides/game. |
| `game.sdk_publishing` | No plan was made, and it is free: a version of the SDK is being published. Call again in a few minutes: same idempotency_key if there was no job, a new one if a job failed. |
| `game.plan_failed` | Tell the user that this plan could not be written and that they pay nothing for it. Do not start it again by yourself: offer a calculated plan, free (calculated_only), or another attempt, a new request with a new idempotency_key. |
| `credits.cannot_pay` | Nothing was started. Give the user the message and the link in "url" to unblock the account, then call again with the same arguments. |
| `credits.payment_changed` | Nothing was started nor charged: what would pay changed while it was being started. Call again with the same arguments and the same idempotency_key, without confirm. If it has a cost to confirm, the answer announces it: tell the user, and confirm only once they agree. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### A calculated plan: free, given at once

Call:

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A small castle to explore on foot: find three keys, open the gate, avoid the guard.",
    "platforms": [
      "web"
    ],
    "calculated_only": true,
    "idempotency_key": "doc-castle-1"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$any",
    "kind": "generation",
    "status": "succeeded",
    "progress": 100,
    "title": "$any",
    "cost": 0,
    "charged": 0,
    "poll_after_s": null,
    "result": {
      "assets": [],
      "values": {
        "schema": "gripforge.game-planned/1",
        "status": "planned",
        "engine": "gripforge",
        "plan": {
          "schema": "gripforge.game-plan/2",
          "engine": "gripforge",
          "writtenBy": "calculated",
          "steps": [
            {
              "id": "base",
              "title": "$any",
              "goal": "$any",
              "status": "todo",
              "after": [],
              "read": "$any",
              "files": [
                {
                  "path": "project.gripforge",
                  "action": "edit"
                }
              ],
              "done": "$any"
            },
            {
              "id": "keys",
              "title": "$any",
              "goal": "$any",
              "status": "todo",
              "after": [
                "base"
              ],
              "read": "$any",
              "files": [
                {
                  "path": "project.gripforge",
                  "action": "edit"
                }
              ],
              "done": "$any"
            }
          ],
          "warnings": "$any",
          "unverified": "$any"
        },
        "summary": null,
        "file": {
          "name": "game-plan.json",
          "url": "$any",
          "url_expires_at": "$any",
          "size_bytes": "$any",
          "sha256": "9f2c4be07a1d5386c0e47b92f15d3a688be0c71d24f9a5360b7e81cd45a2f619"
        },
        "question": null,
        "questions": [],
        "not_covered": [],
        "coming_soon": null
      }
    },
    "error": null,
    "studio_url": null,
    "next": null
  },
  "confirmation": null,
  "warnings": []
}
```

`$any` stands for any value.

### The request is not clear: a partial plan, not to follow yet, and the questions to ask the user first

Call:

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A card duel like the ones made in Unity, played with cards, but also on foot in the town.",
    "calculated_only": true,
    "idempotency_key": "doc-cards-1"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$any",
    "kind": "generation",
    "status": "succeeded",
    "progress": 100,
    "title": "$any",
    "cost": 0,
    "charged": 0,
    "poll_after_s": null,
    "result": {
      "assets": [],
      "values": {
        "schema": "gripforge.game-planned/1",
        "status": "question",
        "engine": "gripforge",
        "plan": {
          "schema": "gripforge.game-plan/2",
          "engine": "gripforge",
          "writtenBy": "calculated",
          "steps": [
            {
              "id": "base",
              "title": "$any",
              "goal": "$any",
              "status": "todo",
              "after": [],
              "read": "$any",
              "files": [
                {
                  "path": "project.gripforge",
                  "action": "edit"
                }
              ],
              "done": "$any"
            }
          ],
          "warnings": "$any",
          "unverified": "$any"
        },
        "summary": null,
        "file": {
          "name": "game-plan.json",
          "url": "$any",
          "url_expires_at": "$any",
          "size_bytes": "$any",
          "sha256": "9f2c4be07a1d5386c0e47b92f15d3a688be0c71d24f9a5360b7e81cd45a2f619"
        },
        "question": {
          "question_id": "engine",
          "question": "Which engine is this game for?",
          "options": [
            {
              "choice": "gripforge",
              "title": "GripForge",
              "why": "Available: this plan is made for it.",
              "recommended": true,
              "paid": false
            },
            {
              "choice": "unity",
              "title": "Unity",
              "why": "Coming very soon: no plan is possible today.",
              "recommended": false,
              "paid": false
            }
          ],
          "remaining": 2
        },
        "questions": [
          {
            "question_id": "view",
            "question": "How is it played?",
            "options": [
              {
                "choice": "third_person",
                "title": "Behind the character",
                "why": "You see your character.",
                "recommended": false,
                "paid": false
              },
              {
                "choice": "none",
                "title": "No character to move",
                "why": "Cards and menus: you act on the screen.",
                "recommended": false,
                "paid": false
              }
            ]
          }
        ],
        "not_covered": [
          "card game"
        ],
        "coming_soon": null
      }
    },
    "error": null,
    "studio_url": null,
    "next": null
  },
  "confirmation": null,
  "warnings": []
}
```

`$any` stands for any value.

### Step by step: the first question, free

Call:

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A little farm game, calm, with animals to feed.",
    "mode": "step",
    "idempotency_key": "doc-farm-1"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$any",
    "kind": "generation",
    "status": "succeeded",
    "progress": 100,
    "title": "$any",
    "cost": 0,
    "charged": 0,
    "poll_after_s": null,
    "result": {
      "assets": [],
      "values": {
        "schema": "gripforge.game-planned/1",
        "status": "question",
        "engine": "gripforge",
        "plan": {
          "schema": "gripforge.game-plan/2",
          "engine": "gripforge",
          "writtenBy": "calculated",
          "steps": [
            {
              "id": "base",
              "title": "$any",
              "goal": "$any",
              "status": "todo",
              "after": [],
              "read": "$any",
              "files": [
                {
                  "path": "project.gripforge",
                  "action": "edit"
                }
              ],
              "done": "$any"
            }
          ],
          "warnings": "$any",
          "unverified": "$any"
        },
        "summary": null,
        "file": {
          "name": "game-plan.json",
          "url": "$any",
          "url_expires_at": "$any",
          "size_bytes": "$any",
          "sha256": "9f2c4be07a1d5386c0e47b92f15d3a688be0c71d24f9a5360b7e81cd45a2f619"
        },
        "question": {
          "question_id": "view",
          "question": "How is the farm seen?",
          "options": [
            {
              "choice": "third_person",
              "title": "Behind the character",
              "why": "The user walks among the animals.",
              "recommended": true,
              "paid": false
            },
            {
              "choice": "click_move",
              "title": "Point where to go",
              "why": "The whole farm at a glance.",
              "recommended": false,
              "paid": false
            }
          ],
          "remaining": 4
        },
        "questions": [],
        "not_covered": [],
        "coming_soon": null
      }
    },
    "error": null,
    "studio_url": null,
    "next": null
  },
  "confirmation": null,
  "warnings": []
}
```

`$any` stands for any value.

### Every answer so far, with a new key: the last question has an option that is paid

Call:

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A little farm game, calm, with animals to feed.",
    "mode": "step",
    "answers": [
      {
        "question_id": "view",
        "choice": "third_person"
      },
      {
        "question_id": "ambition",
        "choice": "2"
      },
      {
        "question_id": "platforms",
        "choice": "web"
      }
    ],
    "idempotency_key": "doc-farm-4"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$any",
    "kind": "generation",
    "status": "succeeded",
    "progress": 100,
    "title": "$any",
    "cost": 0,
    "charged": 0,
    "poll_after_s": null,
    "result": {
      "assets": [],
      "values": {
        "schema": "gripforge.game-planned/1",
        "status": "question",
        "engine": "gripforge",
        "plan": {
          "schema": "gripforge.game-plan/2",
          "engine": "gripforge",
          "writtenBy": "calculated",
          "steps": [
            {
              "id": "base",
              "title": "$any",
              "goal": "$any",
              "status": "todo",
              "after": [],
              "read": "$any",
              "files": [
                {
                  "path": "project.gripforge",
                  "action": "edit"
                }
              ],
              "done": "$any"
            }
          ],
          "warnings": "$any",
          "unverified": "$any"
        },
        "summary": null,
        "file": {
          "name": "game-plan.json",
          "url": "$any",
          "url_expires_at": "$any",
          "size_bytes": "$any",
          "sha256": "9f2c4be07a1d5386c0e47b92f15d3a688be0c71d24f9a5360b7e81cd45a2f619"
        },
        "question": {
          "question_id": "write",
          "question": "Who writes the content of the game?",
          "options": [
            {
              "choice": "calculated",
              "title": "The calculated plan",
              "why": "Free. Templates, kits and steps, without places nor characters.",
              "recommended": true,
              "paid": false
            },
            {
              "choice": "complete",
              "title": "A complete plan",
              "why": "Places, characters and rules are written for this game.",
              "recommended": false,
              "paid": true
            }
          ],
          "remaining": 1
        },
        "questions": [],
        "not_covered": [],
        "coming_soon": null
      }
    },
    "error": null,
    "studio_url": null,
    "next": null
  },
  "confirmation": null,
  "warnings": []
}
```

`$any` stands for any value.

### Credits would pay a written plan: the cost is announced, nothing starts

Call:

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A small castle to explore on foot: find three keys, open the gate, avoid the guard.",
    "assets": [
      "community"
    ],
    "idempotency_key": "doc-castle-2"
  }
}
```

Result:

```json
{
  "job": null,
  "confirmation": {
    "pays": "credits",
    "credits": 3,
    "units": null,
    "out_of_pack": [],
    "confirm": "$any"
  },
  "warnings": "$any"
}
```

`$any` stands for any value.

### The user said yes: the same call, with confirm

Call:

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A small castle to explore on foot: find three keys, open the gate, avoid the guard.",
    "assets": [
      "community"
    ],
    "confirm": "$fixture.confirmPlan",
    "idempotency_key": "doc-castle-2"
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
    "cost": 3,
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
  "warnings": "$any"
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### A subscriber gives a plan of their own to complete: the weekly usage pays, it starts at once

Call:

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "Complete my plan.",
    "plan": "1. A harbour at night. 2. A boat to repair. 3. The storm, then the end.",
    "platforms": [
      "desktop",
      "web"
    ],
    "assets": [
      "generation",
      "community"
    ],
    "language": "en",
    "idempotency_key": "doc-harbour-1"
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
    "cost": null,
    "charged": null,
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
  "warnings": "$any"
}
```

`$any` stands for any value.

### Only the kits, for one version of the SDK: too long to be given here, a summary and the file

Call:

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A racing game with twelve cars, weather, a garage and four championships.",
    "scope": "kits",
    "sdk_version": "v1.2.0",
    "idempotency_key": "doc-race-1"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$any",
    "kind": "generation",
    "status": "succeeded",
    "progress": 100,
    "title": "$any",
    "cost": 0,
    "charged": 0,
    "poll_after_s": null,
    "result": {
      "assets": [],
      "values": {
        "schema": "gripforge.game-planned/1",
        "status": "planned",
        "engine": "gripforge",
        "plan": null,
        "summary": {
          "title": "$any",
          "steps": [],
          "decisions": [],
          "templates": [],
          "kits": [
            "$any"
          ]
        },
        "file": {
          "name": "game-plan.json",
          "url": "$any",
          "url_expires_at": "$any",
          "size_bytes": "$any",
          "sha256": "9f2c4be07a1d5386c0e47b92f15d3a688be0c71d24f9a5360b7e81cd45a2f619"
        },
        "question": null,
        "questions": [],
        "not_covered": [
          "garage"
        ],
        "coming_soon": null
      }
    },
    "error": null,
    "studio_url": null,
    "next": null
  },
  "confirmation": null,
  "warnings": []
}
```

`$any` stands for any value.

### Another engine: coming soon, free

Call:

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A small castle to explore on foot: find three keys, open the gate, avoid the guard.",
    "engine": "unity",
    "idempotency_key": "doc-castle-3"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$any",
    "kind": "generation",
    "status": "succeeded",
    "progress": 100,
    "title": "$any",
    "cost": 0,
    "charged": 0,
    "poll_after_s": null,
    "result": {
      "assets": [],
      "values": {
        "schema": "gripforge.game-planned/1",
        "status": "coming_soon",
        "engine": "unity",
        "plan": null,
        "summary": null,
        "file": null,
        "question": null,
        "questions": [],
        "not_covered": [],
        "coming_soon": {
          "message": "$any",
          "next": [
            {
              "id": "gamekits",
              "title": "$any",
              "engine": "gripforge"
            },
            {
              "id": "export_assets",
              "title": "$any"
            }
          ]
        }
      }
    },
    "error": null,
    "studio_url": null,
    "next": null
  },
  "confirmation": null,
  "warnings": []
}
```

`$any` stands for any value.
