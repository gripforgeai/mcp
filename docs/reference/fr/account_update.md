# account_update

[Référence des outils](README.md) / [Espace](space.md)

**Choisir ce qui paie d'abord**

> **Prévu.** Cet outil n'est pas encore disponible.

Changer ce qui paie d'abord une génération (usage de l'abonnement, créations incluses ou crédits), ou la part de l'usage de la semaine à partir de laquelle un avertissement est donné. Seulement quand l'utilisateur le demande explicitement ; jamais pour contourner une réserve vide. Vaut pour tout le compte. Une génération déjà lancée garde son réglage. Rien n'est acheté ni débité.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `spend` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Même effet qu'une fois |
| Depuis la version | 1.0.0 |
| Page du site | Consommation |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `spend_first` | `"quota" \| "included" \| "credits"` | non | Ordre. quota : usage de la semaine, créations incluses, crédits. included : créations, usage, crédits. credits : crédits, usage, créations. |
| `alert_percent` | `integer` | non | Part de l'usage de la semaine, en pourcentage, à partir de laquelle les réponses préviennent que la limite approche. 80 par défaut. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `spend_first` | `"quota" \| "included" \| "credits"` | oui | L'ordre désormais en place. account_get donne ce qui reste. |
| `alert_percent` | `integer` | oui | Le seuil d'avertissement désormais en place. |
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
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack, projet ou équipe changés, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list, member_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### L'utilisateur a demandé que les créations incluses paient d'abord

Appel :

```json
{
  "name": "account_update",
  "arguments": {
    "spend_first": "included"
  }
}
```

Résultat :

```json
{
  "spend_first": "included",
  "alert_percent": 80,
  "warnings": []
}
```

### L'utilisateur a demandé à être prévenu dès 60 % de l'usage de la semaine

Appel :

```json
{
  "name": "account_update",
  "arguments": {
    "alert_percent": 60
  }
}
```

Résultat :

```json
{
  "spend_first": "quota",
  "alert_percent": 60,
  "warnings": []
}
```
