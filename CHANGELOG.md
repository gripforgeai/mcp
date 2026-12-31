# Changelog

Versions follow semantic versioning. Dates are written year-month-day.

## Unreleased

The client is being rebuilt from an empty repository. Nothing is usable yet.

- Removed: the code of the 0.1.x versions. It stays in the Git history and on npm.
- Added: empty packages, checks of the public repository, tests, continuous integration.
- Added: the format of the contract of the tools, its checks, and the declaration of a first planned tool.
- Added: files generated from the contract: manifest, types, reference in English and in French, `server.json`.
- Added: tests with a real MCP client, and a note on publishing received tools again.
- Added: the declaration of the 16 other hosted tools, planned: assets, uploads, generations, studios, jobs,
  documentation. None can be called yet. A finished job can carry values as well as assets.
- Added: the local program, which lists the tools of the hosted server and passes the calls on. Without a key it
  still lists the tools, and says how to get one. The tools themselves are not served yet.
- Added: the key goes to the configured server only, never over plain `http://` nor after a redirect to another one.
- Added: two planned tools of the local program. `asset_upload` sends a file of the computer, by parts, and goes on after a
  failure. `asset_download` saves the files of an asset in a folder, checked, without replacing anything unless asked.
- Added: the program that opens a studio page in its own window, on a graphical session, with Chrome or Chromium. It
  is not distributed yet.
- Added: the local program opens the page of `studio_open` in that window when it is on the computer. Otherwise the agent
  gets the link and the reason. `GRIPFORGE_STUDIO_WINDOW` gives its place, or turns it off. `GRIPFORGE_STUDIO_GPU` asks for
  a graphics card, such as `nvidia`. Without a graphical session, the studio tools are not listed.
- Added: `npm run zip` builds an archive of the local program that only needs Node.js: nothing to install.
- Added: `npm run zip -- --studio-window <program>` also builds an archive of the studio window for Linux x64, to unzip next to
  the client, and the client's archive carries its SHA-256: the client starts no other file from there.
- Added: a planned tool, `generation_open`: opens a creation page of the site with its settings already chosen.
- Changed: `studio_open` reaches every studio, with closed lists of tabs and settings; `settings` replaces `state`. It says
  when no job can follow the page. The documentation lists what each page accepts.
- Changed: `generation_open` also shows again the generation of a 3D model, and the documentation lists what the page of
  `image.generate` accepts.
- Changed: `asset_update` also changes the category and the main type of an asset.
- Changed: the errors never tell an agent to repeat what may have been charged or made. Failed jobs, a missing right and an
  unknown outcome have their codes. `sdk.missing` and `client.outdated`, which nothing could give, are gone.
- Changed: the 20 tools are declared available, from version 1.0.0. The server that answers them comes with that version.
- Changed: a lost job tells the agent to read it again, since it may still finish and be charged, and an unknown upload tells
  it to look for the asset first. `max_cost` also limits the charge made at the end, in whole credits.
- Added: `asset.hud_image` and `asset.vfx_invalid`, when a file sent cannot become a HUD or a visual effect.
- Fixed: `job_list` gives the jobs of the account of the key, not those of the whole space. Titles are in the language of the
  request. The examples of `generation_start`, `upload_finish` and `asset_upload` show the whole job.
- Changed: the instructions say which generator does what, what GripForge does not do (sounds, games), and that spending and
  publishing each need a clear yes from the user. They no longer send a skeleton or a real size to a studio.
- Changed: `generator_list` names every family of generators, and those still being completed. `generation_start` and
  `asset_get` say that a process adds a version which does not become the current one, and `asset_update` what the main
  type decides. `asset_publish` asks for the right to share an imported file.
- Changed: `generator_list` tells what makes a new asset from what processes one that exists. `studio_open` says again that
  some links open without signing in, and that the animation tab adds an animation to a rigged model. `asset_publish` gives
  the license of an uploaded asset. The instructions ask to warn the user before a process that starts from a refused version.
- Added: `studio_open` takes the setting `source` on the texture studio: `community` shows the texture on a published model of
  the community, without a copy.
- Changed: the lists of tabs, settings and generators come from the file of the site, copied by `npm run copy:urls`. The manifest
  tells, page by page, the parameters that the server fills (`ownParams`).
- Changed: a maintainer publishes to npm by hand, from a `v*` tag. Neither a push nor a tag publishes any more.
- Changed: Node.js 22.13 or later will be required.
- Changed: the list of the tools is about 8 KB shorter. Only `job_get` describes a job and the warnings in full; the other tools
  refer to it. The answers do not change.
