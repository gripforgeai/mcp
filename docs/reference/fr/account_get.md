# account_get

[Référence des outils](README.md) / [Espace](space.md)

**Lire le compte**

Compte, espace, crédits, usage de l'abonnement et stockage de la clé actuelle. À appeler en premier : dit ce que la clé permet, ce qui bloque le compte et où acheter des crédits.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `read` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Lit seulement |
| Depuis la version | 1.0.0 |
| Page du site | Accueil, Compte, Équipe, Consommation |
| Besoin auquel il répond | Lire le compte, son espace et ses crédits. |

## Arguments

Aucun.

## Résultat

Ce qui est marqué **Prévu** n'est pas encore rendu.

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `account` | `object` | oui |  |
| `account.email` | `string` | oui |  |
| `key` | `object` | oui |  |
| `key.scopes` | `("read" \| "write" \| "spend" \| "publish")[]` | oui | Ce que cette clé permet. |
| `workspace` | `object` | oui | L'espace de la clé. Tous les outils y travaillent. |
| `workspace.workspace_id` | `string` | oui |  |
| `workspace.name` | `string` | oui |  |
| `other_workspaces` | `object[]` | oui | Autres espaces du compte. Chacun demande sa propre clé. |
| `other_workspaces[].workspace_id` | `string` | oui |  |
| `other_workspaces[].name` | `string` | oui |  |
| `credits` | `object` | oui |  |
| `credits.mode` | `"credits" \| "subscriber"` | oui | Comment le compte paie. |
| `credits.balance` | `number \| null` | oui | Crédits achetés restants. Null quand le compte ne les montre pas. |
| `credits.usage_percent` | `number \| null` | oui | Part de l'abonnement déjà utilisée. Null sans abonnement. |
| `credits.blocked_reason` | `"disk_quota_exceeded" \| "payment_overdue" \| "email_unverified" \| null` | oui | Pourquoi le compte ne peut que lire, le cas échéant. |
| `credits.buy_url` | `string` | oui | Page Consommation du compte, pour l'utilisateur : elle mène aux offres et aux crédits. |
| `credits.spend_first` | `"quota" \| "included" \| "credits"` | oui | **Prévu.** Ce qui paie d'abord : quota, l'usage de la semaine de l'abonnement ; included, les créations ci-dessous ; credits, les crédits achetés. |
| `credits.week_ends_at` | `string \| null` | oui | **Prévu.** Quand usage_percent repart de 0 (ISO 8601). Null sans abonnement. |
| `credits.units` | `object[]` | oui | **Prévu.** Créations incluses restantes, par type. Vide : aucune. |
| `credits.units[].kind` | `string` | oui | **Prévu.** models, concepts (un par image), textures, animations, vfx, huds… |
| `credits.units[].month_left` | `integer` | oui | **Prévu.** Donnés par l'abonnement, jusqu'à month_ends_at. |
| `credits.units[].bought_left` | `integer` | oui | **Prévu.** Achetés une fois. Ils n'expirent pas. |
| `credits.month_ends_at` | `string \| null` | oui | **Prévu.** Jusqu'à quand month_left est utilisable (ISO 8601). |
| `disk` | `object` | oui |  |
| `disk.used_bytes` | `integer` | oui |  |
| `disk.quota_bytes` | `integer` | oui |  |
| `disk.percent` | `number` | oui |  |
| `disk.state` | `"ok" \| "warning" \| "full" \| "over"` | oui | over : envoyer et ajouter des fichiers est refusé. |
| `client` | `object \| null` | oui | Paquet local utilisé, d'après la version qu'il annonce. Null sans lui. |
| `client.version` | `string` | oui |  |
| `client.latest` | `string` | oui | Version la plus récente connue de GripForge, ou celle utilisée si elle est plus récente. |
| `client.outdated` | `boolean` | oui |  |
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

### Ce que permet cette clé, et avec quoi

Appel :

```json
{
  "name": "account_get",
  "arguments": {}
}
```

Résultat :

```json
{
  "account": {
    "email": "$any"
  },
  "key": {
    "scopes": [
      "read"
    ]
  },
  "workspace": {
    "workspace_id": "$any",
    "name": "$any"
  },
  "other_workspaces": [],
  "credits": {
    "mode": "credits",
    "balance": "$any",
    "usage_percent": null,
    "blocked_reason": null,
    "buy_url": "$any"
  },
  "disk": {
    "used_bytes": 0,
    "quota_bytes": "$any",
    "percent": 0,
    "state": "ok"
  },
  "client": null,
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

## Exemples prévus

Ce qui est marqué **Prévu** n'est pas encore rendu.

### Un abonné : un pourcentage, jamais un nombre de crédits

Appel :

```json
{
  "name": "account_get",
  "arguments": {}
}
```

Résultat :

```json
{
  "account": {
    "email": "$any"
  },
  "key": {
    "scopes": [
      "read"
    ]
  },
  "workspace": {
    "workspace_id": "$any",
    "name": "$any"
  },
  "other_workspaces": [],
  "credits": {
    "mode": "subscriber",
    "balance": null,
    "usage_percent": 40,
    "blocked_reason": null,
    "buy_url": "$any",
    "spend_first": "quota",
    "week_ends_at": "$any",
    "units": [
      {
        "kind": "models",
        "month_left": 9,
        "bought_left": 0
      },
      {
        "kind": "concepts",
        "month_left": 30,
        "bought_left": 0
      }
    ],
    "month_ends_at": "$any"
  },
  "disk": {
    "used_bytes": 0,
    "quota_bytes": "$any",
    "percent": 0,
    "state": "ok"
  },
  "client": null,
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Sans abonnement : des crédits et des créations achetées une fois

Appel :

```json
{
  "name": "account_get",
  "arguments": {}
}
```

Résultat :

```json
{
  "account": {
    "email": "$any"
  },
  "key": {
    "scopes": [
      "read"
    ]
  },
  "workspace": {
    "workspace_id": "$any",
    "name": "$any"
  },
  "other_workspaces": [],
  "credits": {
    "mode": "credits",
    "balance": 120,
    "usage_percent": null,
    "blocked_reason": null,
    "buy_url": "$any",
    "spend_first": "included",
    "week_ends_at": null,
    "units": [
      {
        "kind": "models",
        "month_left": 0,
        "bought_left": 5
      }
    ],
    "month_ends_at": null
  },
  "disk": {
    "used_bytes": 0,
    "quota_bytes": "$any",
    "percent": 0,
    "state": "ok"
  },
  "client": null,
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.
