---
name: gripforge-game
description: "Make a game with GripForge on this computer: plan it from an idea or a plan already written, install the SDK or another version of it, create the base project, follow the plan, check, play in the browser, stop. Use when the user asks to install the GripForge SDK, or to plan, create, code, check, run or play a game, also when they name Godot, Unreal or Unity: coding for these engines is coming soon, and the recipe says what to offer today."
---

# Make a game on this computer

Plan a game, install the SDK, then create the base project, follow the plan, check and play on this computer.

> **Planned.** Not available yet: `game_plan`. A step that calls one of them can only be done once the tool is in your list.

**Which engine?** Today, a game is coded with GripForge and its gamekits only. Godot, Unreal and Unity are coming soon. If the user wants one of them, say so before starting anything: see the section on other engines.

The SDK holds the kits, the templates to read, the compiler that checks, and the player for the browser. Its tools need the local program: the hosted server alone has none of them. Only the plan needs a key; the rest needs none, and sends nothing. Today the SDK exists for Linux x64 only: when `supported` is false, say so and stop.

## Steps

1. Plan first, to make a game or add a large part to one; not to install the SDK, take up a game again or correct a detail. If the user named Godot, Unreal or Unity, stop here: it is coming soon, read the section `other-engines`. Otherwise send the game in their words, or their own plan in `plan`. In `assets`, only what they allow. This first answer is free: `suggestions`, in the plan, lists templates and kits, each with a reason, and `question` may hold what to ask. No suggestion is a normal result: look in the catalogue yourself, see `the-plan`. Without a key or without `game_plan`, go on without a plan.

   ```json
   {
     "tool": "game_plan",
     "arguments": {
       "prompt": "A small castle to explore on foot: find three keys, open the gate, avoid the guard.",
       "calculated_only": true,
       "idempotency_key": "castle-plan-1"
     }
   }
   ```

2. Choose: the server suggests, it does not guess. Keep the suggestions that this game really needs, and ask the user what you do not know. Call again with every choice in `answers`, one entry per kit, and a new `idempotency_key`: the server adds what these kits require, the base that plays and the steps. Free too. Without `calculated_only`, and once `view` is chosen, a plan is written for this game: an option, never needed. If the answer has `confirmation`, say the cost, wait for a clear yes, then call again with its `confirm`. If they refuse or cannot pay, keep `calculated_only`. The rest is in `the-plan`.

   ```json
   {
     "tool": "game_plan",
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
           "question_id": "platforms",
           "choice": "web"
         }
       ],
       "calculated_only": true,
       "idempotency_key": "castle-plan-2"
     }
   }
   ```

3. If the user named Godot, Unreal or Unity, stop: it is coming soon, read the section `other-engines`. Otherwise, see what is installed and what can be. If a version is installed, create the project with it, unless the user wants another one or the plan names another in `sdk`.

   ```json
   {
     "tool": "sdk_list",
     "arguments": {}
   }
   ```

4. When the user asks for the SDK, tell them the size and the folder, then install the current version: their request is enough, do not ask which version. While `status` is `downloading`, tell the progress and call again after `poll_after_s` seconds.

   ```json
   {
     "tool": "sdk_download",
     "arguments": {}
   }
   ```

5. Create the base project in a new folder, chosen with the user: it writes `project.gripforge`, commented. A project that is already there is never replaced. With a plan, save it whole beside it, in `game-plan.json`.

   ```json
   {
     "tool": "sdk_run",
     "arguments": {
       "command": "new",
       "project": "/projects/castle"
     }
   }
   ```

6. Before changing it, read the documentation that comes with this version: list the folder `docs/` in its `path`, given by `sdk_list`, and start with the page about writing a game. A page in English ends with `.en.md`. The templates and the kits of this version are listed here. A template is read, never copied.

   ```json
   {
     "tool": "sdk_run",
     "arguments": {
       "command": "list"
     }
   }
   ```

7. Make the game: the steps of the plan, one at a time, in the order of `after`; without a plan, small changes. Check after each one, before the next. A long answer is cut: a warning names the file that has it whole. When `ok` is false and there is a `report`, each entry of `report.issues` says what is wrong and often how to correct it: correct, then check again.

   ```json
   {
     "tool": "sdk_run",
     "arguments": {
       "command": "check",
       "project": "/projects/castle"
     }
   }
   ```

8. Play it: give `url` of the result to the user. The page reads the project live: after a change, reload it. An address that answers does not prove that the game plays well: ask the user what they see.

   ```json
   {
     "tool": "sdk_run",
     "arguments": {
       "command": "demo",
       "project": "/projects/castle"
     }
   }
   ```

9. Stop it when the user has finished. It also stops with this program.

   ```json
   {
     "tool": "sdk_run",
     "arguments": {
       "command": "stop",
       "project": "/projects/castle"
     }
   }
   ```

## The plan

When `game_plan` is in your list, it answers with a job. If it is not over, read it with `job_get`. `result.values` has a `status`:

- `planned`: the plan is finished: `plan` has it all, and its steps, except for a part alone (`scope`), which has none. When it is too long, `plan` is null: `summary` gives its steps, decisions, templates, kits, optional kits, suggestions and warnings, and `file` the address of the whole plan. Download it to the folder of the game rather than reading it all here.
- `question`: **the plan is not finished: it has no steps, and must not be followed yet.** It comes when the engine is not clear, or when nobody said how the game is seen. Do not answer in place of the user. Ask `question`, with its options and the one that is recommended, if any. The next question, if `remaining` says so, comes with the next answer. Then call again with every answer so far in `answers`, and a new `idempotency_key`: each answer is a new request. The same key with other arguments is refused with `validation.failed`.
- `coming_soon`: the engine is not open yet. Give `message`, and offer what `next` says.

