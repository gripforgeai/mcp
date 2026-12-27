# assets

Assets of the user and of the community. Available from version 1.0.0, which is not out yet.

- [asset_search](asset_search.tool.json): finds assets, with the filters of the site. `proposals` lists the
  images proposed by a generation and not kept yet.
- [asset_get](asset_get.tool.json): details, licenses, versions, files, content of a pack, temporary addresses on request.
- [asset_update](asset_update.tool.json): name, description, tags, category, main type, licenses, current version, note
  of a version. `keep` saves a proposed image. `media` changes the images and videos of its page: see "Images of the page"
  below. The content of a pack is changed by `pack_save`.
- [asset_publish](asset_publish.tool.json): publishes a version, or withdraws it.
- [asset_add](asset_add.tool.json): copies a community asset, or an asset of the user, into the assets of the user, and into a
  project if one is given.
- [upload_start](upload_start.tool.json), then [upload_finish](upload_finish.tool.json): sends files, which
  become a new asset or a new version. The bytes go straight to the addresses returned, never through a tool.
- [asset_delete](asset_delete.tool.json), planned: deletes a version, the old versions, or the original file of a version.
- [element_list](element_list.tool.json), planned: what a 3D model holds. Then one tool per gesture, planned too:
  [clip_extract](clip_extract.tool.json) and [material_extract](material_extract.tool.json) take clips or a material out as a
  new asset, [clip_add](clip_add.tool.json) and [material_update](material_update.tool.json) put an animation or a texture
  in. See "Elements of a model" below.
- [project_list](project_list.tool.json), [project_save](project_save.tool.json) and
  [project_delete](project_delete.tool.json), planned: the projects of "My assets", which sort assets. See "Projects" below.
- [pack_save](pack_save.tool.json), planned: creates a pack, or replaces its content. See "Packs" below.
- [media_upload](media_upload.tool.json), planned, in the local package: sends an image of the computer and adds it to the
  page of an asset. See "Images of the page" below.

**Ahead of the server.** Projects and packs also add arguments and results to tools that are declared stable. They are
planned like the four tools above, and no mark says so in the reference, which has one state per tool. Until the server
answers them, do not count on:

| Tool            | Not served yet                                                                                           |
| --------------- | -------------------------------------------------------------------------------------------------------- |
| `asset_search`  | `project_id`, the orders `oldest`, `name_desc`, `kind`, `size`, `status`, and `project_id` of each asset |
| `asset_get`     | `project_id`, `pack_version_id`, `latest_version` and `published` of each item of `pack_items`           |
| `asset_add`     | `asset_id` and `project_id`: `community_id` is still required, and the copy is in no project             |
| `asset_publish` | the warnings `asset.pack_items_unpublished` and `asset.pack_items_private`                               |
| `asset_get`     | `media`                                                                                                  |
| `asset_update`  | `media`, in the arguments and in the result                                                              |
| `upload_start`  | `use`: every upload is still taken for a file to import                                                  |

A line leaves this table in the pull request that follows the server.

**Versions.** A new version, from a process or from a file, does not become the current one: `asset_get` keeps showing the files
of the current one until `asset_update` changes it with `current_version`. A process starts from the latest version that is
ready, unless `versionId` gives it the `version_id` of another one. A number may be used again after the last version was
deleted, a `version_id` never. `used_by` names what uses a version; the name is null in another space.

**Files.** Each address given counts as a download, so `roles` is applied before any address is made. `compiled` is the HUD as
the game takes it, `main` the ZIP it was made from. `textures: compressed` only bears on the main GLB of a model of the user:

| The compressed copy | `url` of the model           | Warning                        | `asset_download`         |
| ------------------- | ---------------------------- | ------------------------------ | ------------------------ |
| is ready            | that copy, with its own size | none                           | saves it                 |
| is being made       | null                         | `asset.compressed_preparing`   | saves nothing, same code |
| cannot be made      | null                         | `asset.compressed_unavailable` | saves nothing, same code |
| would gain nothing  | the normal file              | `asset.compressed_not_needed`  | saves the normal file    |

**Images of the page.** The page of an asset shows up to 30 images and videos, in an order, each with an optional caption.
One image may be the cover: the image of the card of the asset, in "My assets" and, once published, in the community.
Without a cover, the first image is used. `asset_get` gives them in `media`, and `asset_update` changes them with `media`: a
list of changes, done in the order given. What is not named stays as it is: nothing is ever removed by being left out.

| To                         | An item of `media`                                                       |
| -------------------------- | ------------------------------------------------------------------------ |
| add an image that was sent | `upload_id`, and `caption`, `cover` or `position` if wanted              |
| add a video                | `video_url`: the address of its page on a video site that the site shows |
| change a caption           | `media_id` and `caption`; `null` removes it                              |
| choose the cover           | `media_id` and `cover: true`; the one before is no longer the cover      |
| move one                   | `media_id` and `position`, 0 being first; the others move                |
| remove one, for good       | `media_id` and `remove: true`, only when the user asks                   |

- **One of the three.** An item names one image or video, and only one: `media_id`, `upload_id` or `video_url`. `remove` goes
  with `media_id` alone. An item that names two of them, or none, or that removes and changes at once, is refused with
  `validation.failed`, and nothing is changed, for the other items either. The schema of the arguments does not say it: the
  description of each argument does, and the server checks it before anything else.
- **Sending an image** is not an import, and makes no asset: `upload_start` with `use: "media"`, every part sent with PUT, then
  the `upload_id` goes to `asset_update`, without `upload_finish`. An upload started for one use is refused by the other
  (`upload.wrong_use`). In the local package, `media_upload` does all of it from a path of the computer: `upload_start` is not
  listed there.
- **A video is never sent**: the page shows it from the site that hosts it. An address that the site cannot show gives
  `asset.media_video_url`, whose message names the sites it takes.
- **Removing** an image deletes its file for good. It needs the scope `write` and no more, as on the site, where the right to
  change an asset is enough: the scope `delete` is for versions, originals and projects. An agent removes one only when the
  user asks for it. This is why `asset_update` is announced as a tool that may destroy, and as one whose second call is not
  the same as the first: a `video_url` sent twice adds the video twice.
