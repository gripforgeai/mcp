# assets

Assets of the user and of the community. Available from version 1.0.0, which is not out yet.

- [asset_search](asset_search.tool.json): finds assets, with the filters of the site. `proposals` lists the
  images proposed by a generation and not kept yet.
- [asset_get](asset_get.tool.json): details, licenses, versions, files, content of a pack, temporary addresses on request.
- [asset_update](asset_update.tool.json): name, description, tags, category, main type, licenses, current version, note
  of a version. `keep` saves a proposed image. Images and the content of a pack are changed by the user, on the site.
- [asset_publish](asset_publish.tool.json): publishes a version, or withdraws it.
- [asset_add](asset_add.tool.json): copies a community asset into the assets of the user.
- [upload_start](upload_start.tool.json), then [upload_finish](upload_finish.tool.json): sends files, which
  become a new asset or a new version. The bytes go straight to the addresses returned, never through a tool.
- [asset_delete](asset_delete.tool.json), planned: deletes a version, the old versions, or the original file of a version.
- [element_list](element_list.tool.json), [element_extract](element_extract.tool.json) and
  [element_add](element_add.tool.json), planned: the elements inside a 3D model. See "Elements of a model" below.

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

**Packs.** A pack has no file: `pack_items` is its content. Each item is read by itself, with `asset_id` and `version`, or
`community_id` when it belongs to another space. The items that this key may not see are counted by the warning
`asset.pack_items_hidden`.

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
user: an agent never invents them. A new version of a HUD without `uses` keeps the HUDs of the version before. Replacing one
map of a texture stays a gesture of the texture studio (`studio_open`): the page reworks the image before it is saved.

An upload lives 24 hours from its start, an analysis included. After a cut, or once its addresses have expired,
`upload_start` with `upload_id` alone returns the parts that are still missing, with new addresses.

**Licenses.** They are codes, which add up, and each category has its own list. Without any, a new asset gets
`gripforge-only`, which keeps it private. `asset_update` replaces the list with the codes that the user chose; once a version
is published the change shows at once in the community, so the key also needs the scope `publish`. A code that the category
does not take answers `asset.license_invalid`, whose message lists the codes it takes. An asset that holds content taken from
other assets must have their licenses before it is published: `asset_publish` answers `asset.license_source` otherwise, and its
message names the missing ones. `asset_update` answers the same when it would take off a license that a published version needs.

**Elements of a model.** A 3D model is one GLB file: its clips, its skeleton, its materials and their images, its levels of
detail, its grip and its face are inside, so `asset_get` does not list them. Three tools, planned, do what the 3D studio does:

| To                                            | Call                                                                              |
| --------------------------------------------- | --------------------------------------------------------------------------------- |
| see what a version holds                      | `element_list`: clips, skeleton and bones, materials and maps, LOD, grip, face    |
| export clips                                  | `element_extract` with `clips`: a new animation asset, then `asset_download`      |
| export a material, or one map of it           | `element_extract` with `material`, and `map`: a new texture asset, one file a map |
| import an animation into a model              | `asset_upload` (category `animation`), then `element_add` with its `asset_id`     |
| import a texture onto a material              | `asset_upload` (category `texture`), then `element_add` with `material`           |
| export the whole model, with lighter textures | `asset_download`, with `textures: compressed`                                     |

- An extraction makes a new asset and leaves the model as it is. It takes storage, and the new asset has the licenses of the
  model. The animation holds the bones and the movements, never the model that wore them.
- `element_add` makes a new version of the model, which does not become the current one. The clips are fitted to the bones
  of the model; a model without a skeleton answers `asset.not_rigged`, and clips whose bones are not on it
  `asset.clips_incompatible`. A texture needs a material that has UV: `asset.material_no_uv` otherwise.
- The bones keep the names that the file gives them: no tool renames or translates them.
- The skeleton itself, the levels of detail, the grip and the face are made by generators (`generator_list`): these tools
  read them, and they travel with the model. To change one map by hand, or to fit an animation by eye: `studio_open`.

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
condition at the top of an input schema. A wrong mix answers `validation.failed`.

**Français.** Les assets de l'utilisateur et de la communauté. Disponibles à partir de la version 1.0.0, qui n'est
pas encore sortie.

- [asset_search](asset_search.tool.json) : trouve des assets, avec les filtres du site. `proposals` liste les
  images proposées par une génération et pas encore gardées.
- [asset_get](asset_get.tool.json) : fiche, licences, versions, fichiers, contenu d'un pack, adresses temporaires à la demande.
- [asset_update](asset_update.tool.json) : nom, description, étiquettes, catégorie, type principal, licences, version
  courante, note d'une version. `keep` enregistre une image proposée. Images et contenu d'un pack se changent sur le site, par l'utilisateur.
- [asset_publish](asset_publish.tool.json) : publie une version, ou la retire.
- [asset_add](asset_add.tool.json) : copie un asset de la communauté dans ceux de l'utilisateur.
- [upload_start](upload_start.tool.json), puis [upload_finish](upload_finish.tool.json) : envoie des fichiers, qui
  deviennent un nouvel asset ou une nouvelle version. Les octets vont droit aux adresses rendues, jamais par un outil.
- [asset_delete](asset_delete.tool.json), prévu : supprime une version, les anciennes versions, ou le fichier d'origine
  d'une version.
