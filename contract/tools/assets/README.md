# assets

Assets of the user and of the community. Available from version 1.0.0, which is not out yet.

- [asset_search](asset_search.tool.json): finds assets, with the filters of the site. `proposals` lists the
  images proposed by a generation and not kept yet.
- [asset_get](asset_get.tool.json): details, licenses, versions, files, content of a pack, temporary addresses on request.
- [asset_update](asset_update.tool.json): name, description, tags, category, main type, current version, note of a
  version. `keep` saves a proposed image. Licenses, images and the content of a pack are changed by the user, on the site.
- [asset_publish](asset_publish.tool.json): publishes a version, or withdraws it.
- [asset_add](asset_add.tool.json): copies a community asset into the assets of the user.
- [upload_start](upload_start.tool.json), then [upload_finish](upload_finish.tool.json): sends a file, which
  becomes a new asset or a new version. The bytes go straight to the addresses returned, never through a tool.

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

One upload is one file. Not by a tool yet, but in the Import page of the site: the separate maps of a texture, an
archive of maps, the six faces of a sky. The HUDs that a HUD uses are chosen in the HUD studio; a new version keeps those of
the version before.

Two tools run in the local package, since the hosted server cannot reach the files of a computer:

- [asset_upload](asset_upload.tool.json): sends a file in one call. It replaces the two tools above in the list of the
  local package.
- [asset_download](asset_download.tool.json): saves the files of an asset in a folder.

When the storage of the account is over its limit, adding, sending and changing an asset answer `disk_usage.over`,
and so do the download addresses of `asset_get`, hence `asset_download`. Reading an asset without them still works.

`asset_id` is an asset of the space of the key. `community_id` is one published version, whoever owns it.
Some arguments only work together or with one `scope`: their description says so, since many clients refuse a
condition at the top of an input schema. A wrong mix answers `validation.failed`.

**Français.** Les assets de l'utilisateur et de la communauté. Disponibles à partir de la version 1.0.0, qui n'est
pas encore sortie.

- [asset_search](asset_search.tool.json) : trouve des assets, avec les filtres du site. `proposals` liste les
  images proposées par une génération et pas encore gardées.
- [asset_get](asset_get.tool.json) : fiche, licences, versions, fichiers, contenu d'un pack, adresses temporaires à la demande.
- [asset_update](asset_update.tool.json) : nom, description, étiquettes, catégorie, type principal, version courante,
  note d'une version. `keep` enregistre une image proposée. Licences, images et contenu d'un pack se changent sur le site, par l'utilisateur.
- [asset_publish](asset_publish.tool.json) : publie une version, ou la retire.
- [asset_add](asset_add.tool.json) : copie un asset de la communauté dans ceux de l'utilisateur.
- [upload_start](upload_start.tool.json), puis [upload_finish](upload_finish.tool.json) : envoie un fichier, qui
  devient un nouvel asset ou une nouvelle version. Les octets vont droit aux adresses rendues, jamais par un outil.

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

Un envoi est un fichier. Pas encore par un outil, mais dans la page Importer du site : les cartes séparées d'une texture,
une archive de cartes, les six faces d'un ciel. Les HUD qu'un HUD utilise se choisissent dans le studio HUD ; une nouvelle
version garde ceux de la précédente.

Deux outils tournent dans le paquet local, car le serveur hébergé n'atteint pas les fichiers d'un poste :

- [asset_upload](asset_upload.tool.json) : envoie un fichier en un appel. Il remplace les deux outils ci-dessus dans la
  liste du paquet local.
- [asset_download](asset_download.tool.json) : enregistre les fichiers d'un asset dans un dossier.

Quand le stockage du compte dépasse sa limite, ajouter, envoyer et modifier un asset rendent `disk_usage.over`,
comme les adresses de téléchargement d'`asset_get`, donc `asset_download`. Lire un asset sans elles marche encore.

`asset_id` est un asset de l'espace de la clé. `community_id` est une version publiée, quel que soit son
propriétaire. Certains arguments ne vont qu'ensemble ou avec un seul `scope` : leur description le dit, car
beaucoup de clients refusent une condition en tête d'un schéma d'entrée. Un mauvais mélange rend
`validation.failed`.
