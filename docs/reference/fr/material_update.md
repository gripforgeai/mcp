# material_update

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Poser une texture sur un matériau**

Pose une texture sur un matériau d'un modèle 3D, depuis un asset texture de l'utilisateur : toutes ses cartes, ou celles de maps, pour remplacer une seule carte. replace change tout le matériau. Crée une nouvelle version, qui ne devient pas la courante. Rend un travail import : job_get. Recette : doc_get mcp/guides/elements.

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
| `asset_id` | `string` | oui | Modèle 3D de l'espace de cette clé dont le matériau change. |
| `version` | `integer` | non | Version du modèle dont partir. Absent : la dernière prête. |
| `material` | `string` | non | Nom du matériau qui reçoit la texture, lu dans element_list. Toutes les parties du modèle qui le portent changent. |
| `material_index` | `integer` | non | Son index dans element_list, à la place de material : pour un matériau sans nom, ou dont un autre porte le nom. |
| `from_asset_id` | `string` | oui | Texture de l'espace de cette clé qui y est posée. |
| `from_version` | `integer` | non | Sa version lue. Absent : sa version courante. |
| `maps` | `("color" \| "normal" \| "orm" \| "emissive")[]` | non | Cartes de la texture qui sont posées. Absent : toutes celles qu'elle a. Les autres restent celles du matériau, sauf replace. |
| `replace` | `boolean` | non | true : tout le matériau est remplacé, et ce que la texture n'a pas est retiré. Absent : false. |
| `repeat` | `number` | non | Carreaux par unité d'UV, pour une texture qui se répète. Absent : d'après la taille réelle de son carreau, sinon 1. |
| `turn` | `number` | non | Rotation en degrés, pour une texture qui se répète. Absent : 0. |
| `notes` | `string` | non | Ce que cette version change. |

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
| `asset.material_no_uv` | Rien n'a été créé : ce matériau n'a pas de dépliage (UV), aucune image ne peut donc y être posée. Le dire à l'utilisateur, et proposer un autre matériau lu dans element_list. |
| `asset.conversion_failed` | Ne pas renvoyer le fichier de soi-même. L'asset est peut-être là, avec une version en échec : regarder avec asset_search. Dire à l'utilisateur ce que dit le message. Pour réessayer plus tard, ou avec un fichier corrigé, donner l'asset_id de cet asset : il reçoit une nouvelle version, pas un double. Si clip_add, clip_extract, material_extract ou material_update répond cela lui-même, rien n'a été créé : le dire à l'utilisateur, et rappeler l'outil plus tard. |
| `disk_usage.over` | Le stockage du compte dépasse sa limite. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `disk_usage.quota_exceeded` | Il ne reste pas assez de stockage pour ce fichier. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack, projet ou équipe changés, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list, member_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Toutes les cartes d'une texture sur un matériau

Appel :

```json
{
  "name": "material_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "material": "$fixture.materialName",
    "from_asset_id": "$fixture.texture"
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

### Remplacer la seule carte normale, depuis une version de la texture

Appel :

```json
{
  "name": "material_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "version": 1,
    "material": "$fixture.materialName",
    "from_asset_id": "$fixture.texture",
    "from_version": 1,
    "maps": [
      "normal"
    ],
    "notes": "Normal map replaced"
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

### Remplacer tout le matériau, par son index, répété trois fois et tourné

Appel :

```json
{
  "name": "material_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "material_index": 0,
    "from_asset_id": "$fixture.texture",
    "replace": true,
    "repeat": 3,
    "turn": 45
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
