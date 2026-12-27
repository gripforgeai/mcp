# generator_get

[Référence des outils](README.md) / [Créer](create.md)

**Lire un générateur**

Paramètres exacts d'un générateur, en JSON Schema : valeurs, défauts, limites et règles entre eux. Aussi ce que le site conseille pour chaque type. À lire avant generation_start : ne jamais deviner un paramètre.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `read` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Lit seulement |
| Depuis la version | 1.0.0 |
| Page du site | Créer un modèle 3D, Créer une texture ou un ciel, Créer une animation, Créer un HUD |
| Besoin auquel il répond | Lancer une génération et la suivre. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `generator` | `string` | oui | Identifiant du générateur, lu dans generator_list. Exemple : model3d.generate. |
| `response_format` | `"concise" \| "detailed"` | non | detailed ajoute des exemples du site. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `generator` | `object` | oui |  |
| `generator.generator` | `string` | oui |  |
| `generator.title` | `string` | oui | Nom pour l'utilisateur, dans la langue de la requête. |
| `generator.studio` | `string \| null` | oui | Studio auquel ce générateur appartient. Exemple : 3d, texture, animation, hud. |
| `generator.needs_asset` | `boolean` | oui | true : il ne peut pas démarrer sans un asset de l'utilisateur, ou une image. Un asset facultatif ne compte pas. |
| `generator.result` | `"new_asset" \| "new_version" \| "values"` | oui | new_version : une nouvelle version de l'asset donné. values : seulement des valeurs, aucun asset créé. Exemple : les couleurs d'un thème de HUD. |
| `generator.from_cost` | `number \| null` | oui | Coût avec les paramètres par défaut, en crédits. Null quand le compte ne voit pas de coût. |
| `generator.duration_s` | `number \| null` | oui | Durée estimée. Null quand elle est inconnue. |
| `generator.use` | `string` | non | Une phrase : à quoi il sert et sur quoi il marche, dans la langue de la requête. |
| `generator.param_names` | `string[]` | non | Seulement dans generator_list, avec detailed. |
| `params_schema` | `object` | oui | JSON Schema de params : noms, valeurs, défauts, limites. Peu ont une description. Une image se donne par son asset_id. |
| `rules` | `string[]` | oui | Ce que le schéma ne peut pas dire : une phrase par règle, qui commence par le nom du paramètre. |
| `recommended` | `object[]` | oui | Réglages que la page du site choisit seule. |
| `recommended[].when` | `object` | oui | Valeurs de params pour lesquelles il vaut. Une liste : l'une d'elles. Vide : toujours. |
| `recommended[].params` | `object` | oui |  |
| `examples` | `object[]` | non |  |
| `examples[].name` | `string` | oui |  |
| `examples[].asset_id` | `string \| null` | non | Image de l'exemple. |
| `examples[].thumbnail_url` | `string \| null` | non |  |
| `examples[].params` | `object` | oui |  |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `generation.unknown_option` | Ce générateur n'existe pas. Lire les identifiants avec generator_list. |
| `generation.option_inactive` | Ce générateur n'est pas disponible pour le moment. En choisir un autre avec generator_list. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |

## Exemples

### Mettre un modèle au format jeu

Appel :

```json
{
  "name": "generator_get",
  "arguments": {
    "generator": "model3d.etalon"
  }
}
```

Résultat :

```json
{
  "generator": {
    "generator": "model3d.etalon",
    "title": "$any",
    "studio": "3d",
    "needs_asset": true,
    "result": "new_version",
    "from_cost": 0,
    "duration_s": null
  },
  "params_schema": "$any",
  "rules": "$any",
  "recommended": [],
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Créer un modèle 3D, avec des exemples

Appel :

```json
{
  "name": "generator_get",
  "arguments": {
    "generator": "model3d.generate",
    "response_format": "detailed"
  }
}
```

Résultat :

```json
{
  "generator": {
    "generator": "model3d.generate",
    "title": "$any",
    "studio": "3d",
    "needs_asset": true,
    "result": "new_asset",
    "from_cost": 10,
    "duration_s": 600
  },
  "params_schema": "$any",
  "rules": "$any",
  "recommended": "$any",
  "examples": [],
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Thème de HUD depuis une phrase : des valeurs, aucun asset

Appel :

```json
{
  "name": "generator_get",
  "arguments": {
    "generator": "hud.theme"
  }
}
```

Résultat :

```json
{
  "generator": {
    "generator": "hud.theme",
    "title": "$any",
    "studio": "hud",
    "needs_asset": false,
    "result": "values",
    "from_cost": 1,
    "duration_s": 25
  },
  "params_schema": "$any",
  "rules": "$any",
  "recommended": [],
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.
