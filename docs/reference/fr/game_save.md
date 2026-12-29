# game_save

[Référence des outils](README.md) / [Jeu (utilisateurs avancés)](game.md)

**Créer ou modifier un jeu**

> **Prévu.** Cet outil n'est pas encore disponible.

Crée un jeu sur GripForge, le renomme, le met à la corbeille ou l'en sort, accepte une branche proposée par GripForge, revient à une version. Avant trash, accept et roll_back : montrer ce qui change et obtenir un oui clair de l'utilisateur. Rien n'est perdu : chacun ajoute une version, et la corbeille garde 30 jours.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `write` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Besoin auquel il répond | Garder un jeu sur GripForge : le nommer, revenir à une version, accepter une modification, le prendre sur un poste et le renvoyer. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `command` | `"create" \| "rename" \| "trash" \| "restore" \| "accept" \| "roll_back"` | oui | Quoi faire. restore le sort de la corbeille. |
| `game_id` | `string` | non | Lu dans game_list. Tout sauf create. |
| `name` | `string` | non | create, rename. |
| `branch` | `string` | non | accept : la branche à fusionner dans le jeu. |
| `version_id` | `string` | non | roll_back : lu dans game_list. |
| `base` | `string` | non | Nécessaire à accept et roll_back : head du jeu vu par l'utilisateur. Changé depuis : refusé. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `game` | `object` | oui |  |
| `game.game_id` | `string` | oui |  |
| `game.name` | `string` | oui |  |
| `game.head` | `string \| null` | oui | Dernier commit de main : le jeu tel qu'il est maintenant. Null : vide. |
| `game.size_bytes` | `integer` | oui |  |
| `game.updated_at` | `string` | oui |  |
| `game.trashed_at` | `string \| null` | oui |  |
| `game.url` | `string \| null` | oui |  |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `game_project.not_found` | Aucun jeu n'a ce game_id dans l'espace de cette clé. Lire game_list, aussi avec trashed, et demander à l'utilisateur lequel il veut. |
| `game_project.trashed` | Ce jeu est à la corbeille. Demander à l'utilisateur s'il faut l'en sortir : game_save, commande restore. |
| `revision_stale` | Le jeu a changé depuis que l'utilisateur l'a vu. Le relire avec game_list, montrer ce qui est nouveau, et redemander avant de rappeler avec son nouveau head. |
| `game_project.branch_not_found` | Cette branche n'est pas dans le jeu : elle a pu être déjà acceptée. Lire ses branches avec game_list et son game_id. |
| `game_project.conflict` | La branche et le jeu ont changé au même endroit : rien n'a été fusionné. Dire à l'utilisateur quels fichiers, d'après message. Puis redemander la modification sur le jeu tel qu'il est, ou les fusionner dans un clone (game_sync). |
| `game_project.unrelated` | Cette branche n'a pas d'histoire commune avec le jeu, elle ne peut donc pas être acceptée. Le dire à l'utilisateur, et refaire la modification depuis un clone du jeu. |
| `game_project.version_not_found` | Cette version n'est pas dans le jeu. Lire ses versions avec game_list et son game_id. |
| `game_project.no_room` | L'espace n'a plus de place pour cela. Le dire à l'utilisateur : il peut vider la corbeille ou supprimer des assets sur le site. Lire et cloner marchent toujours. |
| `game_project.git_unavailable` | Les jeux sont injoignables pour le moment. Lire game_list avant de réessayer plus tard : le changement a pu être fait. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack, projet, jeu ou équipe changés, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list, game_list, member_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Créer un jeu

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "create",
    "name": "Castle"
  }
}
```

Résultat :

```json
{
  "game": {
    "game_id": "$any",
    "name": "Castle",
    "head": null,
    "size_bytes": "$any",
    "updated_at": "$any",
    "trashed_at": null,
    "url": "$any"
  },
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Accepter la modification que l'utilisateur a regardée

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "accept",
    "game_id": "$fixture.game",
    "branch": "ia/moat",
    "base": "4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c"
  }
}
```

Résultat :

```json
{
  "game": {
    "game_id": "$any",
    "name": "Castle",
    "head": "$any",
    "size_bytes": "$any",
    "updated_at": "$any",
    "trashed_at": null,
    "url": "$any"
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Revenir à une version précédente

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "roll_back",
    "game_id": "$fixture.game",
    "version_id": "$fixture.gameversion",
    "base": "4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c"
  }
}
```

Résultat :

```json
{
  "game": {
    "game_id": "$any",
    "name": "Castle",
    "head": "$any",
    "size_bytes": "$any",
    "updated_at": "$any",
    "trashed_at": null,
    "url": "$any"
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Renommer un jeu

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "rename",
    "game_id": "$fixture.game",
    "name": "Old castle"
  }
}
```

Résultat :

```json
{
  "game": {
    "game_id": "$any",
    "name": "Old castle",
    "head": "4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c",
    "size_bytes": "$any",
    "updated_at": "$any",
    "trashed_at": null,
    "url": "$any"
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Mettre un jeu à la corbeille

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "trash",
    "game_id": "$fixture.game"
  }
}
```

Résultat :

```json
{
  "game": {
    "game_id": "$any",
    "name": "Castle",
    "head": "4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c",
    "size_bytes": "$any",
    "updated_at": "$any",
    "trashed_at": "$any",
    "url": "$any"
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
