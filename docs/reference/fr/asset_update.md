# asset_update

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Modifier ou garder un asset**

Modifie nom, description, tags, catégorie, type (kind), licences, version courante, note de version ou images de la fiche (media) d'un asset. model3d.autorig prend humanoid, mob, creature. Une nouvelle version n'est pas courante : current_version la choisit si l'utilisateur accepte. keep garde l'image proposée. Pack : pack_save. Recette : mcp/guides/versions.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `write` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Supprime ou arrête quelque chose |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Page du site | Modifier un asset, Fiche d'un asset, Créer un modèle 3D |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | oui | Asset de l'espace de cette clé, lu dans asset_search. Ce qui est absent ne change pas. |
| `name` | `string` | non | Nouveau nom. |
| `description` | `string \| null` | non | Nouvelle description, dans la langue du compte. null la retire. |
| `tags` | `string[]` | non | Remplace toute la liste. Avec keep : ajoutées à la liste, et il en faut au moins une. |
| `category` | `string` | non | Range l'asset dans cette catégorie, sauf pack. Donner aussi kind, ou null. Tous les codes : doc_search « étiquettes d'asset ». |
| `kind` | `string \| null` | non | Nouveau type principal dans la catégorie. Exemple : humanoid. null le retire. Tous les codes : doc_search « étiquettes d'asset ». |
| `licenses` | `string[]` | non | Codes des licences choisies par l'utilisateur, qui remplacent la liste. Version publiée : il faut la portée publish. Codes : doc_search « étiquettes d'asset ». |
| `current_version` | `integer` | non | Version montrée et utilisée par défaut. Elle doit être prête. |
| `notes` | `string \| null` | non | Nouvelle note de la version notes_version, publiée ou non. null la retire. |
| `notes_version` | `integer` | non | Version dont la note change. Va avec notes. |
| `media` | `object[]` | non | Images et vidéos de la fiche à ajouter, changer ou retirer, dans cet ordre. Celles qui ne sont pas nommées restent telles quelles. asset_get les liste. |
| `media[].media_id` | `string` | non | Une déjà sur la fiche, lue dans asset_get, à changer ou retirer. Sinon donner upload_id ou video_url, jamais deux des trois. |
| `media[].upload_id` | `string` | non | Nouvelle image : un envoi d'upload_start avec use media, toutes ses parties envoyées. Sans upload_finish. Paquet local : media_upload. |
| `media[].video_url` | `string` | non | Nouvelle vidéo : l'adresse de sa page sur un site de vidéos que GripForge montre. Un refus les nomme. Aucun fichier ne part. |
| `media[].caption` | `string \| null` | non | Légende, dans la langue du compte. null la retire. Absent : inchangée. |
| `media[].cover` | `boolean` | non | true : l'image de la carte de l'asset, à la place de celle d'avant. false : ne l'est plus. Une image seulement. |
| `media[].position` | `integer` | non | Place sur la fiche, 0 en premier : les autres se décalent. Absent : une nouvelle va à la fin, une autre reste où elle est. |
| `media[].remove` | `true` | non | Avec media_id seul : la retire de la fiche, et supprime l'image définitivement. Seulement quand l'utilisateur le demande. |
| `keep` | `true` | non | Enregistre une image proposée. Demande des tags qui disent son usage (exemple : 3d, humanoid) ; name est facultatif ; aucun autre argument. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset` | `object` | oui |  |
| `asset.asset_id` | `string` | oui |  |
| `asset.version` | `integer \| null` | non |  |
| `asset.name` | `string` | oui |  |
| `asset.category` | `string` | oui | 3d, texture, sky, hud, animation… |
| `asset.studio_url` | `string \| null` | non |  |
| `asset.proposal` | `boolean` | non | Vrai pour une image générée qui n'est pas encore gardée. |
| `description` | `string \| null` | oui |  |
| `tags` | `string[]` | oui |  |
| `media` | `object[]` | non | Avec media : toutes les images et vidéos de la fiche ensuite, dans leur ordre. |
| `media[].media_id` | `string` | oui |  |
| `media[].kind` | `"image" \| "video"` | oui |  |
| `media[].url` | `string` | oui | Adresse de l'image, qui peut expirer, ou de la page de la vidéo. |
| `media[].caption` | `string \| null` | oui |  |
| `media[].cover` | `boolean` | oui | Vrai pour l'image montrée sur la carte de l'asset. Une au plus ; sans elle, la première image. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `asset.not_found` | Cet asset n'existe pas dans l'espace de cette clé. Lire son asset_id avec asset_search, puis rappeler. |
| `asset.version_not_found` | Cette version n'existe pas, ou n'est plus publiée. Lire les versions avec asset_get, ou un community_id actuel avec asset_search. |
| `asset.version_not_ready` | Cette version est encore en préparation, ou sa préparation a échoué. Lire son état avec asset_get, puis utiliser une version prête. |
| `asset.category_not_found` | Utiliser une catégorie du site, comme 3d, texture, sky, hud, animation, image ou sound : le message les liste, et doc_search « étiquettes d'asset » donne leurs types principaux et leurs licences. Si asset_add, clip_extract, material_extract ou pack_save répond cela, rien n'a été créé : le site a fermé la catégorie dont le nouvel asset a besoin. Le dire à l'utilisateur. |
| `asset.kind_category` | Utiliser un type principal de cette catégorie, ou ne pas donner « kind » : le message liste ceux qu'elle prend, et doc_search « étiquettes d'asset » les liste pour chaque catégorie. Si asset_add répond cela, rien n'a été créé : le site a fermé le type principal de l'asset à copier. Le dire à l'utilisateur. |
| `asset.license_invalid` | Un code de licence n'existe pas pour cette catégorie : le message liste les codes qu'elle prend, et doc_search « étiquettes d'asset » dit ce que chacun permet. Laisser l'utilisateur choisir parmi eux, puis les poser avec asset_update (licenses), ou à l'import. Après asset_add, clip_extract ou material_extract, rien n'a été créé : le nouvel asset ne peut pas prendre une licence de l'asset dont il vient. Le dire à l'utilisateur. |
| `asset.license_conflict` | Ces licences ne peuvent pas être cumulées : le message nomme les deux. Pour un HUD, ce peut être celles d'un HUD qu'il utilise. Le dire à l'utilisateur, qui choisit d'autres licences (asset_update, licenses) ou remplace le HUD utilisé dans le studio HUD. Après asset_add, clip_extract ou material_extract, rien n'a été créé : ces licences sont celles de l'asset donné et de ce dont il vient. |
| `asset.license_source` | Rien n'a changé : une version contient un contenu pris à d'autres assets, une animation ou une texture par exemple, et l'asset doit porter leurs licences ; le message nomme celles qui manquent. Le dire à l'utilisateur. Si private-only en fait partie, ne pas l'ajouter : l'asset ne peut pas être publié avec ce contenu. Sinon, pour publier : si l'utilisateur est d'accord, les ajouter avec asset_update (licenses), puis publier de nouveau. Une licence qu'exige une version publiée ne se retire pas. |
| `asset.media_not_found` | Cette image ou cette vidéo n'est pas sur cette page. Lire media_id avec asset_get, ou game_list pour un jeu, puis rappeler. Rien n'a été changé. |
| `asset.media_limit` | Rien n'a été changé : la fiche d'un asset contient 30 images et vidéos au plus. Demander à l'utilisateur lesquelles retirer, et les envoyer avec remove dans le même appel. |
| `asset.media_video_url` | Rien n'a été changé : cette adresse n'est pas une vidéo que le site sait montrer. Le message nomme les sites qu'il prend. Demander à l'utilisateur l'adresse de la page de la vidéo ; un fichier vidéo n'est jamais envoyé. |
| `asset.media_cover_image` | Rien n'a été changé : une vidéo n'est jamais la couverture d'un asset ou d'un jeu. Donner cover à une image de la page (kind image dans asset_get, ou game_list pour un jeu), ou en ajouter une avec upload_id. |
| `upload.not_found` | Ne pas renvoyer le fichier tout de suite : cet envoi est peut-être déjà devenu un asset. Regarder d'abord avec job_list, puis asset_search. Seulement si rien n'y est, il a été nettoyé ou n'a jamais existé : recommencer avec upload_start, ou asset_upload dans le paquet local. Pour une image de fiche, regarder plutôt la fiche avec asset_get ; si elle n'y est pas, la renvoyer avec media_upload, ou upload_start avec use : media. |
| `upload.incomplete` | Il manque des parties. Envoyer chaque partie à son adresse, puis rappeler avec le même upload_id : upload_finish pour un fichier à importer, asset_update (media) pour une image de fiche. Dans le paquet local : rappeler asset_upload, ou media_upload pour une image de fiche. |
| `upload.not_pending` | Cet envoi est déjà terminé ou refusé. Chercher son import avec job_list, puis son asset avec asset_search, avant d'envoyer de nouveau le fichier. Pour une image de fiche, regarder plutôt la fiche avec asset_get ; si elle n'y est pas, la renvoyer avec media_upload, ou upload_start avec use : media. |
| `upload.wrong_use` | Cet envoi a été commencé pour un autre usage. Une image de fiche commence par upload_start avec use « media », puis va dans asset_update (media), jamais dans upload_finish. Un fichier à importer commence sans use, puis va dans upload_finish. Commencer le bon envoi et renvoyer le fichier. |
| `upload.content_refused` | Le contenu du fichier ne correspond pas à son type, et l'envoi a été supprimé. Vérifier le fichier, puis recommencer avec upload_start, ou asset_upload dans le paquet local. Pour une image de fiche, avec media_upload, ou upload_start avec use : media. |
| `disk_usage.over` | Le stockage du compte dépasse sa limite. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `disk_usage.quota_exceeded` | Il ne reste pas assez de stockage pour ce fichier. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a, dans la page « Clés d'API » de son compte. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack, projet, jeu ou équipe changés, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list, game_list, member_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Renommer et étiqueter

Appel :

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "name": "Stone well",
    "tags": [
      "village",
      "stone"
    ]
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$fixture.asset3d",
    "version": 1,
    "name": "Stone well",
    "category": "3d",
    "studio_url": "$any",
    "proposal": false
  },
  "description": null,
  "tags": [
    "village",
    "stone"
  ],
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Corriger le type principal

Appel :

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "kind": "humanoid"
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$fixture.asset3d",
    "version": 1,
    "name": "$any",
    "category": "3d",
    "studio_url": "$any",
    "proposal": false
  },
  "description": null,
  "tags": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Changer la note d'une version

Appel :

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "notes": "Lighter roof",
    "notes_version": 1
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$fixture.asset3d",
    "version": 1,
    "name": "$any",
    "category": "3d",
    "studio_url": "$any",
    "proposal": false
  },
  "description": null,
  "tags": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Poser les licences choisies par l'utilisateur

Appel :

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "licenses": [
      "cc-by-4.0"
    ]
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$fixture.asset3d",
    "version": 1,
    "name": "$any",
    "category": "3d",
    "studio_url": "$any",
    "proposal": false
  },
  "description": null,
  "tags": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Ajouter une image envoyée, comme image de la carte

Appel :

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "media": [
      {
        "upload_id": "$fixture.uploadMedia",
        "caption": "The well, at dusk",
        "cover": true
      }
    ]
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$fixture.asset3d",
    "version": 1,
    "name": "$any",
    "category": "3d",
    "studio_url": "$any",
    "proposal": false
  },
  "description": null,
  "tags": "$any",
  "media": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Ajouter une vidéo, et mettre une image en premier

Appel :

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "media": [
      {
        "video_url": "$fixture.videoUrl"
      },
      {
        "media_id": "$fixture.media",
        "position": 0
      }
    ]
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$fixture.asset3d",
    "version": 1,
    "name": "$any",
    "category": "3d",
    "studio_url": "$any",
    "proposal": false
  },
  "description": null,
  "tags": "$any",
  "media": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Retirer une image de la fiche, parce que l'utilisateur l'a demandé

Appel :

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "media": [
      {
        "media_id": "$fixture.media",
        "remove": true
      }
    ]
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$fixture.asset3d",
    "version": 1,
    "name": "$any",
    "category": "3d",
    "studio_url": "$any",
    "proposal": false
  },
  "description": null,
  "tags": "$any",
  "media": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Garder une image proposée

Appel :

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.concept",
    "keep": true,
    "tags": [
      "3d"
    ]
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$fixture.concept",
    "version": 1,
    "name": "$any",
    "category": "image",
    "studio_url": null,
    "proposal": false
  },
  "description": null,
  "tags": [
    "3d"
  ],
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
