# studio_open

[Référence des outils](README.md) / [Studios](studios.md)

**Ouvrir un studio**

> **Prévu.** Cet outil n'est pas encore disponible.

Ouvre un asset existant dans son studio, pour un travail à la main : échelle, peinture, rig, visage, HUD ; pas le studio Thème de HUD. Rend un lien, valable peu de temps, et un travail : job_get dit quand l'utilisateur a enregistré et quelle version a été créée. Le champ opened dit s'il faut lui donner le lien, ou si une fenêtre le montre déjà. Ouvrir ne lance et ne change rien.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `write` |
| Coût | Gratuit |
| Réponse | Un travail, tout de suite. Il continue après la réponse. |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Page du site | Studio seul dans sa page, Studio Modèle 3D, Studio Texture et ciel, Studio Animation, Studio HUD |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | oui | Asset de l'espace de cette clé, lu dans asset_search. |
| `tab` | `string` | non | Onglet à montrer en premier. Dans le studio 3D : mesh, texture, face ou export. |
| `version` | `integer` | non | Version à ouvrir. Absent : la plus récente. |
| `state` | `object` | non | Vue et réglages à montrer, nommés comme dans l'adresse du studio. Exemple : {"light": "sunset"}. |
| `state.*` | `string \| number \| boolean` | non |  |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `job` | `object` | oui |  |
| `job.id` | `string` | oui | À passer dans job_id. |
| `job.kind` | `"generation" \| "import" \| "studio"` | oui |  |
| `job.status` | `"queued" \| "running" \| "waiting_user" \| "succeeded" \| "failed" \| "cancelled"` | oui |  |
| `job.progress` | `number \| null` | oui | Pourcentage. |
| `job.title` | `string \| null` | non |  |
| `job.cost` | `number \| null` | non | Coût en crédits. Null quand le compte ne voit pas de coût. |
| `job.charged` | `number \| null` | non | Crédits réellement débités. Un échec ne débite rien. |
| `job.poll_after_s` | `number \| null` | non | Secondes à attendre avant job_get. Null quand le travail est fini. |
| `job.result` | `object \| null` | non |  |
| `job.result.assets` | `object[]` | oui |  |
| `job.result.assets[].asset_id` | `string` | oui |  |
| `job.result.assets[].version` | `integer \| null` | non | Numéro de version. |
| `job.result.assets[].name` | `string` | oui |  |
| `job.result.assets[].category` | `string` | oui | 3d, texture, sky, hud, animation… |
| `job.result.assets[].studio_url` | `string \| null` | non | Page du studio de cet asset. |
| `job.result.assets[].proposal` | `boolean` | non | Vrai pour une image générée qui n'est pas encore gardée. |
| `job.result.values` | `object` | non | Ce qui a été fait quand aucun asset n'est créé : assets est alors vide. Exemple : un thème de HUD. |
| `job.error` | `object \| null` | non |  |
| `job.error.code` | `string` | oui | Code stable. |
| `job.error.message` | `string` | oui |  |
| `job.error.how_to_fix` | `string` | oui | Ce qu'il faut faire avant de rappeler. |
| `job.error.url` | `string \| null` | non | Page à donner à l'utilisateur. |
| `job.error.fields` | `object \| null` | non | Messages par chemin de l'argument fautif. |
| `job.error.fields.*` | `string[]` | non |  |
| `job.error.retry_after_s` | `number \| null` | non | Secondes à attendre avant de rappeler. |
| `job.studio_url` | `string \| null` | non |  |
| `job.next` | `object \| null` | non | L'appel suivant, prêt à envoyer. |
| `job.next.tool` | `string` | oui |  |
| `job.next.args` | `object` | oui |  |
| `url` | `string` | non | Page à ouvrir, pour un travail de type studio. |
| `opened` | `"link" \| "window"` | non | window : la page est déjà à l'écran de l'utilisateur. link : lui donner url ; dans le paquet local, un avertissement dit pourquoi. |
| `expires_at` | `string` | non | Quand url cesse de marcher (ISO 8601). |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui | Code stable. |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui | Ce qu'il faut faire. |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `asset.not_found` | Cet asset n'existe pas dans l'espace de cette clé. Lire son asset_id avec asset_search, puis rappeler. |
| `asset.version_not_found` | Cette version n'existe pas, ou n'est plus publiée. Lire les versions avec asset_get, ou un community_id actuel avec asset_search. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans la page Compte de https://gripforge.ai. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Ce service n'est pas disponible pour le moment et rien n'a été débité. Le dire à l'utilisateur et réessayer plus tard. |

## Exemples

### Laisser l'utilisateur peindre un modèle

Appel :

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "tab": "texture"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "studio",
    "status": "waiting_user",
    "progress": null
  },
  "url": "$any",
  "opened": "link",
  "expires_at": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Paquet local : une fenêtre s'ouvre sur le poste

Appel :

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "tab": "mesh"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "studio",
    "status": "waiting_user",
    "progress": null
  },
  "url": "$any",
  "opened": "window",
  "expires_at": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Paquet local : aucune fenêtre ne s'ouvre, le lien est donné

Appel :

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "tab": "face"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "studio",
    "status": "waiting_user",
    "progress": null
  },
  "url": "$any",
  "opened": "link",
  "expires_at": "$any",
  "warnings": [
    {
      "code": "studio.window_off",
      "message": "The studio window is turned off on this computer.",
      "how_to_fix": "Give \"url\" to the user."
    }
  ]
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
