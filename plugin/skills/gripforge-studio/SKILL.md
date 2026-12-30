---
name: gripforge-studio
description: "Open a GripForge studio so that the user edits an asset by hand: paint a texture, move bones, shape a face, fit an animation, edit a HUD, a theme or a visual effect. Use when the user wants to retouch, paint, adjust or look at an asset themselves."
---

# Let the user edit an asset in a studio

Open the studio of an asset on the right tab, give the link, then read what the user saved.

Some changes are made by hand, by the user. `studio_open` opens the studio of an asset, on a tab, with the view and the settings already in place. It never edits anything by itself. A skeleton, a real size or LOD levels are not made by hand: they are processes, see `mcp/guides/generate`. Without a screen on the side of the user, use the processes too.

## Steps

1. Find the tabs and the settings that the studio of this asset takes: the search gives one page per studio.

   ```json
   {
     "tool": "doc_search",
     "arguments": {
       "query": "studio settings"
     }
   }
   ```

2. Read the page of that studio. A value outside its lists is refused.

   ```json
   {
     "tool": "doc_get",
     "arguments": {
       "doc_id": "$fixture.studioSettings"
     }
   }
   ```

3. Open the studio. `tab` is the tab shown first, `settings` the view and the settings in place. Nothing is saved by this call.

   ```json
   {
     "tool": "studio_open",
     "arguments": {
       "asset_id": "$fixture.asset",
       "tab": "texture",
       "settings": {
         "light": "sunset"
       }
     }
   }
   ```

4. Unless `opened` says `window`, give `url` to the user: it works until `expires_at`. Tell them what to do there, in the conversation.

5. When the answer has a job, read it after `poll_after_s` seconds or as soon as the user speaks again. `waiting_user`: the user is still in the studio, wait. `succeeded`: it says what was saved. `cancelled`: nothing was saved.

   ```json
   {
     "tool": "job_get",
     "arguments": {
       "job_id": "$fixture.job"
     }
   }
   ```

6. Some tabs open without signing in, with a job. Without a job, the studio opened in the normal page of the site, as for a HUD when no `tab` is given: look at the asset afterwards, with `asset_get`. What the user saved is a new version, which is not the current one: see `mcp/guides/versions`.

   ```json
   {
     "tool": "asset_get",
     "arguments": {
       "asset_id": "$fixture.asset"
     }
   }
   ```

`$fixture.…` stands for a value read in an answer before, such as an identifier, or given by the user: never a value to guess.

## Tabs that ask for something

- `face`: a character, an asset of kind `humanoid` or with the tag `character`.
- `animation`: a rigged model.
- `dressing` and `edit` only open the latest version: another `version` is refused.
- `place` edits nothing: the user shows a spot, see `mcp/guides/place`.
- `preview` edits nothing: the user looks at a model and plays its motions.
- An asset that is an animation has its own studio, with one tab, `edit`.

## A visual effect

- Create: `generation_start` with `vfx.generate` makes a new asset from a sentence, as in `mcp/guides/generate`. `generation_open` only opens its page: give the user the sentence to write there.
- Edit by hand: `studio_open` on the tab `editor`, the effect and its settings, or `source`, its files. Both open alone, with a job.
- Edit by a sentence: `generation_start` with `vfx.edit`. It adds a version. The setting `request` of the studio only opens the normal page, and the user writes the sentence there.
- Save: the user saves in the studio, which adds a version. The job then reads `succeeded`: the new version exists, its settings included. A save that is refused makes nothing, and the studio stays open. The file of the version is prepared afterwards, which may still fail: `asset_get` gives its `status`. Wait for `ready` before you export it or make it the current one; `failed` comes with its `error`.

The server holds the latest version of this text: read it with `doc_get`, `doc_id` `mcp/guides/studio`, when a tool answers something this text does not expect. No price is written here: the answers tell what a start costs.
