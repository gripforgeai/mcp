# material_extract

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Extraire un matériau en texture**

Exporte un matériau d'un modèle 3D en un nouvel asset texture, ses cartes en fichiers ; avec map, cette seule image. Donner le nom du matériau, ou son index, lus dans element_list. Le modèle ne change pas. Rend un travail de type import ; asset_download enregistre ensuite les fichiers. Recette : doc_get mcp/guides/elements.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `write` |
| Coût | Gratuit |
| Réponse | Un travail, tout de suite. Il continue après la réponse. |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Page du site | Studio Modèle 3D |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | oui | Modèle 3D de l'espace de cette clé, lu dans asset_search. |
| `version` | `integer` | non | Version lue. Absent : la version courante. |
| `material` | `string` | non | Nom du matériau, lu dans element_list. Sans aucune image, il devient une couleur unie. |
| `material_index` | `integer` | non | Son index dans element_list, à la place de material : pour un matériau sans nom, ou dont un autre porte le nom. |
| `map` | `"color" \| "normal" \| "orm" \| "occlusion" \| "emissive"` | non | Cette seule carte, qui devient la couleur de la nouvelle texture. Absent : toutes ses cartes. |
| `name` | `string` | non | Nom du nouvel asset. Absent : tiré du modèle et de l'élément. |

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
| `asset.not_found` | Cet asset n'existe pas dans l'espace de cette clé. Lire son asset_id avec asset_search, puis rappeler. |
| `asset.version_not_found` | Cette version n'existe pas, ou n'est plus publiée. Lire les versions avec asset_get, ou un community_id actuel avec asset_search. |
| `asset.version_not_ready` | Cette version est encore en préparation, ou sa préparation a échoué. Lire son état avec asset_get, puis utiliser une version prête. |
| `asset.element_source` | Rien n'a été créé : un asset donné n'est pas du genre que cet outil prend, son fichier ne se lit pas, ou les fichiers pèsent ensemble plus de 256 Mio : le message le dit alors, et seul le studio (studio_open) peut le faire. asset_id est un modèle 3D, ou une animation quand l'outil le dit ; from_asset_id est une animation pour clip_add, une texture pour material_update, de cet espace et avec une version prête. Un fichier du poste devient d'abord un asset par asset_upload, un asset de la communauté par asset_add. |
| `asset.element_not_found` | Rien n'a été créé : la version lue n'a aucun clip, matériau ou carte de ce nom. Lire les noms exacts avec element_list, puis rappeler. |
| `asset.category_not_found` | Utiliser une catégorie du site, comme 3d, texture, sky, hud, animation, image ou sound : le message les liste, et doc_search « étiquettes d'asset » donne leurs types principaux et leurs licences. Si asset_add, clip_extract, material_extract ou pack_save répond cela, rien n'a été créé : le site a fermé la catégorie dont le nouvel asset a besoin. Le dire à l'utilisateur. |
| `asset.conversion_unavailable` | Ne pas renvoyer le fichier tout de suite : la conversion est indisponible pour le moment. Regarder d'abord avec job_list et asset_search si l'asset a été créé, le dire à l'utilisateur, et réessayer plus tard. Si material_extract répond cela, rien n'a été créé : le rappeler plus tard. |
| `asset.conversion_failed` | Ne pas renvoyer le fichier de soi-même. L'asset est peut-être là, avec une version en échec : regarder avec asset_search. Dire à l'utilisateur ce que dit le message. Pour réessayer plus tard, ou avec un fichier corrigé, donner l'asset_id de cet asset : il reçoit une nouvelle version, pas un double. Si clip_add, clip_extract, material_extract ou material_update répond cela lui-même, rien n'a été créé : le dire à l'utilisateur, et rappeler l'outil plus tard. |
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

### Un matériau d'un modèle en une nouvelle texture

Appel :

```json
{
  "name": "material_extract",
  "arguments": {
    "asset_id": "$fixture.rigged3d",
    "material": "$fixture.materialName",
    "name": "Worn leather"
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

### La seule carte normale d'un matériau, par son index, dans une version

Appel :

```json
{
  "name": "material_extract",
  "arguments": {
    "asset_id": "$fixture.rigged3d",
    "version": 1,
    "material_index": 0,
    "map": "normal"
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
