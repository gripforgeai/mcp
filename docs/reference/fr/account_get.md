# account_get

[Référence des outils](README.md) / [Espace](space.md)

**Lire le compte**

> **Prévu.** Cet outil n'est pas encore disponible.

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
| `credits.buy_url` | `string` | oui | Page d'achat de crédits, pour l'utilisateur. |
| `disk` | `object` | oui |  |
| `disk.used_bytes` | `integer` | oui |  |
| `disk.quota_bytes` | `integer` | oui |  |
| `disk.percent` | `number` | oui |  |
| `disk.state` | `"ok" \| "warning" \| "full" \| "over"` | oui | over : envoyer et ajouter des fichiers est refusé. |
| `client` | `object \| null` | oui | Paquet local utilisé. Null sans lui. |
| `client.version` | `string` | oui |  |
| `client.latest` | `string` | oui |  |
| `client.outdated` | `boolean` | oui |  |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui | Code stable. |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui | Ce qu'il faut faire. |

## Erreurs

| Code | Que faire |
| --- | --- |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans la page Compte de https://gripforge.ai. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Ce service n'est pas disponible pour le moment et rien n'a été débité. Le dire à l'utilisateur et réessayer plus tard. |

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