- Added: `asset_get` gives the last 50 versions with their `version_id`, size, uses and error, the licenses of an asset of the user,
  the map that each file holds, and the content of a pack. `roles` limits the files, and the addresses made. A process can start
  from a chosen version, with its `version_id`.
- Added: `textures: compressed` on `asset_get` and `asset_download`, for the main GLB of a model.
- Added: `asset_update` changes the note of a version.
- Changed: `asset_download` only asks for the addresses of the files it saves, and asks again for one that has expired.
- Changed: `account_get` accepts a scope of the key that this version does not know.
- Fixed: the studio page no longer freezes, at times, after the window has refused to open another one.
- Added: the explorer, a static page that shows the tools of the server to a person, with their forms and examples, links
  each one to its documentation page, and opens a studio by the address the server gives. It reads and opens; it does not
  spend, publish or write. Nothing deploys it yet. Its third-party tool runs in a frame without network and never sees
  the key; it reads a handle in place of each address of an answer, and the page keeps the address.
- Removed: `generation_quote`, and `max_cost` in `generation_start`: there is no quote any more. `generation_start` starts at
  once while the weekly usage of the subscription pays. When credits or an included creation would pay, it starts nothing and
  announces the cost in `confirmation`; a second call with `confirm`, after the yes of the user, starts it.
- Added: `account_get` says what pays (`pays`, `spend_first`), the included creations left out of how many (`units`) and the
  threshold `alert_percent`. From 80 % of the weekly usage by default, the answers carry the warning `credits.quota_near`.
- Added: `account_update` chooses what pays first and sets that threshold. Only when the user asks.
- Added: an import takes several files at once: the separate maps of a texture, a ZIP of maps, the six faces of a sky, a model
  with its `.blend`, the HUDs that a HUD uses. `files` says what each one is, in `upload_finish` and in `asset_upload`, which
  no longer send the user to the Import page.
- Added: `analyze` looks at the files before an import and advises, without making an asset; `origin` says where a file comes
  from, as the user states it. In `asset_upload`, the import that follows an analysis sends nothing again.
- Added: `upload_start` goes on with an upload from its `upload_id`: the parts still missing, with new addresses. `asset_upload`
  uses it when addresses have expired, instead of sending the file again.
- Added: an agent sets the licenses that the user chose, at the import of a new asset and with `asset_update`. Once a version is
  published, the key also needs the scope `publish`.
- Added: the code `asset.license_source`: a publication is refused while the asset lacks a license of the content it holds, and
  a license that a published version needs is not taken off.
- Added: `asset_delete` deletes a version, the old versions or the original file of a version, in two steps: a
  preview, then `confirm`. It needs a key with the new scope `delete`. A whole asset is still deleted on the site: the tool
  gives the link.
- Added: five tools reach the elements inside a 3D model, one gesture each. `element_list` reads its clips, its
  skeleton, its materials and their maps, its levels of detail, its grip and its face. `clip_extract` and `material_extract`
  export clips or a material as a new asset. `clip_add` and `material_update` import an animation or a texture of the user into
  a model, as a new version; `material_update` may replace one map alone, or the whole material.
- Changed: the ceiling of `tools/list` bears on the longest list that one client receives, hosted or local, not on every tool
  together. The ceiling goes from 60 to 76 KiB, and that of the descriptions from 8 to 9 KiB: the elements of a 3D model have
  one tool per gesture, five in all, instead of three tools with arguments that only go with some cases.
- Added: the projects of "My assets" and the packs. `project_list`, `project_save` and `project_delete` read, create,
  rename and delete the folders that sort assets, and move assets between them; `pack_save` creates a pack or replaces its
  content, from the version that was read (`base_version_id`), so that no change overwrites another. `asset_search` filters by
  project and has the seven orders of the site; `asset_get` gives the project of an asset and, for a pack, the id of the version
  read, the latest version of each item and whether it is published; `asset_add` copies into a project, and copies an asset of
  the user.
- Changed: the ceilings go up again for the projects and the packs, which have one tool per gesture too: 28 hosted tools
  instead of 24, 88 KiB for `tools/list` instead of 76, 11 KiB of descriptions instead of 9.