- **The cover is an image.** `cover: true` on a video is refused with `asset.media_cover_image`, and nothing is
  changed.
- A page that is full gives `asset.media_limit`, and changes nothing: remove some in the same call, before the ones to add.
- The images of the page are not the files of the asset: `files` of `asset_get` and `asset_download` never give them.

**Projects.** A project of "My assets" is a folder that sorts assets. It is not a game, and it holds no file. An asset is in one
project or in none: `asset_get` and `asset_search` give its `project_id`, and `asset_search` filters with `project_id`, or
`"none"` for the assets that are in no project. `project_list`, `project_save` and `project_delete` are planned.

| To                                  | Call                                                                       |
| ----------------------------------- | -------------------------------------------------------------------------- |
| see the projects                    | `project_list`                                                             |
| see the assets of a project         | `asset_search` with `project_id`                                           |
| create a project                    | `project_save` with `name`, and `asset_ids` to sort assets into it at once |
| rename it, or choose its theme      | `project_save` with `project_id` and `name` or `theme_asset_id`            |
| move assets into a project          | `project_save` with `project_id` and `asset_ids`                           |
| take assets out of their project    | `project_save` with `project_id: "none"` and `asset_ids`                   |
| copy an asset into a project        | `asset_add` with `project_id`                                              |
| delete a project, whose assets stay | `project_delete`: a preview, then `confirm`, with a key that has `delete`  |

- **Moving is undone by hand.** An asset has one place: moving it takes it out of where it was. `moved` says where each asset
  was, so the same call with these values puts everything back. Every asset is checked before anything is written: an unknown
  one leaves no empty project behind.
- **A pack follows its items.** A pack only takes assets that are all in one same project, and none that is in no project. Once
  an item has left, the pack can no longer be changed until it and all its items are in one project again: the warning
  `asset.pack_blocked` names these packs, as the example `take-out-of-pack` of `project_save` shows. This is why an agent gets
  a clear yes from the user before it takes assets out of a project.
- **The theme** is the HUD theme that previews the HUDs of the project. It is an asset of the space of the key; one of another
  space is shown as null.
- **Deleting a project** deletes no asset: they stay, in no project. It needs the scope `delete` and works in two steps, like
  `asset_delete`: without `confirm`, `released` and `blocked_packs` say what would change; with the `confirm` of that preview,
  once the user has said yes, the project is deleted. If anything changed in between: `asset.delete_changed`.

**Packs.** A pack is an asset of the category `pack` that shows other assets together. It has no file: `pack_items` is its
content, one version of each asset, in order. Each item is read by itself, with `asset_id` and `version`, or `community_id`
when it belongs to another space. The items that this key may not see are counted by the warning `asset.pack_items_hidden`.

`pack_save`, planned, creates a pack or replaces its whole content: `items` is the new list, so adding, taking off, reordering
and updating an item are the same call. Every item gives its `version`: the number read in `pack_items` leaves it as it is,
`null` takes its latest ready version (`latest_version` says when there is one). The whole path:

1. Sort the assets into one project: `project_list`, then `project_save`. An asset that already serves elsewhere is copied
   into the project with `asset_add` instead.
2. Create the pack: `pack_save` with `name` and `items`. Its first version is the current one.
3. Change it: read it with `asset_get` **at its latest version** (the highest number of `versions`), change the list, and call
   `pack_save` with `pack_id`, `items` and `base_version_id`, which is the `pack_version_id` that was read. Each `pack_save`
   also returns the `pack_version_id` of what it wrote, for the next change.
4. Make the new version current, once the user accepts it: `asset_update` with `current_version`. Until then the pack keeps
   showing its content of before.
5. Publish: `asset_publish`, after a clear yes.

- **Nothing is overwritten.** `base_version_id` is the id of the content that was read, not a number: a number may be used again
  after a deletion. If the pack has a later version, `pack_save` writes nothing and answers `asset.pack_changed`. `asset_get`
  without `version` reads the current version, which may be older than the latest: the warning `asset.pack_version_old` says so.
  The examples of a tool only show calls that succeed, so this refusal has none: its code and what to do are in
  [errors.json](../../errors.json).
- **What goes together.** `pack_id` comes with `base_version_id`, and `name` only without `pack_id`. The schema only requires
  `items`: the server refuses any other mix with `validation.failed`, and writes nothing.
- **What a pack refuses.** Items of several projects, or of none: `asset.pack_project_mismatch`. A pack in a pack:
  `asset.pack_nested`; one that the pack already held stays. An asset of another space: `asset.pack_item_not_found`, copy it
  first with `asset_add`. A version that is not ready: `asset.pack_version_invalid`. `fields` names the item.
- **What a published pack hides.** An item that is not published is seen by nobody else. `pack_items[].published` says which
  ones, so the agent tells the user before the yes; `pack_save` and `asset_publish` also count them in the warning
  `asset.pack_items_unpublished`, and `asset.pack_items_private` counts those that `gripforge-only` keeps private. An item
  whose asset was deleted cannot be listed again: `asset.pack_items_dropped`.
- **Old versions of a pack keep versions of assets.** A version of an asset that any version of a pack holds is in use:
  `asset_delete` keeps it (`asset.version_in_use`), and `used_by` names the pack. To free it: three steps. `pack_save` writes
  the pack without that version, or with another one. The version written is not current: the one before, which still holds
  the version of the asset, is, and `asset_delete` never takes off a current version (`asset.version_current`). So
  `asset_update` makes the new version current with `current_version`, once the user accepts. Then `asset_delete`, on the
  pack, takes off its versions that still hold it; one that is published is withdrawn first with `asset_publish`, after a
  clear yes (`asset.version_published`).
- A pack takes no storage: a storage over its limit does not stop `pack_save`. A pack is never made from a file
  (`asset.pack_route`), and never copied: `asset_add` answers `asset.pack_copy` for a pack of the user, and for a community pack
  given with `project_id`, which comes with its assets in a project of its own.

