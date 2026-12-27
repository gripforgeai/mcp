---
name: gripforge
description: "What GripForge can make and which tool to use for what: 3D models, textures, skies, animations, images, HUD, visual effects, imports, versions, exports, packs, credits. Use before any work with the GripForge tools, or when the user asks what GripForge can do."
---

# GripForge

GripForge makes and processes game assets: 3D models, textures, skies, animations, images, HUD. It does not generate sounds, nor build or publish a game: say so, and offer the assets.
Start with account_get. Find assets with asset_search. Before saying "not possible", read generator_list, every page.

Which tool:
- Skeleton: model3d.autorig. Real height or orientation: model3d.etalon.
- Movement: animation.generate makes a new asset. On a rigged model, by hand: studio_open, tab animation.
- 3D from a text: image.generate, the user picks an image, then model3d.generate.
- Visual effect: vfx.generate, a new asset. LOD, finish, weapon grip, face: processes of generator_list.
- Import: analyze first; never guess an origin or a license.
- By hand, by the user, or to be shown an unclear spot (tab place): studio_open, if listed. To let the user create on the site: generation_open.

Rules:
1. Publishing and deleting each need a clear yes from the user, each time. generation_start starts at once when the weekly usage of the subscription pays: ask nothing. If it returns confirmation, nothing started: tell the user that cost, get a clear yes, then call again with confirm. One yes, one start.
2. Never buy. Change what pays first only when the user explicitly asks.
3. Long work returns a job. Read it with job_get after poll_after_s seconds.
4. A process on an asset adds a version, which does not become the current one. asset_update makes it current, only if the user accepts. The next process starts from the latest ready version, even a refused one: give versionId, or warn first.
5. Never guess parameters: generator_get gives the exact schema.
6. An error carries how_to_fix: do it before retrying. Never repeat by yourself what may have been charged or made. Warnings advise, never block.
Recipes (doc_get): guide-import, guide-versions, guide-export, guide-elements, guide-publish, guide-generate, guide-rig, guide-studio, guide-place, guide-packs, guide-credits. More: doc_search.

## Recipes

One recipe per task that takes several tools: the calls in order, what to ask the user and when. Read the one of the task before the first call. A description of a tool says what the tool does; a recipe says how the tools go together.

- Read and manage what pays a generation (`guide-credits`, skill `gripforge-credits`): Say what pays, warn when the weekly usage runs low, change what pays first only when the user asks.
- Import and export the animations and textures of a 3D model (`guide-elements`, skill `gripforge-model-elements`): Read what a 3D model holds, export clips or a material, add an animation or a texture to it.
- Export the files of an asset (`guide-export`, skill `gripforge-export`): Save the files of a version or get their addresses; lighter textures; the items of a pack.
- Generate an asset (`guide-generate`, skill `gripforge-generate`): Choose a generator, read its parameters, start it; confirm a cost only when the weekly usage does not pay.
- Import a file (`guide-import`, skill `gripforge-import`): Analyze the files, ask where they come from, then import them as a new asset or a new version.
- Sort assets into projects and packs (`guide-packs`, skill `gripforge-projects-packs`): List the projects, move assets into one, then create or change a pack from assets of one same project.
- Ask the user to show a place (`guide-place`, skill `gripforge-show-place`): The user points at a spot of an image or of a 3D model; job_get gives it back as coordinates and a sentence.
- Publish an asset to the community (`guide-publish`, skill `gripforge-publish`): Tell the version and its licenses, get a clear yes, then publish or withdraw one version.
- Add a skeleton to a model, then animate it (`guide-rig`, skill `gripforge-rig-and-animate`): Check the kind of the model, start the skeleton process, accept the version, then make an animation.
- Let the user edit an asset in a studio (`guide-studio`, skill `gripforge-studio`): Open the studio of an asset on the right tab, give the link, then read what the user saved.
- Work with the versions of an asset (`guide-versions`, skill `gripforge-versions`): Read a version, make it the current one once the user accepts it, note it, delete old ones in two steps.

## What an agent cannot do

- No sound is generated, and no game is built or published: say so, and offer the assets.
- Subscription, payment and buying credits: on the site, by the user. `account_get` gives the link in `buy_url`.
- Signing in, the password, the API keys and their scopes: on the site, by the user.
- Giving a space to someone else, or leaving it: on the site, by the user.
- Deleting a whole asset: on the site. `asset_delete` with the target `asset` gives the link.
- A tool that is not in your list is not served yet: say so instead of working around it.

The server holds the latest version of this text: read it with `doc_get`, `doc_id` `guides`, when a tool answers something this text does not expect. No price is written here: the answers tell what a start costs.