- Added: the team of a space, with a key that has the new scope `team`. `member_list` reads the members and the open
  invitations; `member_save` invites by e-mail, sends an invitation again or changes a role; `member_delete` removes a member
  or cancels an invitation. Both act in two steps, a preview then `confirm`, each time, and take one gesture per call: any
  other set of arguments is refused. The preview of a new invitation has no identifier. Giving a space to someone, and
  leaving it, stay on the site.
- Added: the images and videos of an asset page. `asset_get` gives them in `media`, and `asset_update` adds, captions, orders
  and removes them with `media`, and chooses the cover; removing one needs the scope `write` only, as on the site, and
  deletes the image for good: `asset_update` is now announced as a tool that may destroy, and that is not idempotent.
  `upload_start` takes `use: "media"` for an image of a page, and the local package has `media_upload`, which sends an
  image of the computer and adds it to a page.
- Added: the pages `create-vfx` and `studio-vfx` of the site are known, and `studio_open` opens the studio of a visual effect.
- Added: `doc_search` with "asset labels" finds the categories, main types, tags and license codes that exist; `asset_update`
  and the refusals of an unknown code send an agent there instead of letting it guess.
- Changed: the ceilings go up for the team of a space and the images of an asset page: 34 tools instead of 30, 31 hosted
  tools instead of 28, 100 KiB for `tools/list` instead of 88, 12 KiB of descriptions instead of 11.
- Added: `studio_open` takes the tab `place`: the user shows a spot of an image, a flat texture or a 3D model, a point or a
  zone, and changes nothing. `job_get` gives it in `result.values`, in the closed form `gripforge.place/1`, with the view the
  user saw when it could be made; the session ends `cancelled`, with the reason, when nothing was shown. A guide describes it
  in `docs/guides`.
- Added: `contract/studio-urls-awaited.json` holds a page that the site does not write yet, in the form the site will give it.
  Its tabs join the lists, the reference marks it as coming, the manifest names it in `awaitedPages`, and no version is
  published while one remains. Several pages may be shown alone: each one is a page of `studios.json` that its tool reflects.
- Added: recipes, one per task that takes several tools: import, versions, export, elements of a 3D model, publication,
  generation, skeleton and animation, studio, place shown, projects and packs, credits, team of a space. `doc_get` reads one by
  its id (`mcp/guides/import`…) and `mcp/guides` lists them: the ids that the server gives to the pages of `docs/guides`, so a
  server that holds those pages serves them. The instructions list the recipes whose tools are served, and 23 descriptions end
  with the recipe of their task. Each call of a recipe is checked against the schema of its tool, and a recipe is refused when
  it publishes, deletes, changes a team, changes what pays, makes a version current, replaces a file or confirms a cost in a
  step that does not wait for the user. The guide of a place shown is now the recipe `mcp/guides/place`.
- Changed: the descriptions that send to a recipe are shorter: the detail of the task is in the recipe.
- Added: a job tells when it was asked for (`created_at`), and a generator what it is for in one sentence (`use`). No server
  gives them yet: the two fields may be absent.
- Added: `plugin/`, a plugin with one skill per recipe and a skill of entry, written from the contract. Not published.
- Changed: LOD, finish, weapon grip, face and visual effects are no longer announced as unfinished.
- Changed: the settings of the studios follow the site again: a tab `preview`; `clip` takes any clip of the file by its
  name; the face has its animations (`sub: animations`); `extract` is gone. `face` and `animation` open the version asked
  for: only `dressing` and `edit` still open the latest one alone.
- Changed: a material of a model is also given by its rank, `material_index`, the `index` that `element_list` returns: it
  reaches a material without a name, or one that has the name of another.
- Changed: the file of the addresses may declare a setting of type `text`, a free text with its longest length.
- Changed: the addresses follow the site again. The tabs `rig` and `animation` of a 3D model, and the studios of a texture, a
  sky, a HUD and a theme, open alone, without signing in and with a job. The site writes the page that shows a place:
  nothing is awaited from it any more. `generation_open` takes `kind: face` for an animation of the face, which costs nothing.
- Added: `studio_open` takes the setting `request`, a request in words. No page carries it yet: the warning `page.not_filled`
  names it, and the reference says so.
- Changed: the schema of a start refuses a job and a cost to confirm together, and neither of them. The answers do not change.
- Added: in the explorer, a button reads the asset of an opened studio again, once per click, with a tool that only reads. A page
  that shows the studio itself may ask the same of the closed frame when the studio says it saved. The frame leaves two seconds
  at least between two readings. The tab of a studio still cannot reach the explorer.