**Test data of the examples.** Each example is played alone, from a new start, so one never sees what another wrote: two
examples may change the same pack from the same `base_version_id`, and one may delete the project that another reads. `given`
names the set that an example starts from. For the projects and the packs:

| `given`   | Where the assets are                                                                                                |
| --------- | ------------------------------------------------------------------------------------------------------------------- |
| `minimal` | `$fixture.asset3d` and `$fixture.texture` are in no project, and `$fixture.project` is a project that holds nothing |
| `project` | `$fixture.asset3d` and `$fixture.texture` are in `$fixture.project`, with the pack `$fixture.pack` that holds them  |

In `project`, the pack holds both at their version 1, the model has a later version that is ready, `$fixture.packVersion` is
the latest version of the pack, and `$fixture.packItem` is one of its items.

For the images of the page, in `minimal`: `$fixture.media` is an image on the page of `$fixture.asset3d`, `$fixture.uploadMedia`
an upload started with `use: "media"` whose parts are all sent, `$fixture.videoUrl` the address of a video that the site shows,
and `$fixture.vfx` a visual effect of the user.

**Import.** One `upload_start` per file, then one `upload_finish` for all of them: they become one asset, never several.
`upload_id` is the main file, and `files` the others, each with what it is (`as`):

| What is imported           | Main file          | `files`                                                    |
| -------------------------- | ------------------ | ---------------------------------------------------------- |
| a model, an image, a sound | the file           | nothing, or `blend`: the Blender source of the model       |
| a texture, separate maps   | the color          | each other map, and `normal_format` if one is a normal map |
| a texture, a ZIP of maps   | the ZIP            | each image by its `path` in the ZIP, the color included    |
| a sky, six faces           | the face `px`      | `nx`, `py`, `ny`, `pz`, `nz`                               |
| a HUD                      | the ZIP of the HUD | nothing; `uses` gives the versions of the HUDs it uses     |

`analyze` only looks at the files: no asset is made, and the job gives its advice in `result.values` (category, name, what each
file is, origin, the HUDs found). The uploads stay: the same call without `analyze` imports them, and `analysis_id` keeps what
was measured. When the analysis cannot run, the answer is `asset.analysis_unavailable`, and the import works without it.
`origin` (author, license of the file, copyright, made by an AI) and `licenses` only go with a new asset, and come from the
user: an agent never invents them. A new version of a HUD without `uses` keeps the HUDs of the version before. To replace one
map of a texture asset, send a new version with all its maps, or let the user rework the image in the texture studio
(`studio_open`). To replace one map of a material of a model: `material_update`, below.

An upload lives 24 hours from its start, an analysis included. After a cut, or once its addresses have expired,
`upload_start` with `upload_id` alone returns the parts that are still missing, with new addresses.

**Labels.** Categories, main types, tags and licenses are codes that the site holds, and that change with it: this contract
only gives examples of them. An agent does not guess one. `doc_search` with "asset labels" finds the page that lists them: the
categories, the main types of each one, the tags in use, and the license codes of each category with what each one allows. The
server writes that page from what the site holds. A code that does not exist is refused, and the message of the refusal lists
the ones that do: `asset.category_not_found`, `asset.kind_category`, `asset.license_invalid`.

**Licenses.** They are codes, which add up, and each category has its own list. Without any, a new asset gets
`gripforge-only`, which keeps it private. `asset_update` replaces the list with the codes that the user chose; once a version
is published the change shows at once in the community, so the key also needs the scope `publish`. A code that the category
does not take answers `asset.license_invalid`, whose message lists the codes it takes. An asset that holds content taken from
other assets must have their licenses before it is published: `asset_publish` answers `asset.license_source` otherwise, and its
message names the missing ones. `asset_update` answers the same when it would take off a license that a published version needs.

**Elements of a model.** A 3D model is one GLB file: its clips, its skeleton, its materials and their images, its levels of
detail, its grip and its face are inside, so `asset_get` does not list them. Five tools, planned, do what the 3D studio does,
one gesture each:

| To                                            | Call                                                                                |
| --------------------------------------------- | ----------------------------------------------------------------------------------- |
| see what a version holds                      | `element_list`: clips, skeleton and bones, materials and maps, LOD, grip, face      |
| export clips                                  | `clip_extract`: a new animation asset, then `asset_download`                        |
| export a material, or one map of it           | `material_extract`, and `map`: a new texture asset, one file a map                  |
| import an animation into a model              | `asset_upload` (category `animation`), then `clip_add` with its `asset_id`          |
| import a texture onto a material              | `asset_upload` (category `texture`), then `material_update`                         |
| replace one map of a material                 | `material_update` with `maps`, for instance `["normal"]`                            |
| replace a whole material                      | `material_update` with `replace: true`: what the texture does not have is taken off |
| export the whole model, with lighter textures | `asset_download`, with `textures: compressed`                                       |

- **Extracting** makes a new asset and leaves the model as it is. It takes storage, and the new asset has the licenses of the
  model. An animation holds the bones, the movements and the face expressions, never the model that wore them. A material
  without any image becomes a plain colour; one map alone becomes the color of the new texture.
- **Putting in** makes a new version of the model, which does not become the current one: `asset_update` makes it current once
  the user accepts it. Nothing has to be taken off afterwards: a version that the user refuses simply stays aside, or is
  deleted with `asset_delete`. The model does not get the licenses of what is put in by itself: before it is published it must
  have them, see `asset.license_source` above.
- **Clips.** A clip of the model that has the same name is replaced, or both are kept (`same_name`). What the model cannot play,
  missing bones or face shapes, comes as warnings of the job and stops nothing. Only a model with neither skeleton nor face
  shapes (`asset.not_rigged`), or clips of which no bone and no face shape is on the model (`asset.clips_incompatible`), is
  refused. A face take is recorded by the user, with a camera, in the studio (`studio_open`): once saved it is an animation asset
  like any other.
