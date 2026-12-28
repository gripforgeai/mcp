# asset_upload

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Envoyer des fichiers**

Envoie des fichiers de ce poste : nouvel asset (donner category et name) ou nouvelle version (donner asset_id), qui ne devient pas la courante. file_path est le fichier principal ; files ajoute les autres. analyze les regarde seulement, et conseille : le faire d'abord. Rend un travail import, à lire avec job_get. Recette : doc_get mcp/guides/import.

|  |  |
| --- | --- |
| Lieu d'exécution | Sur votre machine, dans le paquet npm |
| Portée de la clé | `write` |
| Coût | Gratuit |
| Réponse | Un travail, tout de suite. Il continue après la réponse. |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Remplace, dans le paquet npm | [upload_start](upload_start.md), [upload_finish](upload_finish.md) |
| Page du site | Importer |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `file_path` | `string` | oui | Chemin absolu du fichier principal : le modèle, la couleur d'une texture, la face px d'un ciel, ou le ZIP. Un lien est refusé. |
| `files` | `object[]` | non | Les autres fichiers du même asset, chacun avec file_path ou path, et as. Ils font un seul asset, jamais plusieurs. |
| `files[].file_path` | `string` | non | Chemin absolu d'un autre fichier. |
| `files[].path` | `string` | non | À la place d'un fichier : chemin d'une image dans le fichier principal, un ZIP de cartes. Toutes les cartes se donnent alors ainsi, couleur comprise. |
| `files[].as` | `"color" \| "normal" \| "height" \| "roughness" \| "gloss" \| "metallic" \| "occlusion" \| "opacity" \| "emissive" \| "orm" \| "px" \| "nx" \| "py" \| "ny" \| "pz" \| "nz" \| "blend"` | non | Ce que c'est : une carte de texture, une face de ciel, ou blend, la source Blender d'un modèle. Nécessaire, sauf avec analyze. |
| `asset_id` | `string` | non | Asset qui reçoit une nouvelle version, qui ne devient pas la courante. Absent : un nouvel asset. |
| `category` | `string` | non | Nécessaire pour un nouvel asset, sauf pack. Exemple : 3d, texture, sky, hud, animation, vfx, image, sound. |
| `name` | `string` | non | Nécessaire pour un nouvel asset. |
| `kind` | `string` | non | Nouvel asset seulement : type principal dans la catégorie. Exemple : humanoid. |
| `tags` | `string[]` | non | Nouvel asset seulement. |
| `notes` | `string` | non | Ce que cette version change. |
| `normal_format` | `"opengl" \| "directx"` | non | Convention de la carte normale envoyée. Nécessaire s'il y en a une : demander à l'utilisateur plutôt que deviner. |
| `uses` | `string[]` | non | HUD seulement : version_id de chaque HUD qu'il utilise, lu dans une analyse ou asset_get. Absent : ceux de la version d'avant. |
| `analyze` | `boolean` | non | true : regarde seulement les fichiers. Aucun asset n'est créé : le travail donne ses conseils dans result.values. Rappeler ensuite sans lui, mêmes fichiers. |
| `analysis_id` | `string` | non | Nouvel asset seulement : id du travail d'analyse de ces fichiers. Ce qu'elle a mesuré est gardé. |
| `origin` | `object` | non | Nouvel asset seulement : d'où vient le fichier, selon l'utilisateur. Ne jamais l'inventer : une analyse peut le suggérer. |
| `origin.author` | `string` | non | Qui l'a fait. |
| `origin.license` | `string` | non | Licence du fichier tel qu'il a été reçu. Exemple : CC-BY-4.0. |
| `origin.copyright` | `string` | non | Mention de copyright. |
| `origin.ai_made` | `"yes" \| "no" \| "unknown"` | non | Fait par une IA. |
| `origin.ai_tool` | `string` | non | IA ou logiciel qui l'a fait. |
| `licenses` | `string[]` | non | Nouvel asset seulement : codes des licences choisies par l'utilisateur, qui se cumulent. Absent : gripforge-only, publiable ; private-only ne l'est pas. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `job` | `object` | oui |  |
| `job.id` | `string` | oui | À passer dans job_id. |
| `job.kind` | `"generation" \| "import" \| "studio"` | oui |  |
| `job.status` | `"queued" \| "running" \| "waiting_user" \| "succeeded" \| "failed" \| "cancelled"` | oui |  |
| `job.progress` | `number \| null` | oui |  |
| `job.title` | `string \| null` | non | Nom pour l'utilisateur, dans la langue de la requête. |
| `job.cost` | `number \| null` | non | Coût en crédits. Null quand le compte ne voit pas de coût. |
| `job.charged` | `number \| null` | non | Crédits réellement débités, rien pour un échec. Null quand l'abonnement paie. |
| `job.poll_after_s` | `number \| null` | non | Secondes à attendre avant job_get. Null quand le travail est fini. |
| `job.created_at` | `string` | non | Quand il a été demandé : ISO 8601, UTC. |
| `job.result` | `object \| null` | non |  |
| `job.result.assets` | `object[]` | oui |  |
| `job.result.assets[].asset_id` | `string` | oui |  |
| `job.result.assets[].version` | `integer \| null` | non |  |
| `job.result.assets[].name` | `string` | oui |  |
| `job.result.assets[].category` | `string` | oui | 3d, texture, sky, hud, animation… |
| `job.result.assets[].studio_url` | `string \| null` | non |  |
| `job.result.assets[].proposal` | `boolean` | non | Vrai pour une image générée qui n'est pas encore gardée. |
| `job.result.values` | `object` | non | Ce qui a été fait ou trouvé à la place d'un asset, ou montré par l'utilisateur. Exemple : un thème de HUD, les conseils d'une analyse, un endroit montré. |
| `job.error` | `object \| null` | non |  |
| `job.error.code` | `string` | oui |  |
| `job.error.message` | `string` | oui |  |
| `job.error.how_to_fix` | `string` | oui |  |
| `job.error.url` | `string \| null` | non | Page à donner à l'utilisateur. |
| `job.error.fields` | `object \| null` | non | Messages par chemin de l'argument fautif. Exemple de chemin : /params/type. |
| `job.error.fields.*` | `string[]` | non |  |
| `job.error.retry_after_s` | `number \| null` | non | Secondes à attendre avant de rappeler. |
| `job.studio_url` | `string \| null` | non |  |
| `job.next` | `object \| null` | non | L'appel suivant, prêt à envoyer. |
| `job.next.tool` | `string` | oui |  |
| `job.next.args` | `object` | oui |  |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `upload.type_refused` | Ce type de fichier n'est pas accepté. Convertir le fichier dans un des types donnés par le message, puis l'envoyer avec upload_start, ou asset_upload dans le paquet local. Pour une image de fiche, ne rien importer : rappeler media_upload, ou upload_start avec use : media, avec une image PNG, JPEG ou WebP. |
| `upload.too_large` | Le fichier dépasse la taille donnée par le message. L'alléger, puis le renvoyer avec upload_start, ou asset_upload dans le paquet local. Pour une image de fiche, avec media_upload, ou upload_start avec use : media. |
| `upload.not_found` | Ne pas renvoyer le fichier tout de suite : cet envoi est peut-être déjà devenu un asset. Regarder d'abord avec job_list, puis asset_search. Seulement si rien n'y est, il a été nettoyé ou n'a jamais existé : recommencer avec upload_start, ou asset_upload dans le paquet local. Pour une image de fiche, regarder plutôt la fiche avec asset_get ; si elle n'y est pas, la renvoyer avec media_upload, ou upload_start avec use : media. |
| `upload.incomplete` | Il manque des parties. Envoyer chaque partie à son adresse, puis rappeler avec le même upload_id : upload_finish pour un fichier à importer, asset_update (media) pour une image de fiche. Dans le paquet local : rappeler asset_upload, ou media_upload pour une image de fiche. |
| `upload.not_pending` | Cet envoi est déjà terminé ou refusé. Chercher son import avec job_list, puis son asset avec asset_search, avant d'envoyer de nouveau le fichier. Pour une image de fiche, regarder plutôt la fiche avec asset_get ; si elle n'y est pas, la renvoyer avec media_upload, ou upload_start avec use : media. |
| `upload.content_refused` | Le contenu du fichier ne correspond pas à son type, et l'envoi a été supprimé. Vérifier le fichier, puis recommencer avec upload_start, ou asset_upload dans le paquet local. Pour une image de fiche, avec media_upload, ou upload_start avec use : media. |
| `transfer.failed` | Le fichier n'a pas servi : aucun asset n'a été créé, et rien n'a été écrit sur le poste. Vérifier la connexion à internet, puis rappeler avec les mêmes arguments. |
| `asset.not_found` | Cet asset n'existe pas dans l'espace de cette clé. Lire son asset_id avec asset_search, puis rappeler. |
| `asset.category_not_found` | Utiliser une catégorie du site, comme 3d, texture, sky, hud, animation, image ou sound : le message les liste, et doc_search « étiquettes d'asset » donne leurs types principaux et leurs licences. Si asset_add, clip_extract, material_extract ou pack_save répond cela, rien n'a été créé : le site a fermé la catégorie dont le nouvel asset a besoin. Le dire à l'utilisateur. |
| `asset.kind_category` | Utiliser un type principal de cette catégorie, ou ne pas donner « kind » : le message liste ceux qu'elle prend, et doc_search « étiquettes d'asset » les liste pour chaque catégorie. Si asset_add répond cela, rien n'a été créé : le site a fermé le type principal de l'asset à copier. Le dire à l'utilisateur. |
| `asset.format_to_convert` | Cette catégorie ne prend pas ce format. Envoyer un fichier dans un format donné par le message, ou choisir la catégorie qui convient au fichier. |
| `asset.pack_route` | Un pack se fait à partir d'assets, pas d'un fichier : pack_save. Pour un fichier, utiliser la catégorie qui lui convient. |
| `asset.hud_image` | Rien n'a été créé : un HUD est un ZIP, pas une image. Pour garder cette image comme concept de HUD, terminer le même envoi (ou rappeler asset_upload) en un nouvel asset, avec category : image et tags : \["hud"\], sans asset_id. |
| `asset.vfx_invalid` | Rien n'a été créé. Corriger dans le fichier ce que liste le message, puis envoyer le fichier corrigé dans un nouvel envoi. |
| `asset.sky_shape` | Rien n'a été créé : un ciel est une sphère (un panorama deux fois plus large que haut, 2:1) ou un cube (six faces). Envoyer un fichier de cette forme dans un nouvel envoi. Si c'est une simple texture, terminer le même envoi (ou rappeler asset_upload) en un nouvel asset, avec category : texture, sans asset_id. |
| `asset.conversion_unavailable` | Ne pas renvoyer le fichier tout de suite : la conversion est indisponible pour le moment. Regarder d'abord avec job_list et asset_search si l'asset a été créé, le dire à l'utilisateur, et réessayer plus tard. Si material_extract répond cela, rien n'a été créé : le rappeler plus tard. |
| `asset.conversion_failed` | Ne pas renvoyer le fichier de soi-même. L'asset est peut-être là, avec une version en échec : regarder avec asset_search. Dire à l'utilisateur ce que dit le message. Pour réessayer plus tard, ou avec un fichier corrigé, donner l'asset_id de cet asset : il reçoit une nouvelle version, pas un double. Si clip_add, clip_extract, material_extract ou material_update répond cela lui-même, rien n'a été créé : le dire à l'utilisateur, et rappeler l'outil plus tard. |
| `asset.analysis_unavailable` | Rien n'a été créé : l'analyse des fichiers est indisponible pour le moment. Les envois sont gardés. Les importer sans analyse : rappeler sans analyze, et dire soi-même ce qu'est chaque fichier. |
| `asset.license_invalid` | Un code de licence n'existe pas pour cette catégorie : le message liste les codes qu'elle prend, et doc_search « étiquettes d'asset » dit ce que chacun permet. Laisser l'utilisateur choisir parmi eux, puis les poser avec asset_update (licenses), ou à l'import. Après asset_add, clip_extract ou material_extract, rien n'a été créé : le nouvel asset ne peut pas prendre une licence de l'asset dont il vient. Le dire à l'utilisateur. |
| `asset.license_conflict` | Ces licences ne peuvent pas être cumulées : le message nomme les deux. Pour un HUD, ce peut être celles d'un HUD qu'il utilise. Le dire à l'utilisateur, qui choisit d'autres licences (asset_update, licenses) ou remplace le HUD utilisé dans le studio HUD. Après asset_add, clip_extract ou material_extract, rien n'a été créé : ces licences sont celles de l'asset donné et de ce dont il vient. |
| `disk_usage.over` | Le stockage du compte dépasse sa limite. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `disk_usage.quota_exceeded` | Il ne reste pas assez de stockage pour ce fichier. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack, projet ou équipe changés, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list, member_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Créer un asset