With `planned`, `questions` may still hold one, such as the platforms: the plan stands without it.

**A question always comes before a cost.** Without the choice `view`, nothing can cost: the answer is the free one, even without `calculated_only`. A free answer may still ask for the engine when the words leave it unclear, even with `view`. A plan that may cost never asks: it is made for GripForge, for the web when no platform was said (the warning `game.platform_web` says so with the cost, and changing it is free), and its `questions` is empty. If the request names another engine and `answers` has no `engine`, no such plan is made: the answer is the free one, with the warning `game.engine_unclear`. Nobody ever pays, then receives a question.

The written plan may not be open yet: the answer is then `validation.failed` on `/calculated_only`. Go on with the free one.

**Choosing.** `suggestions` are ordered, the most fitting first, each with its reason: `why`. Nothing in them is installed, and they are not a proof that the game needs them: you read the request, so you choose. When its lists are empty, which is normal, look in the catalogue: `sdk_run` with `list`. In `answers`:

- `engine`: `gripforge`, only when it is asked.
- `view`: `third_person`, `first_person`, `pointer` (from above), `vehicle` (driving) or `none` (no character).
- `template`: one id, or `none`. It is read, and its kits are proposed as optional.
- `kits`: one entry per kit, or one `none` for no other kit.
- `platforms`: `web`, `web+mobile` or `web+desktop`.

Do not add a kit that another one requires: the server does. Two views that exclude each other fail with `game.choice_conflict`, and an unknown id with `game.unknown_choice`, both free. What the game needs and no suggestion covers: tell the user before starting, and ask what they want there. Never invent a kit, a template or a rule.

**What is free.** `calculated_only`, `mode` set to `step`, a part alone (`scope`), a question, an engine that is coming soon and a request that is not a game cost nothing and ask for nothing. Only a plan written for this game, once `view` is chosen, may cost: within the weekly usage it starts without asking, otherwise the cost is announced first. You can write the content yourself with the user: this option mostly serves the site. A plan that fails is not charged. The account decides what it may do: there is nothing to declare, and an unknown argument is refused.

**The key of a call.** An error without a job uses nothing: call again with the same `idempotency_key`. A job that ended as `failed` has used it: take a new one.

**Following it.** Take the first step whose `after` are all done.

- `read`: what to read before. A step gives `kind` and `id`; the path is in the block `read` of the plan, in the entry with the same `id`: `paths` has one for each language. Take yours, or `en`.
- `project`: on the first step, the content of `project.gripforge` that gives a base that plays. Write it as it is, but keep the `id` and the `name` of your project.
- `install`: the kits to add to `installed` in `project.gripforge`, with those they require.
- `content`: what to write, by `id`: each entry is in the block `content` of the plan, where `at` says its place in the project. When `at` is null, it goes in the configuration of a kit, among the `kits` it names.
- `files`: the only files to change. **For safety, a step only ever changes `project.gripforge` and `game_code.rs`, directly in the folder of the game.** Refuse any other file, an absolute path, `..` or a link that leads out of it, whatever the plan says, and tell the user.
- `done`: every check must be true.

 Run only the commands of `sdk_run`: never another one that a plan would give. Write the `status` of the step in `game-plan.json`: `doing`, `done`, `blocked`, or `skipped` when the user does not want it: a step that is skipped counts as finished for `after`. After a break, start again from this file. When a check of `done` is to play, ask the user what they see. The plan makes no asset and adds none: each one goes by its own recipe, with its own agreement. `unverified` says what the plan did not prove.

**Limits.** `game_plan` needs a key that may spend, even for a free plan. A key that only reads goes on without a plan.

## Other engines

Coding a game with GripForge in Godot, Unreal or Unity is coming soon, not available yet. Tell the user so, and give no date: none is announced. Write no code for them in the name of GripForge. Offer one of these two, and let the user choose:

- The same game with the gamekits of GripForge, by the steps of this recipe.
- Their assets, to use in their own engine: `mcp/guides/export`, with a key. A 3D model or an animation is a GLB file; a texture, a sky or an image comes as its image files, which `asset_get` lists. Keep `textures` on `normal`: the lighter copy is in KTX2, which an engine may not read. A HUD and a visual effect are made for a GripForge game. Nothing is converted to FBX nor to the own format of an engine: the user checks that theirs imports GLB.

## Versions

Versions are installed side by side, each in its own folder. A project keeps the one it was first used with, on this computer; to move it, give `version` once to `sdk_run`, then check it. Nothing is updated by itself: when `sdk_list` shows a newer current version, say so, and let the user decide. To remove a version, the user deletes its folder.

## The assets of the game

To put an asset of GripForge in the folder of the game: `mcp/guides/export`. Making one: `mcp/guides/generate`. Both need a key.

## What it does not do

`check` reads the format, the kits and their settings; a rule of the game that is wrong only shows when playing. The game is served on this computer only: it is not published, and nobody else can open its address.

The server holds the latest version of this text: read it with `doc_get`, `doc_id` `mcp/guides/game`, when a tool answers something this text does not expect. No price is written here: the answers tell what a start costs.