- **Bones.** They follow one naming, the GripForge one: `biped-gripforge-v1` for a humanoid (`Hip`, `Spine01`, `L_Upperarm`…),
  and its counterpart for a quadruped or a bird. A model or an animation that comes from elsewhere is stored under these names
  when it is imported, whatever tool made the file; a generated one has them from the start; a custom creature keeps its own.
  After that, no tool renames or translates a bone: `clip_add` matches bones by name.
- **Textures.** `maps` chooses the maps that are put, among those of the texture: `color`, `normal`, `orm` (occlusion,
  roughness, metal) and `emissive`. Without `replace`, the material keeps its other maps. `repeat` and `turn` only act on a
  texture that repeats; another one is put once. Every part of the model that has the material changes, and a material without
  UV answers `asset.material_no_uv`. A material is given by its name (`material`) or, as on the site, by its rank in the file
  (`material_index`, the `index` of `element_list`): the rank reaches one that has no name, or the name of another one.
  Neither of the two, both, or a name that several materials have, answer `validation.failed`. The textures of a model are kept uncompressed for the web; `asset_download` with
  `textures: compressed` gives the model with their lighter copy.
- The skeleton itself, the levels of detail, the grip and the face are made by generators (`generator_list`): these tools
  read them, and they travel with the model. To paint a map by hand, or to fit an animation by eye: `studio_open`.
- An asset that is neither a 3D model nor, where the tool takes one, an animation answers `asset.element_source`.

**Deleting.** [asset_delete](asset_delete.tool.json) needs a key with the scope `delete`, which no key has unless its owner
ticked it. It works in two steps, and the first one deletes nothing:

1. Without `confirm`: `removed` is what would go, `kept` what stays and why (`current`, `published`, `used`, `processing`,
   `busy`), `lost` what will no longer be possible, `freed_bytes` the space. The agent shows it to the user.
2. With the `confirm` of that preview, once the user has said yes: the deletion. `confirm` stands for exactly what the
   preview listed: if anything has changed since, the answer is `asset.delete_changed` and nothing is deleted. An empty
   `confirm` is not a preview: it is refused by `validation.failed`.

| `target`       | What it deletes                                                                                |
| -------------- | ---------------------------------------------------------------------------------------------- |
| `version`      | one version: never the current one, a published one, one in use or one being prepared          |
| `old_versions` | several: all but the `keep_last` latest, or those `before` a number; the same ones stay        |
| `original`     | only the original file of a version, even a current or published one                           |
| `asset`        | nothing: `url` is the page where the user deletes the whole asset, with `asset.delete_on_site` |

The scope `delete` is asked for every `target`, `asset` included: a key without it gets `auth.scope`, not the link, and
the user then deletes the asset from their assets on the site. The server, not the schema, refuses arguments that do not go together, such as
`version` with `old_versions`, with `validation.failed`.

A storage over its limit never stops a deletion: it is what frees space. After an answer that is lost
(`tool.outcome_unknown`), read the versions again with `asset_get` instead of calling again: versions go one by one.

Two tools run in the local package, since the hosted server cannot reach the files of a computer:

- [asset_upload](asset_upload.tool.json): sends the files in one call, with the same arguments as `upload_finish` and
  paths in place of uploads. It replaces `upload_start` and `upload_finish` in the list of the local package.
- [asset_download](asset_download.tool.json): saves the files of an asset in a folder.

When the storage of the account is over its limit, adding, sending and changing an asset answer `disk_usage.over`,
and so do the download addresses of `asset_get`, hence `asset_download`. Reading an asset without them still works, and so
does deleting.

`asset_id` is an asset of the space of the key. `community_id` is one published version, whoever owns it.
Some arguments only work together or with one `scope`: their description says so, since many clients refuse a
condition at the top of an input schema. A wrong mix answers `validation.failed`: `asset_add` with both `community_id` and
`asset_id`, or with neither; `project_save` with `"none"` and anything else than `asset_ids`, or with neither `project_id` nor `name`.

**Français.** Les assets de l'utilisateur et de la communauté. Disponibles à partir de la version 1.0.0, qui n'est
pas encore sortie.

- [asset_search](asset_search.tool.json) : trouve des assets, avec les filtres du site. `proposals` liste les
  images proposées par une génération et pas encore gardées.
- [asset_get](asset_get.tool.json) : fiche, licences, versions, fichiers, contenu d'un pack, adresses temporaires à la demande.
- [asset_update](asset_update.tool.json) : nom, description, étiquettes, catégorie, type principal, licences, version
  courante, note d'une version. `keep` enregistre une image proposée. `media` change les images et vidéos de sa fiche : voir
  « Images de la fiche ». Le contenu d'un pack se change par `pack_save`.
- [asset_publish](asset_publish.tool.json) : publie une version, ou la retire.
- [asset_add](asset_add.tool.json) : copie un asset de la communauté, ou un asset de l'utilisateur, dans ceux de l'utilisateur,
  et dans un projet s'il en est donné un.
- [upload_start](upload_start.tool.json), puis [upload_finish](upload_finish.tool.json) : envoie des fichiers, qui
  deviennent un nouvel asset ou une nouvelle version. Les octets vont droit aux adresses rendues, jamais par un outil.
- [asset_delete](asset_delete.tool.json), prévu : supprime une version, les anciennes versions, ou le fichier d'origine
  d'une version.
- [element_list](element_list.tool.json), prévu : ce qu'un modèle 3D contient. Puis un outil par geste, prévus aussi :
  [clip_extract](clip_extract.tool.json) et [material_extract](material_extract.tool.json) sortent des clips ou un matériau en
  un nouvel asset, [clip_add](clip_add.tool.json) et [material_update](material_update.tool.json) posent une animation ou une
  texture. Voir « Éléments d'un modèle » plus bas.
- [project_list](project_list.tool.json), [project_save](project_save.tool.json) et
  [project_delete](project_delete.tool.json), prévus : les projets de « Mes assets », qui rangent les assets. Voir « Projets ».
- [pack_save](pack_save.tool.json), prévu : crée un pack, ou remplace son contenu. Voir « Packs ».
- [media_upload](media_upload.tool.json), prévu, dans le paquet local : envoie une image du poste et l'ajoute à la fiche d'un
  asset. Voir « Images de la fiche ».

