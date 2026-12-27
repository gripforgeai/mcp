# project_save

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Créer ou modifier un projet de Mes assets**

> **Prévu.** Cet outil n'est pas encore disponible.

Crée un projet de « Mes assets », ou en modifie un : son nom, son thème, les assets qui y sont rangés. Pas un jeu. Un asset est dans un projet ou aucun : asset_ids les déplace, et moved dit où était chacun, pour les remettre. Avant de sortir des assets d'un projet, obtenir un oui clair de l'utilisateur : un pack ne se modifie plus si ses éléments ne sont plus tous dans son projet.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `write` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Page du site | Mes assets |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `project_id` | `string` | non | Projet à modifier, lu dans project_list. Absent : un nouveau projet, qui demande name. « none » : sort asset_ids de leurs projets, sans autre argument. |
| `name` | `string` | non | Nom du nouveau projet, ou nouveau nom. |
| `theme_asset_id` | `string \| null` | non | Thème de HUD de l'espace de cette clé, pour les aperçus des HUD du projet. null le retire. |
| `asset_ids` | `string[]` | non | Assets de l'espace de cette clé à ranger dans le projet. Tous sont vérifiés avant toute écriture. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `project` | `object \| null` | oui | Le projet tel qu'il est maintenant. Null avec project_id none. |
| `project.project_id` | `string` | oui |  |
| `project.name` | `string` | oui |  |
| `project.theme_asset_id` | `string \| null` | oui | Thème de HUD des aperçus des HUD du projet. Null : aucun, ou celui d'un autre espace. |
| `moved` | `object[]` | oui | Où étaient les assets déplacés, une entrée par endroit : rappeler avec chacune pour les remettre. Vide si aucun n'a bougé. |
| `moved[].from_project_id` | `string \| null` | oui | Null : ils n'étaient dans aucun projet. |
| `moved[].asset_ids` | `string[]` | oui |  |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `asset.not_found` | Cet asset n'existe pas dans l'espace de cette clé. Lire son asset_id avec asset_search, puis rappeler. |
| `asset.asset_project_not_found` | Ce projet n'existe pas dans l'espace de cette clé. Lire son project_id avec project_list, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack, projet ou équipe changés, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list, member_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Créer un projet et y ranger deux assets

Appel :

```json
{
  "name": "project_save",
  "arguments": {
    "name": "Castle",
    "asset_ids": [
      "$fixture.asset3d",
      "$fixture.texture"
    ]
  }
}
```

Résultat :

```json
{
  "project": {
    "project_id": "$any",
    "name": "Castle",
    "theme_asset_id": null
  },
  "moved": [
    {
      "from_project_id": null,
      "asset_ids": [
        "$fixture.asset3d",
        "$fixture.texture"
      ]
    }
  ],
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Renommer un projet

Appel :

```json
{
  "name": "project_save",
  "arguments": {
    "project_id": "$fixture.project",
    "name": "Castle, winter"
  }
}
```

Résultat :

```json
{
  "project": {
    "project_id": "$fixture.project",
    "name": "Castle, winter",
    "theme_asset_id": "$any"
  },
  "moved": [],
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Choisir le thème des aperçus des HUD d'un projet

Appel :

```json
{
  "name": "project_save",
  "arguments": {
    "project_id": "$fixture.project",
    "theme_asset_id": "$fixture.theme"
  }
}
```

Résultat :

```json
{
  "project": {
    "project_id": "$fixture.project",
    "name": "$any",
    "theme_asset_id": "$fixture.theme"
  },
  "moved": [],
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Ranger un asset dans un projet

Appel :

```json
{
  "name": "project_save",
  "arguments": {
    "project_id": "$fixture.project",
    "asset_ids": [
      "$fixture.asset3d"
    ]
  }
}
```

Résultat :

```json
{
  "project": {
    "project_id": "$fixture.project",
    "name": "$any",
    "theme_asset_id": "$any"
  },
  "moved": [
    {
      "from_project_id": null,
      "asset_ids": [
        "$fixture.asset3d"
      ]
    }
  ],
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Sortir un asset de son projet, une fois que l'utilisateur a dit oui

Appel :

```json
{
  "name": "project_save",
  "arguments": {
    "project_id": "none",
    "asset_ids": [
      "$fixture.asset3d"
    ]
  }
}
```

Résultat :

```json
{
  "project": null,
  "moved": [
    {
      "from_project_id": "$fixture.project",
      "asset_ids": [
        "$fixture.asset3d"
      ]
    }
  ],
  "warnings": "$any"
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Sortir l'élément d'un pack du projet du pack, une fois que l'utilisateur a dit oui : le pack est bloqué

Appel :

```json
{
  "name": "project_save",
  "arguments": {
    "project_id": "none",
    "asset_ids": [
      "$fixture.packItem"
    ]
  }
}
```

Résultat :

```json
{
  "project": null,
  "moved": [
    {
      "from_project_id": "$fixture.project",
      "asset_ids": [
        "$fixture.packItem"
      ]
    }
  ],
  "warnings": [
    {
      "code": "asset.pack_blocked",
      "message": "$any",
      "how_to_fix": "$any"
    }
  ]
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
