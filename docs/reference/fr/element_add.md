# element_add

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Poser une animation ou une texture sur un modèle**

> **Prévu.** Cet outil n'est pas encore disponible.

Importe une animation ou une texture dans un modèle 3D, depuis un asset de l'utilisateur : les clips d'une animation vont sur un modèle riggé, ajustés à ses os ; une texture va sur un matériau. Crée une nouvelle version, qui ne devient pas la courante. Un fichier du poste devient d'abord un asset par asset_upload, un asset de la communauté par asset_add. Rend un travail de type import : job_get.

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
| `asset_id` | `string` | oui | Modèle 3D de l'espace de cette clé qui reçoit l'élément. |
| `version` | `integer` | non | Version du modèle dont partir. Absent : la dernière prête. |
| `from_asset_id` | `string` | oui | Animation ou texture de l'espace de cette clé à poser sur le modèle. |
| `from_version` | `integer` | non | Sa version lue. Absent : sa version courante. |
| `clips` | `string[]` | non | Avec une animation : ces seuls clips, par les noms d'element_list. Absent : tous. |
| `material` | `string` | non | Avec une texture, obligatoire : le matériau du modèle qui la reçoit, par son nom dans element_list. |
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
| `job.charged` | `number \| null` | non | Crédits réellement débités. Un échec ne débite rien. |
| `job.poll_after_s` | `number \| null` | non | Secondes à attendre avant job_get. Null quand le travail est fini. |
| `job.result` | `object \| null` | non |  |
| `job.result.assets` | `object[]` | oui |  |
| `job.result.assets[].asset_id` | `string` | oui |  |
| `job.result.assets[].version` | `integer \| null` | non |  |
| `job.result.assets[].name` | `string` | oui |  |
| `job.result.assets[].category` | `string` | oui | 3d, texture, sky, hud, animation… |
| `job.result.assets[].studio_url` | `string \| null` | non |  |
| `job.result.assets[].proposal` | `boolean` | non | Vrai pour une image générée qui n'est pas encore gardée. |
| `job.result.values` | `object` | non | Ce qui a été fait ou trouvé à la place d'un asset. Exemple : un thème de HUD, ou les conseils d'une analyse avant un import. |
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
| `asset.element_not_found` | Rien n'a été créé : cette version n'a aucun clip, matériau ou carte de ce nom. Lire les noms exacts avec element_list, puis rappeler. |
| `asset.element_source` | Rien n'a été créé : asset_id doit être un modèle 3D, et from_asset_id une animation ou une texture de cet espace qui a une version prête. Un fichier du poste devient d'abord un asset par asset_upload, un asset de la communauté par asset_add. |
| `asset.not_rigged` | Rien n'a été créé : ce modèle n'a pas de squelette, aucun clip ne peut donc le faire bouger. Si l'utilisateur est d'accord, en créer un avec le générateur model3d.autorig, puis rappeler : la dernière version prête est prise. |
| `asset.clips_incompatible` | Rien n'a été créé : trop peu d'os de ces clips existent sur ce modèle. Comparer les os des deux avec element_list et le dire à l'utilisateur ; une autre animation peut convenir, ou il ajuste celle-ci à la main par studio_open, onglet animation. |
| `asset.material_no_uv` | Rien n'a été créé : ce matériau n'a pas de dépliage (UV), aucune image ne peut donc y être posée. Le dire à l'utilisateur, et proposer un autre matériau lu dans element_list. |
| `disk_usage.over` | Le stockage du compte dépasse sa limite. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `disk_usage.quota_exceeded` | Il ne reste pas assez de stockage pour ce fichier. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Tous les clips d'une animation sur un modèle riggé

Appel :

```json
{
  "name": "element_add",
  "arguments": {
    "asset_id": "$fixture.rigged3d",
    "from_asset_id": "$fixture.animation"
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

### Deux clips seulement, pris dans une version de l'animation

Appel :

```json
{
  "name": "element_add",
  "arguments": {
    "asset_id": "$fixture.rigged3d",
    "from_asset_id": "$fixture.animation",
    "from_version": 1,
    "clips": [
      "walk",
      "run"
    ],
    "notes": "Walk and run added"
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

### Une texture sur un matériau

Appel :

```json
{
  "name": "element_add",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "from_asset_id": "$fixture.texture",
    "material": "$fixture.materialName"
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
