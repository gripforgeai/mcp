# job_get

[Référence des outils](README.md) / [Générations](jobs.md)

**Lire un travail**

État d'un travail long : génération, import ou session de studio. Donne l'avancement, puis les assets créés ou les valeurs obtenues, ou l'erreur. Tant qu'il tourne, attendre poll_after_s secondes avant de le relire. waiting_user : l'utilisateur travaille encore dans un studio ; cancelled : fermé sans enregistrer. Après un échec, ne jamais relancer de soi-même : lire error.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `read` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Lit seulement |
| Depuis la version | 1.0.0 |
| Page du site | Générations en cours, Studio seul dans sa page |
| Besoin auquel il répond | Lancer une génération et la suivre. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `job_id` | `string` | oui | id du travail, rendu par l'outil qui l'a lancé ou par job_list. |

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
| `job.not_found` | Lire les identifiants actuels avec job_list, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |

## Exemples

### Une génération terminée

Appel :

```json
{
  "name": "job_get",
  "arguments": {
    "job_id": "$fixture.generation"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$fixture.generation",
    "kind": "generation",
    "status": "succeeded",
    "progress": 100,
    "title": "$any",
    "cost": "$any",
    "charged": "$any",
    "poll_after_s": null,
    "result": {
      "assets": [
        {
          "asset_id": "$any",
          "version": 1,
          "name": "$any",
          "category": "3d",
          "studio_url": "$any"
        }
      ]
    },
    "error": null,
    "studio_url": "$any",
    "next": null
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Un thème de HUD terminé : des valeurs, aucun asset

Appel :

```json
{
  "name": "job_get",
  "arguments": {
    "job_id": "$fixture.themeGeneration"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$fixture.themeGeneration",
    "kind": "generation",
    "status": "succeeded",
    "progress": 100,
    "title": "$any",
    "cost": "$any",
    "charged": "$any",
    "poll_after_s": null,
    "result": {
      "assets": [],
      "values": {
        "summary": "$any",
        "vars": "$any"
      }
    },
    "error": null,
    "studio_url": null,
    "next": null
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Les éléments trouvés dans une image de HUD

Appel :

```json
{
  "name": "job_get",
  "arguments": {
    "job_id": "$fixture.detectGeneration"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$fixture.detectGeneration",
    "kind": "generation",
    "status": "succeeded",
    "progress": 100,
    "title": "$any",
    "cost": "$any",
    "charged": "$any",
    "poll_after_s": null,
    "result": {
      "assets": [],
      "values": {
        "style": "$any",
        "palette": [
          "$any"
        ],
        "elements": [
          {
            "name": "$any",
            "kind": "health",
            "description": "$any",
            "zone": {
              "x": 0.03,
              "y": 0.05,
              "width": 0.24,
              "height": 0.08
            }
          }
        ]
      }
    },
    "error": null,
    "studio_url": null,
    "next": null
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Une génération en échec : rien de débité

Appel :

```json
{
  "name": "job_get",
  "arguments": {
    "job_id": "$fixture.failedGeneration"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$fixture.failedGeneration",
    "kind": "generation",
    "status": "failed",
    "progress": "$any",
    "title": "$any",
    "cost": "$any",
    "charged": 0,
    "poll_after_s": null,
    "result": null,
    "error": {
      "code": "job.failed",
      "message": "$any",
      "how_to_fix": "$any"
    },
    "studio_url": null,
    "next": null
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Un fichier qui n'a pas pu être converti

Appel :

```json
{
  "name": "job_get",
  "arguments": {
    "job_id": "$fixture.failedImport"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$fixture.failedImport",
    "kind": "import",
    "status": "failed",
    "progress": "$any",
    "title": "$any",
    "cost": "$any",
    "charged": 0,
    "poll_after_s": null,
    "result": "$any",
    "error": {
      "code": "asset.conversion_failed",
      "message": "$any",
      "how_to_fix": "$any"
    },
    "studio_url": null,
    "next": null
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
