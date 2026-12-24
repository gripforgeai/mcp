# assets

Assets of the user and of the community. Available from version 1.0.0, which is not out yet.

- [asset_search](asset_search.tool.json): finds assets, with the filters of the site. `proposals` lists the
  images proposed by a generation and not kept yet.
- [asset_get](asset_get.tool.json): details, versions, files, temporary addresses on request.
- [asset_update](asset_update.tool.json): name, description, tags, category, main type, current version. `keep` saves
  a proposed image. Licenses, images and the content of a pack are changed by the user, on the site.
- [asset_publish](asset_publish.tool.json): publishes a version, or withdraws it.
- [asset_add](asset_add.tool.json): copies a community asset into the assets of the user.
- [upload_start](upload_start.tool.json), then [upload_finish](upload_finish.tool.json): sends a file, which
  becomes a new asset or a new version. The bytes go straight to the addresses returned, never through a tool.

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
- [asset_get](asset_get.tool.json) : fiche, versions, fichiers, adresses temporaires à la demande.
- [asset_update](asset_update.tool.json) : nom, description, étiquettes, catégorie, type principal, version courante.
  `keep` enregistre une image proposée. Licences, images et contenu d'un pack se changent sur le site, par l'utilisateur.
- [asset_publish](asset_publish.tool.json) : publie une version, ou la retire.
- [asset_add](asset_add.tool.json) : copie un asset de la communauté dans ceux de l'utilisateur.
- [upload_start](upload_start.tool.json), puis [upload_finish](upload_finish.tool.json) : envoie un fichier, qui
  devient un nouvel asset ou une nouvelle version. Les octets vont droit aux adresses rendues, jamais par un outil.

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
