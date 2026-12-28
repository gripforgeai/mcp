---
name: gripforge-generate
description: "Generate a GripForge asset from a text or an image, or process an existing asset: 3D model, texture, sky, animation, image, HUD, visual effect, LOD, finish, weapon grip, face. Use when the user asks to create, generate or make an asset, or a 3D model from a description."
---

# Generate an asset

Choose a generator, read its parameters, start it; confirm a cost only when the weekly usage does not pay.

A generator makes a new asset, a process makes a new version of an asset: both are started by `generation_start`. There is no quote to ask for. While the weekly usage of the subscription pays, it starts at once. When credits or an included creation would pay, nothing starts: the answer announces the cost, and the same call with `confirm` starts it after a clear yes of the user.

## Steps

1. Find the generator: read every page. With `asset_id`, only what applies to that asset and its kind. Before saying that something cannot be made, read this list.

   ```json
   {
     "tool": "generator_list",
     "arguments": {}
   }
   ```

2. Read its exact parameters. Never guess one: names, values and the rules between them are in this answer.

   ```json
   {
     "tool": "generator_get",
     "arguments": {
       "generator": "image.generate"
     }
   }
   ```

3. Start it. `idempotency_key` is any unique string: the same key gives the same job, never charged twice. If the answer has a `job`, it started: ask nothing, go to the job.

   ```json
   {
     "tool": "generation_start",
     "arguments": {
       "generator": "image.generate",
       "params": "$fixture.params",
       "idempotency_key": "well-concept-1"
     }
   }
   ```

4. If the answer has `confirmation` instead, nothing started. Tell the user that cost in its own words: "N credits" when credits pay, or "1 model, 4 of 5 left" when an included creation pays. Wait for a clear yes to that cost.

5. **Only after a clear yes from the user, for this exact action.** Call again with the same arguments, the same `idempotency_key`, and the `confirm` of that answer. One yes covers one start, within one hour: later, the cost is announced again.

   ```json
   {
     "tool": "generation_start",
     "arguments": {
       "generator": "image.generate",
       "params": "$fixture.params",
       "confirm": "$fixture.confirm",
       "idempotency_key": "well-concept-1"
     }
   }
   ```

6. Read the job after `poll_after_s` seconds, not sooner. `succeeded`: `result.assets` names what was made. `failed`: read `error`; never start again by yourself what may have been charged or made.

   ```json
   {
     "tool": "job_get",
     "arguments": {
       "job_id": "$fixture.job"
     }
   }
   ```

`$fixture.…` stands for a value read in an answer before, such as an identifier, or given by the user: never a value to guess.

## A 3D model from a text

1. `image.generate` draws images from the text. Read them in `result.assets` of its job: they are saved among the assets of the user, as concepts of a 3D model.
2. The user picks one.
3. `model3d.generate` makes the model from that image.

Each start follows the steps above: a new start, and a new yes when it has a cost to confirm.

An image of `result.assets` with `proposal: true`, such as those of `hud.concept`, is not saved yet: once the user picks it, `asset_update` with `keep` and `tags`, at least one that says its use, saves it. `asset_search` with `proposals: true` finds those images again, and only those.

## Processes on an asset

Skeleton, real size and orientation, LOD, finish, weapon grip, face, edit by a sentence, maps of a texture: each is a generator of `generator_list` that takes an asset. It adds a version, which does not become the current one: see `mcp/guides/versions`. The next process starts from the latest ready version unless `params` holds a `versionId`. A skeleton then an animation: `mcp/guides/rig`. A visual effect: `mcp/guides/studio`.

## Warnings and refusals

- `credits.quota_near`: nothing is blocked. Tell the user the part of the weekly usage that is used, in percent, never as a number of credits.
- `credits.cannot_pay`: nothing was started. Give the user the message and its link; an agent never buys.
- What pays, and in which order: `mcp/guides/credits`.

## Let the user start it

`generation_open` opens the page of the site that creates, with its settings already chosen. Nothing starts and nothing is charged: the user checks, then starts it there. GripForge generates no sound, and does not build or publish a game: say so, and offer the assets.

The server holds the latest version of this text: read it with `doc_get`, `doc_id` `mcp/guides/generate`, when a tool answers something this text does not expect. No price is written here: the answers tell what a start costs.