**En avance sur le serveur.** Les projets et les packs ajoutent aussi des arguments et des résultats à des outils déclarés
stables. Ils sont prévus, comme les quatre outils ci-dessus, et rien ne le marque dans la référence, qui n'a qu'un état par
outil. Tant que le serveur n'y répond pas, ne pas compter sur : pour `asset_search`, `project_id`, les tris `oldest`,
`name_desc`, `kind`, `size`, `status`, et le `project_id` de chaque asset ; pour `asset_get`, `project_id`,
`pack_version_id`, `latest_version` et `published` de chaque élément de `pack_items` ; pour `asset_add`, `asset_id` et
`project_id` : `community_id` reste obligatoire, et la copie est sans projet ; pour `asset_publish`, les avertissements
`asset.pack_items_unpublished` et `asset.pack_items_private` ; pour `asset_get` et `asset_update`, `media` ; pour
`upload_start`, `use` : tout envoi est encore pris pour un fichier à importer. Une ligne quitte cette liste dans la demande de
fusion qui suit le serveur.

**Versions.** Une nouvelle version, née d'un traitement ou d'un fichier, ne devient pas la courante : `asset_get` montre
les fichiers de la courante jusqu'à ce qu'`asset_update` la change avec `current_version`. Un traitement part de la dernière
version prête, sauf si `versionId` lui donne le `version_id` d'une autre. Un numéro peut resservir après la suppression de la
dernière version, un `version_id` jamais. `used_by` dit ce qui utilise une version ; le nom est null dans un autre espace.

**Fichiers.** Chaque adresse donnée compte comme un téléchargement : `roles` s'applique donc avant de les faire. `compiled`
est le HUD prêt pour le jeu, `main` le ZIP dont il vient. `textures: compressed` ne porte que sur le GLB principal d'un modèle de
l'utilisateur. Copie prête : son adresse et sa taille. En préparation, ou impossible : `url` vaut null, avec
`asset.compressed_preparing` ou `asset.compressed_unavailable`, et `asset_download` n'enregistre rien et rend ce même code.
Sans gain possible : le fichier normal, avec `asset.compressed_not_needed`.

**Images de la fiche.** La fiche d'un asset montre jusqu'à 30 images et vidéos, dans un ordre, chacune avec une légende
facultative. Une image peut être la couverture : l'image de la carte de l'asset, dans « Mes assets » et, une fois publié, dans la
communauté. Sans couverture, la première image sert. `asset_get` les donne dans `media`, et `asset_update` les change avec
`media` : une liste de changements, faits dans l'ordre donné. Ce qui n'est pas nommé reste tel quel : rien n'est jamais retiré
par oubli.

| Pour                        | Un élément de `media`                                                       |
| --------------------------- | --------------------------------------------------------------------------- |
| ajouter une image envoyée   | `upload_id`, et `caption`, `cover` ou `position` au besoin                  |
| ajouter une vidéo           | `video_url` : l'adresse de sa page sur un site de vidéos que le site montre |
| changer une légende         | `media_id` et `caption` ; `null` la retire                                  |
| choisir la couverture       | `media_id` et `cover: true` ; celle d'avant ne l'est plus                   |
| en déplacer une             | `media_id` et `position`, 0 en premier ; les autres se décalent             |
| en retirer une, pour de bon | `media_id` et `remove: true`, seulement quand l'utilisateur le demande      |

- **Une des trois.** Un élément nomme une image ou une vidéo, et une seule : `media_id`, `upload_id` ou `video_url`. `remove` va
  avec `media_id` seul. Un élément qui en nomme deux, ou aucune, ou qui retire et change à la fois, est refusé par
  `validation.failed`, et rien n'est changé, pour les autres éléments non plus. Le schéma des arguments ne le dit pas : la
  description de chaque argument le dit, et le serveur le vérifie avant tout.
- **Envoyer une image** n'est pas un import, et ne fait aucun asset : `upload_start` avec `use: "media"`, chaque partie envoyée
  par PUT, puis l'`upload_id` va dans `asset_update`, sans `upload_finish`. Un envoi commencé pour un usage est refusé par
  l'autre (`upload.wrong_use`). Dans le paquet local, `media_upload` fait tout depuis un chemin du poste : `upload_start` n'y
  est pas listé.
- **Une vidéo n'est jamais envoyée** : la fiche la montre depuis le site qui l'héberge. Une adresse que le site ne sait pas
  montrer rend `asset.media_video_url`, dont le message nomme les sites qu'il prend.
- **Retirer** une image supprime son fichier définitivement. Il faut la portée `write`, et rien de plus, comme sur le site, où
  le droit de modifier un asset suffit : la portée `delete` sert aux versions, aux originaux et aux projets. Un agent n'en
  retire une que si l'utilisateur le demande. C'est pourquoi `asset_update` est annoncé comme un outil qui peut détruire, et
  dont un second appel n'est pas le premier : une `video_url` envoyée deux fois ajoute la vidéo deux fois.
- **La couverture est une image.** `cover: true` sur une vidéo est refusé par `asset.media_cover_image`, et rien
  n'est changé.
- Une fiche pleine rend `asset.media_limit`, et ne change rien : en retirer dans le même appel, avant celles à ajouter.
- Les images de la fiche ne sont pas les fichiers de l'asset : `files` d'`asset_get` et `asset_download` ne les donnent jamais.

**Projets.** Un projet de « Mes assets » est un dossier qui range des assets. Ce n'est pas un jeu, et il n'a aucun fichier. Un
asset est dans un projet ou dans aucun : `asset_get` et `asset_search` donnent son `project_id`, et `asset_search` filtre avec
`project_id`, ou `"none"` pour les assets sans projet. `project_list`, `project_save` et `project_delete` sont prévus. Voir les projets : `project_list`. Voir
les assets d'un projet : `asset_search` avec `project_id`. Créer un projet : `project_save` avec `name`, et `asset_ids` pour
y ranger des assets du même coup. Le renommer ou choisir son thème : `project_save` avec `project_id` et `name` ou
`theme_asset_id`. Ranger des assets : `project_save` avec `project_id` et `asset_ids`. Les sortir de leur projet :
`project_save` avec `project_id: "none"` et `asset_ids`. Copier un asset dans un projet : `asset_add` avec `project_id`.
Supprimer un projet, dont les assets restent : `project_delete`, un aperçu puis `confirm`, avec une clé qui a `delete`.

