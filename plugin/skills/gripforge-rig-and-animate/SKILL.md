---
name: gripforge-rig-and-animate
description: "Add a skeleton to a GripForge 3D model, then animate it. Use when the user asks to rig a character, add bones, give a model its real height, or make a model walk, run or attack."
---

# Add a skeleton to a model, then animate it

Check the kind of the model, start the skeleton process, accept the version, then make an animation.

> Not available yet, and only named on this page: `clip_add`. No step calls them.

A skeleton is made by the process `model3d.autorig`, not by hand in a studio. The kind of the asset decides whether it can start: it takes the kinds `humanoid`, `mob` and `creature`. An animation is made by `animation.generate`, as a new asset.

## Steps

1. Find the model and read its `kind`.

   ```json
   {
     "tool": "asset_get",
     "arguments": {
       "asset_id": "$fixture.asset"
     }
   }
   ```

2. If the kind is not one that the process takes, ask the user what the model is, then set it. Never choose it for them.

   ```json
   {
     "tool": "asset_update",
     "arguments": {
       "asset_id": "$fixture.asset",
       "kind": "humanoid"
     }
   }
   ```

3. Read the exact parameters of the process.

   ```json
   {
     "tool": "generator_get",
     "arguments": {
       "generator": "model3d.autorig"
     }
   }
   ```

4. Start it. With a `job` in the answer, it started. With `confirmation`, nothing started: tell that cost to the user and wait for a clear yes.

   ```json
   {
     "tool": "generation_start",
     "arguments": {
       "generator": "model3d.autorig",
       "params": "$fixture.params",
       "idempotency_key": "knight-rig-1"
     }
   }
   ```

5. **Only after a clear yes from the user, for this exact action.** Only in that second case: the same call with the `confirm` of the answer.

   ```json
   {
     "tool": "generation_start",
     "arguments": {
       "generator": "model3d.autorig",
       "params": "$fixture.params",
       "confirm": "$fixture.confirm",
       "idempotency_key": "knight-rig-1"
     }
   }
   ```

6. Read the job. The rigged model is a new version, which is not the current one: read it by its number.

   ```json
   {
     "tool": "job_get",
     "arguments": {
       "job_id": "$fixture.job"
     }
   }
   ```

7. **Only after a clear yes from the user, for this exact action.** Show it to the user, with `studio_open` if they want to look at the bones. Make it current only if they accept it.

   ```json
   {
     "tool": "asset_update",
     "arguments": {
       "asset_id": "$fixture.asset",
       "current_version": 2
     }
   }
   ```

8. For a movement, read the parameters of `animation.generate`, then start it the same way: it is a new start, with a new yes when it has a cost to confirm. It makes a new animation asset.

   ```json
   {
     "tool": "generator_get",
     "arguments": {
       "generator": "animation.generate"
     }
   }
   ```

9. Put the animation on the model: `clip_add` when it is in your list, see `mcp/guides/elements`. Otherwise the user does it by hand: `studio_open` with the tab `animation`, which takes a rigged model and its latest version.

`$fixture.…` stands for a value read in an answer before, such as an identifier, or given by the user: never a value to guess.

## Real height and orientation

`model3d.etalon` gives a model its real height and turns it the right way up, without a studio: it is a process, not a tab. Start it with the same steps.

## Face and weapon grip

They are processes of `generator_list` too. The face tab of the studio takes a character: an asset of kind `humanoid`, or with the tag `character`.

The server holds the latest version of this text: read it with `doc_get`, `doc_id` `mcp/guides/rig`, when a tool answers something this text does not expect. No price is written here: the answers tell what a start costs.