- Changed: no version is published while a served tool sends to a page that no server opens yet.
- Changed: the fifteen tools that were planned are served and declared `stable`: the images of a page, the elements of a 3D
  model, the projects, the packs, the deletion of versions, the team, and what pays first. The page that shows a place is
  served too. The instructions list the recipes `elements`, `packs` and `team`.
- Added: the warning `asset.clips_bones_missing`: `clip_add` names the bones that the model does not have, whose movement is
  left out.
- Fixed: examples follow the server: a job that the subscription pays has neither `cost` nor `charged`; a HUD opened without a
  tab gives the normal page, without a job; a rigged model lists its two clips, a pack its two items, a published texture the
  images of its page.
- Changed: the texts say that the yes to a cost is worth one hour, and that `project_delete` refuses a project that changed
  since its preview (`asset.delete_changed`).
- Changed: the addresses follow the site again: a visual effect has its own. `studio_open` opens its studio alone, with a job, on
  the tab `editor` or `source`; `generation_open` opens the page of `vfx.generate`, which takes no setting. The recipe
  `mcp/guides/studio` says how to create, edit and save an effect, and `mcp/guides/import` which files make one.
  A server opens these pages once it has this copy of the addresses.
- Fixed: in the explorer, the answer to a call of a key that was replaced or forgotten no longer shows; the page says whether a
  reading started, waits or was not done; a server that does not answer is given up after 45 seconds; "Cancel"
  gives the request up, and its late answer does not show.
- Fixed: in the explorer, the message about a server that does not answer is the one shown: the page gives up at 45 seconds, before
  the third-party tool does at 60. A test reads the time of the tool, and asks for 10 seconds between the two.
- Fixed: `gripforge-only`, the license an asset gets by default, does not keep it private: it can be published. `private-only`
  forbids it. The texts said the contrary. The recipe `publish` has the user choose the licenses before the yes.
- Fixed: the recipe `generate` reads the images in the result of the job: those of `image.generate` are saved at once, and
  `proposals` does not list them. `keep` is told with the `tags` it needs.
- Changed: the job of `studio_open` says when to read it (`poll_after_s`), as the other jobs do.
- Fixed: the explorer speaks the current protocol: the page passes `mcp-method` and `mcp-name`, written from the message it judged.
- Fixed: `clip_extract` and `material_extract` declare the licenses that do not go together (`asset.license_conflict`,
  `asset.license_invalid`), and `asset.element_source` also covers files of more than 256 MiB.
- Changed: the texts say that the yes to a change of the team works 10 minutes, and that `workspace.team_changed` may mean that it
  is too old or was already used.
- Fixed: the recipe `studio` says what `succeeded` means when a visual effect is saved: the new version exists, its settings
  included. Its file is prepared afterwards, and `asset_get` says whether that failed.
- Fixed: the recipe `export` says that an item of a pack from another space is given with `community_id` alone, without `version`.
- Fixed: an image refused by `media_upload` (type, size, content, unknown upload) is sent again as an image of the page: the texts
  only sent to the tools that import an asset.
- Fixed: in the explorer, the help of a field always shows. It went when the field lost the focus, the button moved, and the first
  press was lost.
- Fixed: the tools declare refusals the server could already give. `asset_update`: `upload.content_refused` and
  `disk_usage.quota_exceeded`. `asset_add`: a category, a main type or a license the site has closed. `clip_add`, `clip_extract`,
  `material_extract` and `material_update`: a conversion that cannot start. `pack_save`, `clip_extract` and `material_extract`: a
  closed category. The texts of these errors say what to do in each case.
- Fixed: `upload.not_pending` also says what to do for an image of an asset page, not only for an import.
- Added: `asset.sky_shape`, when a file sent as a sky is neither a sphere nor a cube, and `credits.payment_changed`, when what pays
  for a generation changes while it starts. The agent only read that the service was not available.
- Added: three local tools to make games on this computer with the GripForge SDK, without a key. `sdk_list` reads the versions,
  `sdk_download` installs one when the user asks, checked before it is opened, `sdk_run` runs its commands: `list`, `new`, `check`,
  `demo`, and stops a demo. Linux x64 only today. `GRIPFORGE_SDK_DIR` and `GRIPFORGE_SDK_URL` change the folder and the channel.
- Added: the recipe `game` and its skill. The local program gives it without a key.
- Added: the recipe `game`, its skill and the documentation say that coding a game in Godot, Unreal or Unity is coming soon, and what
  to offer today. The instructions no longer say that a game cannot be built.
