# generation_quote

[Référence des outils](README.md) / [Créer](create.md)

**Chiffrer une génération**

Coût d'une génération avant de la lancer, et si le compte peut payer. Rien n'est lancé ni débité. Montrer le résultat à l'utilisateur, obtenir son accord, puis appeler generation_start avec les mêmes params et le max_cost donné ici.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `read` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Lit seulement |
| Depuis la version | 1.0.0 |
| Page du site | Créer un modèle 3D, Créer une texture ou un ciel, Créer une animation, Créer un HUD |
| Besoin auquel il répond | Connaître le coût d'une génération avant de la lancer. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `generator` | `string` | oui | Identifiant du générateur, lu dans generator_list. Exemple : model3d.generate. |
| `params` | `object` | oui | Paramètres de ce générateur. Leur schéma vient de generator_get. |

## Résultat

Ce qui est marqué **Prévu** n'est pas encore rendu.

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `quote` | `object` | oui |  |
| `quote.mode` | `"credits" \| "subscriber"` | oui | Comment le compte paie. |
| `quote.cost` | `number \| null` | oui | Coût en crédits. Null quand le compte ne voit pas de coût. |
| `quote.lines` | `object[] \| null` | non | Détail du coût. |
| `quote.lines[].key` | `string` | oui | Identifiant de la ligne, pas un texte pour l'utilisateur. |
| `quote.lines[].credits` | `number` | oui |  |
| `quote.can_pay` | `boolean` | oui |  |
| `quote.reason` | `string \| null` | non | Pourquoi le compte ne peut pas payer. |
| `quote.balance_after` | `number \| null` | non | Crédits restants ensuite. |
| `quote.usage_percent` | `number \| null` | non | Part de l'abonnement déjà utilisée. |
| `quote.max_cost` | `number` | oui | Valeur à passer à l'outil qui dépense. |
| `quote.payment` | `object \| null` | oui | **Prévu.** Ce qui paierait, jamais partagé entre deux sources. Null si c'est gratuit. |
| `quote.payment.source` | `"subscription" \| "pack" \| "credits" \| null` | oui | **Prévu.** subscription : usage de la semaine, ou créations du mois si units en a. pack : créations achetées une fois. Null : rien ne peut payer. |
| `quote.payment.included` | `boolean` | oui | **Prévu.** Gratuit : premier squelette d'un modèle déjà payé par une création incluse. |
| `quote.payment.units` | `object` | oui | **Prévu.** Créations incluses qu'elle prend, par type. S'il y en a ici, aucun crédit n'est débité. |
| `quote.payment.units.*` | `integer` | non | **Prévu.** |
| `quote.payment.units_left` | `object` | oui | **Prévu.** Créations de ce type restantes ensuite. |
| `quote.payment.units_left.*` | `integer` | non | **Prévu.** |
| `quote.payment.out_of_pack` | `string[]` | oui | **Prévu.** Options demandées qui empêchent une création incluse de payer. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `generation.unknown_option` | Ce générateur n'existe pas. Lire les identifiants avec generator_list. |
| `generation.invalid_params` | Corriger les paramètres listés dans « fields », chacun par son chemin (exemple : /params/type). generator_get donne le schéma exact de ce générateur. |
| `generation.option_inactive` | Ce générateur n'est pas disponible pour le moment. En choisir un autre avec generator_list. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |

## Exemples

### Un modèle 3D depuis une image

Appel :

```json
{
  "name": "generation_quote",
  "arguments": {
    "generator": "model3d.generate",
    "params": {
      "image": "$fixture.concept",
      "type": "object",
      "profil": "standard"
    }
  }
}
```

Résultat :

```json
{
  "quote": {
    "mode": "credits",
    "cost": 10,
    "lines": "$any",
    "can_pay": true,
    "reason": null,
    "balance_after": "$any",
    "usage_percent": null,
    "max_cost": 10
  },
  "warnings": "$any"
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Un traitement gratuit

Appel :

```json
{
  "name": "generation_quote",
  "arguments": {
    "generator": "model3d.etalon",
    "params": {
      "assetId": "$fixture.asset3d"
    }
  }
}
```

Résultat :

```json
{
  "quote": {
    "mode": "credits",
    "cost": 0,
    "lines": [],
    "can_pay": true,
    "reason": null,
    "balance_after": "$any",
    "usage_percent": null,
    "max_cost": 0
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

## Exemples prévus

Ce qui est marqué **Prévu** n'est pas encore rendu.

### Payé par un modèle acheté dans un pack

Appel :

```json
{
  "name": "generation_quote",
  "arguments": {
    "generator": "model3d.generate",
    "params": {
      "image": "$fixture.concept",
      "type": "object",
      "profil": "standard"
    }
  }
}
```

Résultat :

```json
{
  "quote": {
    "mode": "credits",
    "cost": 10,
    "lines": "$any",
    "can_pay": true,
    "reason": null,
    "balance_after": "$any",
    "usage_percent": null,
    "max_cost": 10,
    "payment": {
      "source": "pack",
      "included": false,
      "units": {
        "models": 1
      },
      "units_left": {
        "models": 4
      },
      "out_of_pack": []
    }
  },
  "warnings": "$any"
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Un abonné : l'usage de la semaine paie

Appel :

```json
{
  "name": "generation_quote",
  "arguments": {
    "generator": "model3d.generate",
    "params": {
      "image": "$fixture.concept",
      "type": "object",
      "profil": "standard"
    }
  }
}
```

Résultat :

```json
{
  "quote": {
    "mode": "subscriber",
    "cost": null,
    "lines": null,
    "can_pay": true,
    "reason": null,
    "balance_after": null,
    "usage_percent": 40,
    "max_cost": 0,
    "payment": {
      "source": "subscription",
      "included": false,
      "units": {},
      "units_left": {},
      "out_of_pack": []
    }
  },
  "warnings": "$any"
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Une option que le pack ne couvre pas : les crédits paient

Appel :

```json
{
  "name": "generation_quote",
  "arguments": {
    "generator": "model3d.generate",
    "params": {
      "image": "$fixture.concept",
      "type": "object",
      "profil": "standard",
      "options": [
        "finesse=ultra"
      ]
    }
  }
}
```

Résultat :

```json
{
  "quote": {
    "mode": "credits",
    "cost": 13,
    "lines": "$any",
    "can_pay": true,
    "reason": null,
    "balance_after": "$any",
    "usage_percent": null,
    "max_cost": 13,
    "payment": {
      "source": "credits",
      "included": false,
      "units": {},
      "units_left": {},
      "out_of_pack": [
        "finesse=ultra"
      ]
    }
  },
  "warnings": "$any"
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