- **Un déplacement s'annule à la main.** Un asset n'a qu'une place : le déplacer le sort de là où il était. `moved` dit où
  était chaque asset : le même appel avec ces valeurs remet tout en place. Tous les assets sont vérifiés avant toute écriture :
  un asset inconnu ne laisse aucun projet vide.
- **Un pack suit ses éléments.** Un pack ne prend que des assets tous rangés dans un même projet, et aucun asset sans projet.
  Dès qu'un élément est parti, le pack ne se modifie plus tant que lui et tous ses éléments ne sont pas à nouveau dans un seul
  projet : l'avertissement `asset.pack_blocked` nomme ces packs, comme le montre l'exemple `take-out-of-pack` de
  `project_save`. C'est pourquoi un agent obtient un oui clair de l'utilisateur avant de sortir des assets d'un projet.
- **Le thème** est le thème de HUD des aperçus des HUD du projet. C'est un asset de l'espace de la clé ; celui d'un autre
  espace est rendu null.
- **Supprimer un projet** ne supprime aucun asset : ils restent, sans projet. Il faut la portée `delete`, et deux temps, comme
  pour `asset_delete` : sans `confirm`, `released` et `blocked_packs` disent ce qui changerait ; avec le `confirm` de cet
  aperçu, après le oui de l'utilisateur, le projet est supprimé. Si quelque chose a changé entre-temps : `asset.delete_changed`.

**Packs.** Un pack est un asset de la catégorie `pack`, qui présente d'autres assets ensemble. Il n'a pas de fichier :
`pack_items` est son contenu, une version de chaque asset, dans l'ordre. Chaque élément se lit seul, avec `asset_id` et
`version`, ou `community_id` s'il est à un autre espace. L'avertissement `asset.pack_items_hidden` compte ceux que cette clé ne
peut pas voir.