- Changed: the media, members, invitations, projects and generators that several tools return are described in short in
  `tools/list`, and whole in one of them. The answers are the same.
- Fixed: in the studio window, the workers of a page start. The painting of a texture, the skies and the faces stayed on their
  loading message.
- Fixed: `studio_open` without a tab opens the HUD studio in the window, on its first tab that needs no signing in.
- Fixed: closing the studio window by the button of the system ends its job, `cancelled` unless something was saved. It stayed
  `waiting_user`.
- Fixed: in the studio window, a click on a `mailto:` link for a new tab no longer opens the mail program.
- Fixed: a studio window that is not allowed to run says so, with the command that allows it.
- Added: the studio window saves the files you ask for in `GripForge`, in your downloads, and says where. It refused them without
  a word. `GRIPFORGE_STUDIO_DOWNLOADS` gives another folder, or turns this off.
- Added: `GRIPFORGE_STUDIO_ORIGIN` lets the studio window show the embedded pages of another server, over HTTPS, and
  `GRIPFORGE_STUDIO_HEADERS` holds the headers it asks for. A page of this computer may have a name that ends with `.localhost`.
- Changed: the addresses follow the site again. The tab `preview` of a 3D model and the studio of an animation open alone, without
  signing in and with a job.
- Added: a planned tool, `game_plan`. A first call, free, suggests templates and kits and says what to ask the user; a second
  one, free too, composes the plan and its steps from the choices. A plan written by a model is an option, with the same rules as
  `generation_start` when it costs. That plan never comes with a question: without a platform it is for the web, and the warning
  `game.platform_web` says so before the user agrees. No server gives it yet. The recipe `game` starts with these two calls, then
  follows the steps; the local program still gives the recipe without a key. The form of the plan is closed: a field that the contract
  does not name is never given. A request that names another engine is never charged: `game.engine_unclear` asks which one.
- Changed: a job and a cost to confirm are described in short in `tools/list`, whole in `job_get` and `generation_start`, and 20
  descriptions are shorter. A tool that may spend still says that costs are in credits and that a failure is not charged. The
  answers are the same.
- Added: four planned tools for a game kept on GripForge. `game_list` reads the games, their branches, versions and publications.
  `game_save` creates, renames, puts in the trash or takes out, accepts a branch, goes back to a version, and writes the page of a game: its texts, images and videos, their order and the cover. `game_publish` publishes the
  game as it is, as one archive with several targets, and gives the price of each before anything starts. `game_sync` takes a game on the
  computer with Git and sends the changes back: the right it uses is short, for that game alone, and written nowhere. No server
  gives them yet.
- Added: `sources`, in `game_plan`: the other games and the assets of the user to draw from. `parts`, in a cost to confirm: the price of each
  thing when several are paid at once. `notes`, there too: what a game will have simplified, postponed or assumed. The
  free plan says it first, in `assumptions` and `later`.
- Changed: `game.behind` and the recipe of a game say each step when both sides changed: merge in the folder without network, or a
  branch of its own.
- Added: `game.conflict_marks`. `push` of `game_sync` refuses a file that still holds a conflict of Git, by its name, before any commit.
- Added: when both sides changed, `game_sync` also keeps the commits of the folder in a branch `work/…`, which the refusal names.
- Added: `pieces`, `pieces_total` and `problems` in an error, and `game_project.broken`: why `game_save` `accept` merged nothing.
- Added: `share` and `unshare` in `game_save` put the web version of a game online and take it off. `game_publish` never does it. As
  it makes the game public, `share` also needs the scope `publish`, and so does `present` while the game is online; `unshare` stays in
  `write`.
- Changed: the name of a game has 80 characters at most, as on the site. `game_list`, `game_save` and `game_publish` name three more
  refusals: `game_project.git_unavailable`, `game_project.push_refused` and `disk_usage.over`.
- Added: `export` in `sdk_run`, the web archive of a project on this computer, with a version of the SDK that has it.
- Added: `details.clone` in `game_list`, whether `game_sync` may take the game, and why not. Warning `game.simpler`.
- Changed: without `assets`, `game_plan` uses the assets of the user and the free ones of the community. Never a purchase, nor a
  generation that was not asked for.
- Changed: `game_sync` takes the subscription, or the game unlocked with credits on the site; a game made for free is not cloned
  (`game.free_not_cloned`). An agent never pays for the unlocking.
- Changed: with the subscription, planning, making and changing a game say no price and ask for no agreement, at any step; an agent never
  starts a 3D generation by itself for a game. Publishing keeps its price.
