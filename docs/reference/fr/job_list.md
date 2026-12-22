# job_list

[Référence des outils](README.md) / [Générations](jobs.md)

**Lister les travaux**

> **Prévu.** Cet outil n'est pas encore disponible.

Travaux de l'espace, les plus récents en premier : générations, imports et sessions de studio, en cours ou terminés. Sert à retrouver un job_id, ou à voir ce qui tourne encore.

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
| `jobs[].progress` | `number \| null` | oui | Pourcentage. |
| `jobs[].title` | `string \| null` | non |  |
| `jobs[].cost` | `number \| null` | non | Coût en crédits. Null quand le compte ne voit pas de coût. |
| `jobs[].charged` | `number \| null` | non | Crédits réellement débités. Un échec ne débite rien. |
| `jobs[].poll_after_s` | `number \| null` | non | Secondes à attendre avant job_get. Null quand le travail est fini. |
| `jobs[].result` | `object \| null` | non |  |
| `jobs[].result.assets` | `object[]` | oui |  |
| `jobs[].result.assets[].asset_id` | `string` | oui |  |
| `jobs[].result.assets[].version` | `integer \| null` | non | Numéro de version. |
| `jobs[].result.assets[].name` | `string` | oui |  |
| `jobs[].result.assets[].category` | `string` | oui | 3d, texture, sky, hud, animation… |
| `jobs[].result.assets[].studio_url` | `string \| null` | non | Page du studio de cet asset. |
| `jobs[].result.assets[].proposal` | `boolean` | non | Vrai pour une image générée qui n'est pas encore gardée. |
| `jobs[].result.values` | `object` | non | Ce qui a été fait quand aucun asset n'est créé : assets est alors vide. Exemple : un thème de HUD. |
| `jobs[].error` | `object \| null` | non |  |
| `jobs[].error.code` | `string` | oui | Code stable. |
| `jobs[].error.message` | `string` | oui |  |
| `jobs[].error.how_to_fix` | `string` | oui | Ce qu'il faut faire avant de rappeler. |
| `jobs[].error.url` | `string \| null` | non | Page à donner à l'utilisateur. |
| `jobs[].error.fields` | `object \| null` | non | Messages par chemin de l'argument fautif. |
| `jobs[].error.fields.*` | `string[]` | non |  |
| `jobs[].error.retry_after_s` | `number \| null` | non | Secondes à attendre avant de rappeler. |
| `jobs[].studio_url` | `string \| null` | non |  |
| `jobs[].next` | `object \| null` | non | L'appel suivant, prêt à envoyer. |
| `jobs[].next.tool` | `string` | oui |  |
| `jobs[].next.args` | `object` | oui |  |
| `next_cursor` | `string \| null` | oui | À passer dans cursor pour lire la suite. Null sur la dernière page. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui | Code stable. |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui | Ce qu'il faut faire. |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans la page Compte de https://gripforge.ai. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Ce service n'est pas disponible pour le moment et rien n'a été débité. Le dire à l'utilisateur et réessayer plus tard. |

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
