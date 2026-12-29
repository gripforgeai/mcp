# game_list

[Référence des outils](README.md) / [Jeu (utilisateurs avancés)](game.md)

**Lister les jeux, ou en lire un**

> **Prévu.** Cet outil n'est pas encore disponible.

Les jeux que l'utilisateur garde sur GripForge. Avec game_id : ce jeu en entier, ses branches, versions et publications. Modifier : game_save. Sur ce poste : game_sync. Recette : mcp/guides/game.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `read` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Lit seulement |
| Depuis la version | 1.0.0 |
| Besoin auquel il répond | Lire l'état d'un projet de jeu. Garder un jeu sur GripForge : le nommer, revenir à une version, accepter une modification, le prendre sur un poste et le renvoyer. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `game_id` | `string` | non | Le jeu à lire en entier. Absent : la liste. |
| `trashed` | `boolean` | non | true : ceux de la corbeille, gardés 30 jours. |
| `cursor` | `string` | non | next_cursor de la page précédente. À omettre pour la première. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `games` | `object[]` | oui |  |
| `games[].game_id` | `string` | oui |  |
| `games[].name` | `string` | oui |  |
| `games[].head` | `string \| null` | oui | Commit en tête de main : ce qu'est le jeu maintenant. Null : encore rien dedans. |
| `games[].size_bytes` | `integer` | oui |  |
| `games[].updated_at` | `string` | oui |  |
| `games[].trashed_at` | `string \| null` | oui | Quand il a été mis à la corbeille. Null : il n'y est pas. |
| `games[].url` | `string \| null` | oui | Sa page sur le site, pour l'utilisateur. |
| `details` | `object \| null` | oui | Null pour la liste. |
| `details.branches` | `object[]` | oui | Autres que main : ia/… porte ce que GripForge propose, à accepter avec game_save. |
| `details.branches[].name` | `string` | oui |  |
| `details.branches[].commit` | `string` | oui |  |
| `details.versions` | `object[]` | oui | La plus récente d'abord, 30 au plus. |
| `details.versions[].version_id` | `string` | oui |  |
| `details.versions[].title` | `string` | oui |  |
| `details.versions[].saved_at` | `string` | oui |  |
| `details.publications` | `object[]` | oui |  |
| `details.publications[].version` | `string` | oui |  |
| `details.publications[].commit` | `string` | oui |  |
| `details.publications[].targets` | `string[]` | oui |  |
| `details.publications[].zip` | `object \| null` | oui | Une seule archive avec toutes les cibles. Null tant qu'elle se construit. |
| `details.publications[].zip.url` | `string` | oui |  |
| `details.publications[].zip.size_bytes` | `integer` | oui |  |
| `details.publications[].zip.sha256` | `string` | oui |  |
| `details.publications[].play_url` | `string \| null` | oui | Où se joue la cible web. |
| `next_cursor` | `string \| null` | oui | À passer dans cursor pour lire la suite. Null sur la dernière page. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `game.not_found` | Aucun jeu n'a ce game_id dans l'espace de cette clé. Lire game_list, aussi avec trashed, et demander à l'utilisateur lequel il veut. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |

## Exemples

### Les jeux de l'utilisateur

Appel :

```json
{
  "name": "game_list",
  "arguments": {}
}
```

Résultat :

```json
{
  "games": "$any",
  "details": null,
  "next_cursor": null,
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Un jeu, avec une modification à accepter

Appel :

```json
{
  "name": "game_list",
  "arguments": {
    "game_id": "$fixture.game"
  }
}
```

Résultat :

```json
{
  "games": [
    {
      "game_id": "$any",
      "name": "Castle",
      "head": "4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c",
      "size_bytes": "$any",
      "updated_at": "$any",
      "trashed_at": null,
      "url": "$any"
    }
  ],
  "details": {
    "branches": [
      {
        "name": "ia/moat",
        "commit": "9ab39ab39ab39ab39ab39ab39ab39ab39ab39ab3"
      }
    ],
    "versions": "$any",
    "publications": [
      {
        "version": "1.0.0",
        "commit": "4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c",
        "targets": [
          "web"
        ],
        "zip": {
          "url": "$any",
          "size_bytes": "$any",
          "sha256": "$any"
        },
        "play_url": "$any"
      }
    ]
  },
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