Appel :

```json
{
  "name": "asset_upload",
  "arguments": {
    "file_path": "/projects/castle/well.glb",
    "category": "3d",
    "name": "Stone well"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "import",
    "status": "running",
    "progress": null,
    "title": "Stone well",
    "cost": 0,
    "charged": 0,
    "poll_after_s": 10,
    "result": null,
    "error": null,
    "studio_url": null,
    "next": {
      "tool": "job_get",
      "args": {
        "job_id": "$any"
      }
    }
  },
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Ajouter une version

Appel :

```json
{
  "name": "asset_upload",
  "arguments": {
    "file_path": "/projects/castle/well.glb",
    "asset_id": "$fixture.asset3d",
    "notes": "Lighter roof"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "import",
    "status": "running",
    "progress": null,
    "title": "$any",
    "cost": 0,
    "charged": 0,
    "poll_after_s": 10,
    "result": null,
    "error": null,
    "studio_url": null,
    "next": {
      "tool": "job_get",
      "args": {
        "job_id": "$any"
      }
    }
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Regarder les fichiers avant de les importer

Appel :

```json
{
  "name": "asset_upload",
  "arguments": {
    "file_path": "/projects/castle/bricks_color.png",
    "files": [
      {
        "file_path": "/projects/castle/bricks_normal.png"
      }
    ],
    "analyze": true
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "import",
    "status": "running",
    "progress": null,
    "title": "$any",
    "cost": 0,
    "charged": 0,
    "poll_after_s": 10,
    "result": null,
    "error": null,
    "studio_url": null,
    "next": {
      "tool": "job_get",
      "args": {
        "job_id": "$any"
      }
    }
  },
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Une texture en cartes séparées, avec son origine et ses licences

Appel :

```json
{
  "name": "asset_upload",
  "arguments": {
    "file_path": "/projects/castle/bricks_color.png",
    "files": [
      {
        "file_path": "/projects/castle/bricks_normal.png",
        "as": "normal"
      },
      {
        "file_path": "/projects/castle/bricks_roughness.png",
        "as": "roughness"
      }
    ],
    "normal_format": "opengl",
    "category": "texture",
    "name": "Old bricks",
    "analysis_id": "$fixture.analysis",
    "origin": {
      "license": "CC-BY-4.0",
      "ai_made": "no"
    },
    "licenses": [
      "cc-by-4.0"
    ]
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "import",
    "status": "running",
    "progress": null,
    "title": "Old bricks",
    "cost": 0,
    "charged": 0,
    "poll_after_s": 10,
    "result": null,
    "error": null,
    "studio_url": null,
    "next": {
      "tool": "job_get",
      "args": {
        "job_id": "$any"
      }
    }
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Une texture depuis un ZIP de cartes

Appel :

```json
{
  "name": "asset_upload",
  "arguments": {
    "file_path": "/projects/castle/bricks.zip",
    "files": [
      {
        "path": "bricks_color.png",
        "as": "color"
      },
      {
        "path": "bricks_orm.png",
        "as": "orm"
      }
    ],
    "category": "texture",
    "name": "Old bricks"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "import",
    "status": "running",
    "progress": null,
    "title": "Old bricks",
    "cost": 0,
    "charged": 0,
    "poll_after_s": 10,
    "result": null,
    "error": null,
    "studio_url": null,
    "next": {
      "tool": "job_get",
      "args": {
        "job_id": "$any"
      }
    }
  },
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Un ciel depuis ses six faces

Appel :

```json
{
  "name": "asset_upload",
  "arguments": {
    "file_path": "/projects/castle/evening_px.png",
    "files": [
      {
        "file_path": "/projects/castle/evening_nx.png",
        "as": "nx"
      },
      {
        "file_path": "/projects/castle/evening_py.png",
        "as": "py"
      },
      {
        "file_path": "/projects/castle/evening_ny.png",
        "as": "ny"
      },
      {
        "file_path": "/projects/castle/evening_pz.png",
        "as": "pz"
      },
      {
        "file_path": "/projects/castle/evening_nz.png",
        "as": "nz"
      }
    ],
    "category": "sky",
    "name": "Evening"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "import",
    "status": "running",
    "progress": null,
    "title": "Evening",
    "cost": 0,
    "charged": 0,
    "poll_after_s": 10,
    "result": null,
    "error": null,
    "studio_url": null,
    "next": {
      "tool": "job_get",
      "args": {
        "job_id": "$any"
      }
    }
  },
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Un modèle avec sa source Blender

Appel :

```json
{
  "name": "asset_upload",
  "arguments": {
    "file_path": "/projects/castle/well.glb",
    "files": [
      {
        "file_path": "/projects/castle/well.blend",
        "as": "blend"
      }
    ],
    "category": "3d",
    "name": "Stone well"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "import",
    "status": "running",
    "progress": null,
    "title": "Stone well",
    "cost": 0,
    "charged": 0,
    "poll_after_s": 10,
    "result": null,
    "error": null,
    "studio_url": null,
    "next": {
      "tool": "job_get",
      "args": {
        "job_id": "$any"
      }
    }
  },
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Un HUD qui en utilise un autre

Appel :

```json
{
  "name": "asset_upload",
  "arguments": {
    "file_path": "/projects/castle/inventory.zip",
    "category": "hud",
    "name": "Inventory",
    "uses": [
      "$fixture.hudVersion"
    ]
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "import",
    "status": "running",
    "progress": null,
    "title": "Inventory",
    "cost": 0,
    "charged": 0,
    "poll_after_s": 10,
    "result": null,
    "error": null,
    "studio_url": null,
    "next": {
      "tool": "job_get",
      "args": {
        "job_id": "$any"
      }
    }
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
