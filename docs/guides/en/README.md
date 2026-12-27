# Recipes

[Version française](../fr/README.md)

Generated from the contract by `npm run gen`: [do not edit](../README.md).

An agent reads this page with `doc_get`: its `doc_id` is `guides`.

One recipe per task that takes several tools: the calls in order, what to ask the user and when. Read the one of the task before the first call. A description of a tool says what the tool does; a recipe says how the tools go together.

| Recipe | `doc_id` | Use |
| --- | --- | --- |
| [Read and manage what pays a generation](credits.md) | `guide-credits` | Say what pays, warn when the weekly usage runs low, change what pays first only when the user asks. |
| [Import and export the animations and textures of a 3D model](elements.md) | `guide-elements` | Read what a 3D model holds, export clips or a material, add an animation or a texture to it. |
| [Export the files of an asset](export.md) | `guide-export` | Save the files of a version or get their addresses; lighter textures; the items of a pack. |
| [Generate an asset](generate.md) | `guide-generate` | Choose a generator, read its parameters, start it; confirm a cost only when the weekly usage does not pay. |
| [Import a file](import.md) | `guide-import` | Analyze the files, ask where they come from, then import them as a new asset or a new version. |
| [Sort assets into projects and packs](packs.md) | `guide-packs` | List the projects, move assets into one, then create or change a pack from assets of one same project. |
| [Ask the user to show a place](place.md) | `guide-place` | The user points at a spot of an image or of a 3D model; job_get gives it back as coordinates and a sentence. |
| [Publish an asset to the community](publish.md) | `guide-publish` | Tell the version and its licenses, get a clear yes, then publish or withdraw one version. |
| [Add a skeleton to a model, then animate it](rig.md) | `guide-rig` | Check the kind of the model, start the skeleton process, accept the version, then make an animation. |
| [Let the user edit an asset in a studio](studio.md) | `guide-studio` | Open the studio of an asset on the right tab, give the link, then read what the user saved. |
| [Work with the versions of an asset](versions.md) | `guide-versions` | Read a version, make it the current one once the user accepts it, note it, delete old ones in two steps. |

## What an agent cannot do

- No sound is generated, and no game is built or published: say so, and offer the assets.
- Subscription, payment and buying credits: on the site, by the user. `account_get` gives the link in `buy_url`.
- Signing in, the password, the API keys and their scopes: on the site, by the user.
- Giving a space to someone else, or leaving it: on the site, by the user.
- Deleting a whole asset: on the site. `asset_delete` with the target `asset` gives the link.
- A tool that is not in your list is not served yet: say so instead of working around it.