- [element_list](element_list.tool.json), [element_extract](element_extract.tool.json) et
  [element_add](element_add.tool.json), prévus : les éléments d'un modèle 3D. Voir « Éléments d'un modèle » plus bas.

**Versions.** Une nouvelle version, née d'un traitement ou d'un fichier, ne devient pas la courante : `asset_get` montre
les fichiers de la courante jusqu'à ce qu'`asset_update` la change avec `current_version`. Un traitement part de la dernière
version prête, sauf si `versionId` lui donne le `version_id` d'une autre. Un numéro peut resservir après la suppression de la
dernière version, un `version_id` jamais. `used_by` dit ce qui utilise une version ; le nom est null dans un autre espace.

**Fichiers.** Chaque adresse donnée compte comme un téléchargement : `roles` s'applique donc avant de les faire. `compiled`
est le HUD prêt pour le jeu, `main` le ZIP dont il vient. `textures: compressed` ne porte que sur le GLB principal d'un modèle de
l'utilisateur. Copie prête : son adresse et sa taille. En préparation, ou impossible : `url` vaut null, avec
`asset.compressed_preparing` ou `asset.compressed_unavailable`, et `asset_download` n'enregistre rien et rend ce même code.
Sans gain possible : le fichier normal, avec `asset.compressed_not_needed`.

**Packs.** Un pack n'a pas de fichier : `pack_items` est son contenu. Chaque élément se lit seul, avec `asset_id` et `version`,
ou `community_id` s'il est à un autre espace. L'avertissement `asset.pack_items_hidden` compte ceux que cette clé ne peut pas
voir.

**Import.** Un `upload_start` par fichier, puis un seul `upload_finish` pour tous : ils font un asset, jamais plusieurs.
`upload_id` est le fichier principal, `files` les autres, chacun avec ce qu'il est (`as`) : pour un modèle, son `.blend` ;
pour une texture en cartes séparées, la couleur en principal et chaque autre carte, avec `normal_format` s'il y a une carte
normale ; pour un ZIP de cartes, le ZIP en principal et chaque image par son `path`, couleur comprise ; pour un ciel, la face
`px` en principal et les cinq autres. `uses` donne les versions des HUD qu'un HUD utilise ; sans lui, une nouvelle version
garde ceux de la précédente. `analyze` regarde seulement les fichiers : aucun asset n'est créé, le travail donne ses conseils
dans `result.values`, et les envois restent pour le même appel sans `analyze` ; `analysis_id` garde ce qui a été mesuré. Si
l'analyse est indisponible (`asset.analysis_unavailable`), l'import marche sans elle. `origin` et `licenses` ne vont qu'avec
un nouvel asset et viennent de l'utilisateur : un agent ne les invente jamais. Remplacer une seule carte reste un geste du
studio de texture (`studio_open`). Un envoi vit 24 heures, analyse comprise ; après une coupure ou des adresses expirées,
`upload_start` avec `upload_id` seul rend les parties qui manquent, avec de nouvelles adresses.

**Licences.** Des codes, qui se cumulent, et dont chaque catégorie a sa liste. Sans aucun, un nouvel asset reçoit
`gripforge-only`, qui le garde privé. `asset_update` remplace la liste par les codes choisis par l'utilisateur ; dès qu'une
version est publiée, le changement se voit aussitôt dans la communauté : la clé doit donc avoir aussi la portée `publish`. Un
code que la catégorie ne prend pas rend `asset.license_invalid`, dont le message liste les codes permis. Un asset qui contient
un contenu pris à d'autres assets doit porter leurs licences avant d'être publié : sinon `asset_publish` rend
`asset.license_source`, dont le message nomme celles qui manquent. `asset_update` rend le même code s'il retirait une licence
qu'exige une version publiée.

**Éléments d'un modèle.** Un modèle 3D est un seul fichier GLB : ses clips, son squelette, ses matériaux et leurs images, ses
niveaux de détail, sa prise et son visage sont dedans, `asset_get` ne les liste donc pas. Trois outils, prévus, font ce que fait
le studio 3D. Voir ce qu'une version contient : `element_list`. Exporter des clips : `element_extract` avec `clips`, qui crée un
asset animation, puis `asset_download`. Exporter un matériau, ou une seule de ses cartes : `element_extract` avec `material`, et
`map`, qui crée un asset texture, un fichier par carte. Importer une animation ou une texture : `asset_upload` (catégorie
`animation` ou `texture`), puis `element_add` avec son `asset_id`, et `material` pour une texture. Exporter le modèle entier, aux
textures allégées : `asset_download` avec `textures: compressed`.

- Une extraction crée un asset et laisse le modèle tel quel. Elle prend du stockage, et le nouvel asset a les licences du
  modèle. L'animation porte les os et les mouvements, jamais le modèle qui les portait.
- `element_add` crée une nouvelle version du modèle, qui ne devient pas la courante. Les clips sont ajustés aux os du modèle ;
  un modèle sans squelette rend `asset.not_rigged`, des clips dont les os n'y sont pas `asset.clips_incompatible`. Une texture
  demande un matériau déplié (UV) : sinon `asset.material_no_uv`.
- Les os gardent les noms que le fichier leur donne : aucun outil ne les renomme ni ne les traduit.
- Le squelette lui-même, les niveaux de détail, la prise et le visage sont faits par des générateurs (`generator_list`) : ces
  outils les lisent, et ils voyagent avec le modèle. Changer une carte à la main, ou ajuster une animation à l'œil :
  `studio_open`.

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
`validation.failed`.