- Changed: the recipe of a game says how to go on with a change that stopped at `limit` or `blocked`: the same `change` and the same
  `agreed`, word for word. Other words start another change, paid from its start.
- Changed: in that recipe, the section "On GripForge" is now two, to read one at a time: make and change a game, then get, send and merge it.
  What the SDK does not do is now with its versions.
- Added: `commit` in `game_save`, for `accept`: the commit of the branch that the user looked at is the one that is merged.
- Changed: the recipe of a game kept on GripForge says that `push` goes to `main` as often as needed; a branch is only for work to be
  looked at first.
- Fixed: the errors about a key or the team no longer give the address of one site: they name the page, on the site of the server that
  was called.
- Changed: a job, an asset and the warnings are described in fewer words in `tools/list`, whole in `job_get`, and some descriptions are
  shorter. The answers are the same.
- Added: `stop` in `game_save`: ends the build under way of a game, started here or on the site. `studio.nothing_to_stop` when there is none, `studio.build_starting` when it is too
  early.
- Added: `job.stopped`, in `error` of a `cancelled` job: somebody stopped it, and it is not started again before the user asks.
- Added: the warning `game_project.merged_to_try` of `game_save`: a change is merged, but both sides took the same name or the same key.
- Added: `details.playtest` in `game_list`: what the automatic try of the last work gave, on which branch and commit. It is not required.
- Fixed: `game_sync` says the scopes that its key needs: `project_read` to take a game, `project_write` too to send it. It said `write`, which
  opens no game.
- Added: the command `gripforge`, the same program as `gripforge-mcp`, for a person or a script. `connect` and `disconnect` an agent,
  start `claude` or `codex` connected, install the SDK of games and run its commands with `sdk`, list the `tools` and `call` one with the
  same confirmations as an agent, and `doctor`. Help in English and in French, `--json`, exit codes.
- Changed: `gripforge call` and the recipes ask for a clear yes before `share`, `unshare`, `trash`, `roll_back` and `accept` of `game_save`,
  before `asset_update` changes the licenses, before either takes an image off a page, and before `project_save` moves assets, which leave
  the project where they were, as their descriptions already said. `gripforge help call` lists them.
- Fixed: Ctrl+C reached twice the program started by `gripforge sdk`, `claude` or `codex` when their input was a file or a pipe.
- Changed: `gripforge-mcp` with an argument, or typed in a terminal, runs as `gripforge` instead of waiting for an agent.
- Fixed: `push` of `game_sync` gets Git LFS ready before Git reads any file. In a game that was empty when it was cloned, the first models went into
  the history itself. A commit that holds such a model is no longer sent: the error gives the command that undoes it, without
  touching a file, and keeps it in a branch `work/…`. With a `pre-push` hook of the user, which is never replaced, the big files are sent first.
- Added, planned: the hosted server of a game. `server` of `game_list` reads its state, machines, usage, logs and backups. `game_save` estimates
  its cost, sets, starts and stops it, saves its database and brings a backup back. Starting, setting and restoring wait for a clear yes; an agent never buys
  credits. The recipe of a game has a section for it.
- Changed: the texts that several tools repeat in `tools/list`, and some of `game_plan`, are shorter. The answers are the same.
- Added: `game_publish` takes the target `server`, the online server of a game. `game_save` puts a game online without its
  server and says so (`studio.server_absent`); it refuses only when players already use one.
- Changed: the five planned tools for a game, `game_list`, `game_plan`, `game_save`, `game_publish` and `game_sync`, are declared
  `preview`: they may still change, and are listed only by a server that has opened them. The local program does the same: without
  a key, or when the server does not answer, it lists none of them, `game_sync` included.
- Added: the manifest gives the ceilings of `tools/list` in `limits`, so that a server checks its own list with the same numbers.
- Fixed: the studio window is waited for 35 seconds instead of 15, when the browser starts slowly. It was closed, and the user got the link.
- Added: `game_save` with `preview` gives a free link of one hour to try a game without putting it online.
- Changed: the recipe of a game puts what the user wants first. Their own plan is kept as it is, ours is a help, and nothing
  is imposed. Suggested ideas may be taken while the game is built, and are told; who wants none writes it in the request. A
  game is no longer said to be made simpler: what cannot be made yet is said as partly made. The essential and the advised
  kits are named, and the request and the agreed plan go whole to the creation, in `prompt` and `plan` of `game_plan`.

## 0.1.168

Last version built from the previous code.
