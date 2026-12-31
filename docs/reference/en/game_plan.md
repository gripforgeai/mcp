# game_plan

[Tools reference](README.md) / [Game (advanced users)](game.md)

**Plan a game**

> **Preview.** Not open to everyone yet: it works only once it is in your list. It may still change.

Plan a game before making it: suggests templates and kits, then composes the plan from your choices. Then job_get. Questions and calculated plans are free; with the subscription, ask nothing. A cost to confirm needs a clear yes from the user. Recipe: mcp/guides/game.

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
| `prompt` | `string` | yes | The game in the words of the user, whole. With scope docs: the subject. |
| `scope` | `"all" \| "templates" \| "kits" \| "templates+kits" \| "docs"` | no | all by default. A part alone: suggestions, free. |
| `mode` | `"full" \| "step"` | no | step: always free, with scope all only. full by default. |
| `answers` | `object[]` | no | Every choice so far. kits: one entry per kit. Without view, nothing can cost. |
| `answers[].question_id` | `"engine" \| "view" \| "template" \| "kits" \| "platforms"` | yes | A question, or your own choice. engine: only gripforge is open; godot, unreal, unity: coming soon, free. |
| `answers[].choice` | `string` | yes | choice of an option, id of a suggestion, or none. |
| `plan` | `string` | no | Their plan or one agreed to, whole: kept, never rewritten. |
| `assets` | `("generation" \| "community")[]` | no | Left out: theirs and free community ones. \[\]: official only. generation: only if asked. |
| `sources` | `object` | no | What the user allows to draw from. Never changed. |
| `sources.games` | `string[]` | no | game_id of their games. |
| `sources.assets` | `string[]` | no | asset_id of their assets. |
| `sdk_version` | `string` | no | As in sdk_list; of a branch, its current build. The current version by default. |
| `language` | `string` | no | Language of the plan: two letters, en by default. |
| `calculated_only` | `boolean` | no | true: always free, less detailed. |
| `confirm` | `string` | no | As in generation_start: only after a clear yes of the user to the cost of confirmation. |
| `idempotency_key` | `string` | yes | Unique: new for each request, each answer and after a failed job; the same to confirm, or after an error without a job. |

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
| `confirmation` | `object \| null` | yes | A cost to tell the user first. Null once started. |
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
| `game.not_a_game` | No plan was made, and it is free: the request does not describe a game. Ask the user what they want to play, then call again with a new idempotency_key. For an asset alone, see generator_list. |
| `game.forbidden_content` | No plan was made: a part of the request asks for a content that is not allowed. The message says which. Tell the user, and call again without it, with a new idempotency_key. |
| `game.unknown_choice` | No plan was made, and it is free: an answer is not one of the choices. message names it and gives the valid ones. Correct it, then call again with a new idempotency_key. |
| `game.choice_conflict` | No plan was made, and it is free: two choices exclude each other, as message says. Ask the user which one to keep, then call again with a new idempotency_key. |
| `game.sdk_version_unknown` | No plan was made, and it is free: this version of the SDK does not exist. Leave sdk_version out for the current one, or give one that sdk_list shows, with a new idempotency_key. |
| `game.sdk_unavailable` | No plan was made, and it is free: the server cannot read the SDK for the moment. Try again later: same idempotency_key if there was no job, a new one if a job failed. Or make the game without a plan: doc_get mcp/guides/game. |
| `game.sdk_publishing` | No plan was made, and it is free: a version of the SDK is being published. Call again in a few minutes: same idempotency_key if there was no job, a new one if a job failed. |
| `game.plan_failed` | Tell the user that this plan could not be written and that they pay nothing for it. Do not start it again by yourself: offer a calculated plan, free (calculated_only), or another attempt, a new request with a new idempotency_key. |
| `game_project.git_unavailable` | Give message to the user. If it says that games are not open yet, stop there: trying again changes nothing. Otherwise, read game_list before trying again later: the change may have been made. |
| `game.simpler` | Nothing is blocked. Tell the user what message lists: the parts of the game that are simpler, or left for later. Then go on, and ask nothing. |
| `credits.cannot_pay` | Nothing was started. Give the user the message and the link in "url" to unblock the account, then call again with the same arguments. |
| `credits.payment_changed` | Nothing was started nor charged: what would pay changed while it was being started. Call again with the same arguments and the same idempotency_key, without confirm. If it has a cost to confirm, the answer announces it: tell the user, and confirm only once they agree. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it, on the page "API keys" of their account. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project, a game or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, game_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### First call: suggestions and what to ask, free

Call:

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A small castle to explore on foot: find three keys, open the gate, avoid the guard.",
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
        "status": "question",
        "engine": "gripforge",
        "plan": {
          "schema": "gripforge.game-plan/2",
          "engine": "gripforge",
          "writtenBy": "calculated",
          "suggestions": {
            "templates": [
              {
                "id": "exploration",
                "title": "$any",
                "why": "$any"
              }
            ],
            "kits": [
              {
                "id": "game.inventory",
                "title": "$any",
                "why": "$any"
              },
              {
                "id": "ai.patrol",
                "title": "$any",
                "why": "$any"
              }
            ]
          },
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
          "question": "How is the game seen?",
          "options": [
            {
              "choice": "third_person",
              "title": "Behind the character",
              "why": "The user sees their character walk.",
              "recommended": false
            },
            {
              "choice": "first_person",
              "title": "Through their eyes",
              "why": "Closer to the walls and to the guard.",
              "recommended": false
            },
            {
              "choice": "pointer",
              "title": "From above",
              "why": "The user points where to go.",
              "recommended": false
            },
            {
              "choice": "vehicle",
              "title": "In a vehicle",
              "why": "The user drives.",
              "recommended": false
            },
            {
              "choice": "none",
              "title": "No character",
              "why": "Cards, quiz, chess.",
              "recommended": false
            }
          ],
          "remaining": 2
        },
        "questions": [],
        "assumptions": [],
        "later": [],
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

