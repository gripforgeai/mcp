# generator_list

[Référence des outils](README.md) / [Créer](create.md)

**Lister ce qui peut être généré**

À lire avant de dire « impossible ». Nouvel asset : modèle 3D, texture, ciel, animation, image, HUD, effet visuel. Nouvelle version d'un asset : squelette, taille réelle et sens, retouche par une phrase, LOD, finition, prise d'arme, visage. Ni son ni jeu. Pages : suivre next_cursor. Avec asset_id : ce qui vaut pour cet asset. Puis generator_get. Recette : doc_get mcp/guides/generate.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `read` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Lit seulement |
| Depuis la version | 1.0.0 |
| Page du site | Créer un modèle 3D, Créer une texture ou un ciel, Créer une animation, Créer un HUD, Studio Modèle 3D, Studio Texture et ciel |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | non | Seulement les générateurs qui peuvent partir de cet asset. |
| `studio` | `string` | non | Seulement les générateurs de ce studio. Exemple : 3d, texture, animation, hud. |
| `response_format` | `"concise" \| "detailed"` | non | detailed ajoute les noms des paramètres. |
| `cursor` | `string` | non | next_cursor de la page précédente. À omettre pour la première. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `generators` | `object[]` | oui |  |
| `generators[].generator` | `string` | oui |  |
| `generators[].title` | `string` | oui | Nom pour l'utilisateur, dans la langue de la requête. |
| `generators[].studio` | `string \| null` | oui | Studio auquel ce générateur appartient. Exemple : 3d, texture, animation, hud. |
| `generators[].needs_asset` | `boolean` | oui | true : il ne peut pas démarrer sans un asset de l'utilisateur, ou une image. Un asset facultatif ne compte pas. |
| `generators[].result` | `"new_asset" \| "new_version" \| "values"` | oui | new_version : une nouvelle version de l'asset donné. values : seulement des valeurs, aucun asset créé. Exemple : les couleurs d'un thème de HUD. |
| `generators[].from_cost` | `number \| null` | oui | Coût avec les paramètres par défaut, en crédits. Null quand le compte ne voit pas de coût. |
| `generators[].duration_s` | `number \| null` | oui | Durée estimée. Null quand elle est inconnue. |
| `generators[].use` | `string` | non | Une phrase : à quoi il sert et sur quoi il marche, dans la langue de la requête. |
| `generators[].param_names` | `string[]` | non | Seulement dans generator_list, avec detailed. |
| `next_cursor` | `string \| null` | oui | À passer dans cursor pour lire la suite. Null sur la dernière page. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `asset.not_found` | Cet asset n'existe pas dans l'espace de cette clé. Lire son asset_id avec asset_search, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |

## Exemples

### Ce que le studio Animation sait générer

Appel :

```json
{
  "name": "generator_list",
  "arguments": {
    "studio": "animation"
  }
}
```

Résultat :

```json
{
  "generators": [
    {
      "generator": "animation.generate",
      "title": "$any",
      "studio": "animation",
      "needs_asset": false,
      "result": "new_asset",
      "from_cost": 3,
      "duration_s": 90
    }
  ],
  "next_cursor": null,
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Ce qui s'applique à une texture

Appel :

```json
{
  "name": "generator_list",
  "arguments": {
    "asset_id": "$fixture.texture"
  }
}
```

Résultat :

```json
{
  "generators": [
    {
      "generator": "texture.maps",
      "title": "$any",
      "studio": "texture",
      "needs_asset": true,
      "result": "new_version",
      "from_cost": "$any",
      "duration_s": 15
    },
    {
      "generator": "texture.edit",
      "title": "$any",
      "studio": "texture",
      "needs_asset": true,
      "result": "new_version",
      "from_cost": "$any",
      "duration_s": 60
    }
  ],
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Ce que le studio HUD sait générer, assets ou valeurs

Appel :

```json
{
  "name": "generator_list",
  "arguments": {
    "studio": "hud"
  }
}
```

Résultat :

```json
{
  "generators": [
    {
      "generator": "hud.concept",
      "title": "$any",
      "studio": "hud",
      "needs_asset": false,
      "result": "new_asset",
      "from_cost": 2,
      "duration_s": 60
    },
    {
      "generator": "hud.detect",
      "title": "$any",
      "studio": "hud",
      "needs_asset": true,
      "result": "values",
      "from_cost": 1,
      "duration_s": 20
    },
    {
      "generator": "hud.generate",
      "title": "$any",
      "studio": "hud",
      "needs_asset": true,
      "result": "new_asset",
      "from_cost": 4,
      "duration_s": 120
    },
    {
      "generator": "hud.edit",
      "title": "$any",
      "studio": "hud",
      "needs_asset": true,
      "result": "new_version",
      "from_cost": 2,
      "duration_s": 90
    },
    {
      "generator": "hud.theme",
      "title": "$any",
      "studio": "hud",
      "needs_asset": false,
      "result": "values",
      "from_cost": 1,
      "duration_s": 25
    }
  ],
  "next_cursor": null,
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.