`pack_save`, prévu, crée un pack ou remplace tout son contenu : `items` est la nouvelle liste, donc ajouter, retirer,
réordonner et mettre à jour un élément sont le même appel. Chaque élément donne sa `version` : le numéro lu dans `pack_items`
le laisse tel quel, `null` prend sa dernière version prête (`latest_version` dit s'il y en a une). Le parcours complet :

1. Ranger les assets dans un même projet : `project_list`, puis `project_save`. Un asset qui sert déjà ailleurs se copie plutôt
   dans le projet, avec `asset_add`.
2. Créer le pack : `pack_save` avec `name` et `items`. Sa première version est la courante.
3. Le changer : le lire avec `asset_get` **à sa dernière version** (le plus haut numéro de `versions`), changer la liste, et
   appeler `pack_save` avec `pack_id`, `items` et `base_version_id`, qui est le `pack_version_id` lu. Chaque `pack_save` rend
   aussi le `pack_version_id` de ce qu'il a écrit, pour le changement suivant.
4. Rendre la nouvelle version courante, quand l'utilisateur l'accepte : `asset_update` avec `current_version`. D'ici là, le
   pack montre encore son contenu d'avant.
5. Publier : `asset_publish`, après un oui clair.

- **Rien n'est écrasé.** `base_version_id` est l'identifiant du contenu lu, pas un numéro : un numéro peut resservir après une
  suppression. Si le pack a une version plus récente, `pack_save` n'écrit rien et rend `asset.pack_changed`. `asset_get` sans
  `version` lit la version courante, qui peut être plus ancienne que la dernière : l'avertissement `asset.pack_version_old` le
  dit. Les exemples d'un outil ne montrent que des appels réussis : ce refus n'en a donc pas, son code et la marche à suivre
  sont dans [errors.json](../../errors.json).
- **Ce qui va ensemble.** `pack_id` vient avec `base_version_id`, et `name` seulement sans `pack_id`. Le schéma n'exige
  qu'`items` : le serveur refuse tout autre mélange par `validation.failed`, et n'écrit rien.
- **Ce qu'un pack refuse.** Des éléments de plusieurs projets, ou sans projet : `asset.pack_project_mismatch`. Un pack dans un
  pack : `asset.pack_nested` ; celui que le pack contenait déjà reste. Un asset d'un autre espace :
  `asset.pack_item_not_found`, le copier d'abord avec `asset_add`. Une version qui n'est pas prête :
  `asset.pack_version_invalid`. `fields` nomme l'élément.
- **Ce qu'un pack publié cache.** Un élément qui n'est pas publié n'est vu par personne d'autre. `pack_items[].published` dit
  lesquels, pour que l'agent le dise à l'utilisateur avant son oui ; `pack_save` et `asset_publish` les comptent aussi dans
  l'avertissement `asset.pack_items_unpublished`, et `asset.pack_items_private` compte ceux que `gripforge-only` garde privés.
  Un élément dont l'asset a été supprimé ne peut pas être listé à nouveau : `asset.pack_items_dropped`.
- **Les anciennes versions d'un pack retiennent des versions d'assets.** Une version d'asset que contient une version de pack,
  même ancienne, est utilisée : `asset_delete` la garde (`asset.version_in_use`), et `used_by` nomme le pack. Pour la
  libérer : trois étapes. `pack_save` écrit le pack sans cette version, ou avec une autre. La version écrite n'est pas
  courante : celle d'avant, qui contient encore la version de l'asset, l'est, et `asset_delete` ne retire jamais une version
  courante (`asset.version_current`). Donc `asset_update` rend la nouvelle version courante avec `current_version`, quand
  l'utilisateur accepte. Puis `asset_delete`, sur le pack, retire ses versions qui la contiennent encore ; une version
  publiée est d'abord retirée de la publication par `asset_publish`, après un oui clair (`asset.version_published`).
- Un pack ne prend pas de stockage : un stockage dépassé n'arrête pas `pack_save`. Un pack ne se fait jamais à partir d'un
  fichier (`asset.pack_route`), et ne se copie pas : `asset_add` rend `asset.pack_copy` pour un pack de l'utilisateur, et pour
  un pack de la communauté donné avec `project_id`, qui arrive avec ses assets dans un projet à lui.

**Données de test des exemples.** Chaque exemple est joué seul, depuis un nouveau départ : aucun ne voit ce qu'un autre a
écrit. Deux exemples peuvent donc changer le même pack depuis le même `base_version_id`, et l'un peut supprimer le projet
qu'un autre lit. `given` nomme le jeu de données d'où part un exemple. Dans `minimal`, `$fixture.asset3d` et
`$fixture.texture` ne sont dans aucun projet, et `$fixture.project` est un projet vide. Dans `project`, `$fixture.asset3d` et
`$fixture.texture` sont dans `$fixture.project`, avec le pack `$fixture.pack` qui les contient tous deux à leur version 1 ;
le modèle a une version prête plus récente, `$fixture.packVersion` est la dernière version du pack, et `$fixture.packItem`
est l'un de ses éléments. Pour les images de la fiche, dans `minimal` : `$fixture.media` est une image de la fiche de
`$fixture.asset3d`, `$fixture.uploadMedia` un envoi commencé avec `use: "media"` dont toutes les parties sont envoyées,
`$fixture.videoUrl` l'adresse d'une vidéo que le site montre, et `$fixture.vfx` un effet visuel de l'utilisateur.

**Import.** Un `upload_start` par fichier, puis un seul `upload_finish` pour tous : ils font un asset, jamais plusieurs.
`upload_id` est le fichier principal, `files` les autres, chacun avec ce qu'il est (`as`) : pour un modèle, son `.blend` ;
pour une texture en cartes séparées, la couleur en principal et chaque autre carte, avec `normal_format` s'il y a une carte
normale ; pour un ZIP de cartes, le ZIP en principal et chaque image par son `path`, couleur comprise ; pour un ciel, la face
`px` en principal et les cinq autres. `uses` donne les versions des HUD qu'un HUD utilise ; sans lui, une nouvelle version
garde ceux de la précédente. `analyze` regarde seulement les fichiers : aucun asset n'est créé, le travail donne ses conseils
dans `result.values`, et les envois restent pour le même appel sans `analyze` ; `analysis_id` garde ce qui a été mesuré. Si
l'analyse est indisponible (`asset.analysis_unavailable`), l'import marche sans elle. `origin` et `licenses` ne vont qu'avec
un nouvel asset et viennent de l'utilisateur : un agent ne les invente jamais. Remplacer une seule carte d'un asset
texture : envoyer une nouvelle version avec toutes ses cartes, ou laisser l'utilisateur retoucher l'image dans le studio de
texture (`studio_open`). Remplacer une seule carte d'un matériau d'un modèle : `material_update`, plus bas. Un envoi vit 24 heures, analyse comprise ; après une coupure ou des adresses expirées,
`upload_start` avec `upload_id` seul rend les parties qui manquent, avec de nouvelles adresses.

**Étiquettes.** Catégories, types principaux, étiquettes et licences sont des codes que le site détient, et qui changent avec
lui : ce contrat n'en donne que des exemples. Un agent n'en devine aucun. `doc_search` avec « étiquettes d'asset » (ou "asset
labels") trouve la page qui les liste : les catégories, les types principaux de chacune, les étiquettes en usage, et les codes
de licence de chaque catégorie avec ce que chacun permet. Le serveur écrit cette page depuis ce que le site détient. Un code qui
n'existe pas est refusé, et le message du refus liste ceux qui existent : `asset.category_not_found`, `asset.kind_category`,
`asset.license_invalid`.

**Licences.** Des codes, qui se cumulent, et dont chaque catégorie a sa liste. Sans aucun, un nouvel asset reçoit
`gripforge-only`, qui le garde privé. `asset_update` remplace la liste par les codes choisis par l'utilisateur ; dès qu'une
version est publiée, le changement se voit aussitôt dans la communauté : la clé doit donc avoir aussi la portée `publish`. Un
code que la catégorie ne prend pas rend `asset.license_invalid`, dont le message liste les codes permis. Un asset qui contient
un contenu pris à d'autres assets doit porter leurs licences avant d'être publié : sinon `asset_publish` rend
`asset.license_source`, dont le message nomme celles qui manquent. `asset_update` rend le même code s'il retirait une licence
qu'exige une version publiée.

**Éléments d'un modèle.** Un modèle 3D est un seul fichier GLB : ses clips, son squelette, ses matériaux et leurs images, ses
niveaux de détail, sa prise et son visage sont dedans, `asset_get` ne les liste donc pas. Cinq outils, prévus, font ce que fait
le studio 3D, un geste chacun :

| Pour                                             | Appeler                                                                          |
| ------------------------------------------------ | -------------------------------------------------------------------------------- |
| voir ce qu'une version contient                  | `element_list` : clips, squelette et os, matériaux et cartes, LOD, prise, visage |
| exporter des clips                               | `clip_extract` : un nouvel asset animation, puis `asset_download`                |
| exporter un matériau, ou une seule de ses cartes | `material_extract`, et `map` : un nouvel asset texture, un fichier par carte     |
| importer une animation dans un modèle            | `asset_upload` (catégorie `animation`), puis `clip_add` avec son `asset_id`      |
| importer une texture sur un matériau             | `asset_upload` (catégorie `texture`), puis `material_update`                     |
| remplacer une seule carte d'un matériau          | `material_update` avec `maps`, par exemple `["normal"]`                          |
| remplacer tout un matériau                       | `material_update` avec `replace: true` : ce que la texture n'a pas est retiré    |
| exporter le modèle entier, aux textures allégées | `asset_download`, avec `textures: compressed`                                    |

- **Extraire** crée un asset et laisse le modèle tel quel. Cela prend du stockage, et le nouvel asset a les licences du modèle.
  Une animation porte les os, les mouvements et les expressions du visage, jamais le modèle qui les portait. Un matériau sans
  aucune image devient une couleur unie ; une carte seule devient la couleur de la nouvelle texture.
- **Poser** crée une nouvelle version du modèle, qui ne devient pas la courante : `asset_update` la rend courante quand
  l'utilisateur l'accepte. Il n'y a donc rien à retirer ensuite : une version que l'utilisateur refuse reste simplement de côté,
  ou se supprime par `asset_delete`. Le modèle ne reçoit pas tout seul les licences de ce qu'on y pose : avant d'être publié il
  doit les porter, voir `asset.license_source` plus haut.
- **Clips.** Un clip du modèle qui porte le même nom est remplacé, ou les deux sont gardés (`same_name`). Ce que le modèle ne
  peut pas jouer, os ou formes du visage qui manquent, vient en avertissements du travail et n'arrête rien. Seul un modèle sans
  squelette ni formes du visage (`asset.not_rigged`), ou des clips dont aucun os ni aucune forme du visage n'est sur le modèle
  (`asset.clips_incompatible`), est refusé. Une prise du visage est filmée par l'utilisateur, à la caméra, dans le studio
  (`studio_open`) : une fois enregistrée, c'est un asset animation comme un autre.
- **Os.** Ils suivent une seule norme de noms, celle de GripForge : `biped-gripforge-v1` pour un humanoïde (`Hip`, `Spine01`,
  `L_Upperarm`…), et son équivalent pour un quadrupède ou un oiseau. Un modèle ou une animation venus d'ailleurs sont rangés
  sous ces noms à l'import, quel que soit l'outil qui a fait le fichier ; ceux qui sont générés les ont dès le départ ; une
  créature custom garde les siens. Ensuite, aucun outil ne renomme ni ne traduit un os : `clip_add` apparie les os par leur nom.
- **Textures.** `maps` choisit les cartes posées, parmi celles de la texture : `color`, `normal`, `orm` (occlusion, rugosité,
  métal) et `emissive`. Sans `replace`, le matériau garde ses autres cartes. `repeat` et `turn` n'agissent que sur une texture
  qui se répète ; une autre est posée une fois. Toutes les parties du modèle qui portent le matériau changent, et un matériau
  sans dépliage (UV) rend `asset.material_no_uv`. Un matériau se donne par son nom (`material`) ou, comme sur le site, par
  son rang dans le fichier (`material_index`, l'`index` d'`element_list`) : le rang atteint un matériau sans nom, ou qui porte
  le nom d'un autre. Aucun des deux, les deux, ou un nom que plusieurs matériaux portent, rendent `validation.failed`. Les
  textures d'un modèle sont gardées non compressées pour le web ; `asset_download`
  avec `textures: compressed` donne le modèle avec leur copie allégée.
- Le squelette lui-même, les niveaux de détail, la prise et le visage sont faits par des générateurs (`generator_list`) : ces
  outils les lisent, et ils voyagent avec le modèle. Peindre une carte à la main, ou ajuster une animation à l'œil :
  `studio_open`.
- Un asset qui n'est ni un modèle 3D ni, quand l'outil en prend une, une animation rend `asset.element_source`.

**Supprimer.** [asset_delete](asset_delete.tool.json) demande une clé qui a la portée `delete`, qu'aucune clé n'a sans que
son propriétaire l'ait cochée. Deux temps, et le premier ne supprime rien. Sans `confirm` : `removed` est ce qui partirait,
`kept` ce qui reste et pourquoi (`current`, `published`, `used`, `processing`, `busy`), `lost` ce qui ne sera plus possible,
`freed_bytes` la place libérée ; l'agent le montre à l'utilisateur. Avec le `confirm` de cet aperçu, après son oui : la
suppression. `confirm` vaut pour exactement ce que l'aperçu listait : si quelque chose a changé, la réponse est
`asset.delete_changed` et rien n'est supprimé. Un `confirm` vide n'est pas un aperçu : il est refusé par `validation.failed`.
`target` vaut `version` (jamais la courante, une publiée, une utilisée ou une
en préparation), `old_versions` (toutes sauf les `keep_last` dernières, ou celles d'avant `before`), `original` (le seul
fichier d'origine d'une version, même courante ou publiée) ou `asset` : rien n'est alors supprimé, `url` est la page où
l'utilisateur supprime l'asset entier, avec l'avertissement `asset.delete_on_site`. La portée `delete` est demandée pour toute
`target`, `asset` comprise : une clé qui ne l'a pas reçoit `auth.scope`, pas le lien, et l'utilisateur supprime alors l'asset depuis
ses assets, sur le site. C'est le serveur, pas le schéma, qui refuse les arguments qui ne vont pas ensemble (`version` avec
`old_versions`), par `validation.failed`. Un stockage dépassé n'empêche jamais de
supprimer. Après une réponse perdue (`tool.outcome_unknown`), relire les versions avec `asset_get` au lieu de rappeler.

Deux outils tournent dans le paquet local, car le serveur hébergé n'atteint pas les fichiers d'un poste :

- [asset_upload](asset_upload.tool.json) : envoie les fichiers en un appel, avec les arguments d'`upload_finish` et des
  chemins à la place des envois. Il remplace `upload_start` et `upload_finish` dans la liste du paquet local.
- [asset_download](asset_download.tool.json) : enregistre les fichiers d'un asset dans un dossier.

Quand le stockage du compte dépasse sa limite, ajouter, envoyer et modifier un asset rendent `disk_usage.over`,
comme les adresses de téléchargement d'`asset_get`, donc `asset_download`. Lire un asset sans elles marche encore, et
supprimer aussi.

`asset_id` est un asset de l'espace de la clé. `community_id` est une version publiée, quel que soit son
propriétaire. Certains arguments ne vont qu'ensemble ou avec un seul `scope` : leur description le dit, car
beaucoup de clients refusent une condition en tête d'un schéma d'entrée. Un mauvais mélange rend
`validation.failed` : `asset_add` avec `community_id` et `asset_id` ensemble, ou sans aucun des deux ; `project_save` avec
`"none"` et autre chose qu'`asset_ids`, ou sans `project_id` ni `name`.