### The choices are made: the plan and its steps, free

Call:

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A small castle to explore on foot: find three keys, open the gate, avoid the guard.",
    "answers": [
      {
        "question_id": "view",
        "choice": "third_person"
      },
      {
        "question_id": "template",
        "choice": "exploration"
      },
      {
        "question_id": "kits",
        "choice": "game.inventory"
      },
      {
        "question_id": "kits",
        "choice": "ai.patrol"
      },
      {
        "question_id": "platforms",
        "choice": "web"
      }
    ],
    "calculated_only": true,
    "idempotency_key": "doc-castle-4"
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
          "suggestions": "$any",
          "content": [
            {
              "id": "key",
              "name": "$any",
              "at": "game.items"
            }
          ],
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
              "done": "$any",
              "install": [
                "core.input"
              ],
              "content": [],
              "project": "$any"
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
              "done": "$any",
              "install": [
                "game.inventory"
              ],
              "content": [
                "key"
              ]
            }
          ],
          "warnings": "$any",
          "unverified": "$any",
          "request": {
            "prompt": "A small castle to explore on foot: find three keys, open the gate, avoid the guard."
          }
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
        "assumptions": [
          {
            "id": "platforms",
            "choice": "web",
            "text": "$any"
          }
        ],
        "later": [
          {
            "title": "$any",
            "what": "$any",
            "simpler": false,
            "step": null
          }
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

### The engine is not clear: the question comes before the others, free

Call:

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A card duel like the ones made in Unity.",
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
          "suggestions": {
            "templates": [],
            "kits": []
          },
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
              "recommended": true
            },
            {
              "choice": "unity",
              "title": "Unity",
              "why": "Coming very soon: no plan is possible today.",
              "recommended": false
            }
          ],
          "remaining": 3
        },
        "questions": [],
        "assumptions": [],
        "later": [],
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

### Step by step: the view is known, the plan stands, one question is left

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
        "choice": "pointer"
      },
      {
        "question_id": "kits",
        "choice": "none"
      }
    ],
    "idempotency_key": "doc-farm-2"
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
            }
          ],
          "warnings": "$any",
          "unverified": "$any",
          "suggestions": "$any"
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
        "questions": [
          {
            "question_id": "platforms",
            "question": "Where is it played?",
            "options": [
              {
                "choice": "web",
                "title": "In the browser",
                "why": "Nothing to install.",
                "recommended": true
              },
              {
                "choice": "web+mobile",
                "title": "Browser and phone",
                "why": "Bigger buttons, lighter scenes.",
                "recommended": false
              }
            ]
          }
        ],
        "assumptions": [],
        "later": [],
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

### The plan written for this game, an option: the cost is announced, nothing starts

Call:

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A small castle to explore on foot: find three keys, open the gate, avoid the guard.",
    "assets": [
      "community"
    ],
    "answers": [
      {
        "question_id": "view",
        "choice": "third_person"
      },
      {
        "question_id": "kits",
        "choice": "game.inventory"
      }
    ],
    "idempotency_key": "doc-castle-2",
    "sources": {
      "games": [
        "$fixture.game"
      ],
      "assets": [
        "$fixture.asset3d"
      ]
    }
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
  "warnings": [
    {
      "code": "game.platform_web",
      "message": "$any",
      "how_to_fix": "$any"
    }
  ]
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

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
    "answers": [
      {
        "question_id": "view",
        "choice": "third_person"
      },
      {
        "question_id": "kits",
        "choice": "game.inventory"
      }
    ],
    "confirm": "$fixture.confirmPlan",
    "idempotency_key": "doc-castle-2",
    "sources": {
      "games": [
        "$fixture.game"
      ],
      "assets": [
        "$fixture.asset3d"
      ]
    }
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
  "warnings": [
    {
      "code": "game.platform_web",
      "message": "$any",
      "how_to_fix": "$any"
    }
  ]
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
    "assets": [
      "generation",
      "community"
    ],
    "language": "en",
    "answers": [
      {
        "question_id": "view",
        "choice": "third_person"
      },
      {
        "question_id": "platforms",
        "choice": "web+desktop"
      }
    ],
    "idempotency_key": "doc-harbour-1",
    "sources": {
      "games": [
        "$fixture.game"
      ],
      "assets": [
        "$fixture.asset3d"
      ]
    }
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

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### The kits only, for one version of the SDK: too long to be given here, a summary and the file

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
          "kits": [],
          "optional_kits": [
            "$any"
          ],
          "suggestions": {
            "templates": [],
            "kits": [
              {
                "id": "$any",
                "title": "$any",
                "why": "$any"
              }
            ]
          },
          "warnings": [
            {
              "code": "$any",
              "message": "$any"
            }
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
        "assumptions": [],
        "later": [],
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
    "answers": [
      {
        "question_id": "engine",
        "choice": "unity"
      }
    ],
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
        "assumptions": [],
        "later": [],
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
