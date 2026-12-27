# job_list

[Référence des outils](README.md) / [Générations](jobs.md)

**Lister les travaux**

Travaux du compte de cette clé, dans son espace, les plus récents en premier : générations, imports et sessions de studio. Retrouve un job_id. Les générations restent listées. Un import n'est listé à coup sûr que pendant la conversion et 15 minutes après : ensuite, ou si rien n'était à convertir, trouver son asset avec asset_search. Les sessions de studio sont gardées environ 90 jours.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `read` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Lit seulement |
| Depuis la version | 1.0.0 |
| Page du site | Générations en cours, Historique des générations |
| Besoin auquel il répond | Lancer une génération et la suivre. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `state` | `"active" \| "finished"` | non | active : en file, en cours ou en attente de l'utilisateur. Absent : tous. |
| `kind` | `"generation" \| "import" \| "studio"` | non | Seulement ce type de travail. |
| `cursor` | `string` | non | next_cursor de la page précédente. À omettre pour la première. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `jobs` | `object[]` | oui |  |
| `jobs[].id` | `string` | oui | À passer dans job_id. |
| `jobs[].kind` | `"generation" \| "import" \| "studio"` | oui |  |
| `jobs[].status` | `"queued" \| "running" \| "waiting_user" \| "succeeded" \| "failed" \| "cancelled"` | oui |  |
| `jobs[].progress` | `number \| null` | oui |  |
| `jobs[].title` | `string \| null` | non | Nom pour l'utilisateur, dans la langue de la requête. |
| `jobs[].cost` | `number \| null` | non | Coût en crédits. Null quand le compte ne voit pas de coût. |
| `jobs[].charged` | `number \| null` | non | Crédits réellement débités. Un échec ne débite rien. |
| `jobs[].poll_after_s` | `number \| null` | non | Secondes à attendre avant job_get. Null quand le travail est fini. |
| `jobs[].created_at` | `string` | non | Quand il a été demandé : ISO 8601, UTC. Pour retrouver le travail d'hier. |
| `jobs[].result` | `object \| null` | non |  |
| `jobs[].result.assets` | `object[]` | oui |  |
| `jobs[].result.assets[].asset_id` | `string` | oui |  |
| `jobs[].result.assets[].version` | `integer \| null` | non |  |
| `jobs[].result.assets[].name` | `string` | oui |  |
| `jobs[].result.assets[].category` | `string` | oui | 3d, texture, sky, hud, animation… |
| `jobs[].result.assets[].studio_url` | `string \| null` | non |  |
| `jobs[].result.assets[].proposal` | `boolean` | non | Vrai pour une image générée qui n'est pas encore gardée. |
| `jobs[].result.values` | `object` | non | Ce qui a été fait ou trouvé à la place d'un asset, ou montré par l'utilisateur. Exemple : un thème de HUD, les conseils d'une analyse, un endroit montré. |
| `jobs[].error` | `object \| null` | non |  |
| `jobs[].error.code` | `string` | oui |  |
| `jobs[].error.message` | `string` | oui |  |
| `jobs[].error.how_to_fix` | `string` | oui |  |
| `jobs[].error.url` | `string \| null` | non | Page à donner à l'utilisateur. |
| `jobs[].error.fields` | `object \| null` | non | Messages par chemin de l'argument fautif. Exemple de chemin : /params/type. |
| `jobs[].error.fields.*` | `string[]` | non |  |
| `jobs[].error.retry_after_s` | `number \| null` | non | Secondes à attendre avant de rappeler. |
| `jobs[].studio_url` | `string \| null` | non |  |
| `jobs[].next` | `object \| null` | non | L'appel suivant, prêt à envoyer. |
| `jobs[].next.tool` | `string` | oui |  |
| `jobs[].next.args` | `object` | oui |  |
| `next_cursor` | `string \| null` | oui | À passer dans cursor pour lire la suite. Null sur la dernière page. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |

## Exemples

### Générations terminées

Appel :

```json
{
  "name": "job_list",
  "arguments": {
    "state": "finished",
    "kind": "generation"
  }
}
```

Résultat :

```json
{
  "jobs": [
    {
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
    }
  ],
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Ce qui tourne

Appel :

```json
{
  "name": "job_list",
  "arguments": {
    "state": "active"
  }
}
```

Résultat :

```json
{
  "jobs": [],
  "next_cursor": null,
  "warnings": []
}
```
