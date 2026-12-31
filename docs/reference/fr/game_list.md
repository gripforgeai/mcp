# game_list

[Référence des outils](README.md) / [Jeu (utilisateurs avancés)](game.md)

**Lister les jeux, ou en lire un**

> **Aperçu.** Pas encore ouvert à tous : cet outil ne marche que s'il figure dans votre liste. Il peut encore changer.

Les jeux que l'utilisateur garde sur GripForge. Avec game_id : ce jeu en entier, avec le prix de chaque cible, ou son serveur hébergé. Modifier : game_save. Sur ce poste : game_sync. Recette : mcp/guides/game.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `read` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Lit seulement |
| Depuis la version | 1.0.0 |
| Besoin auquel il répond | Lire l'état d'un projet de jeu. Garder un jeu sur GripForge : le nommer, revenir à une version, accepter une modification, le prendre sur un poste et le renvoyer. Faire tourner le serveur d'un jeu en ligne, et savoir ce qu'il coûte. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `game_id` | `string` | non | Le jeu à lire en entier. Absent : la liste. |
| `trashed` | `boolean` | non | true : ceux de la corbeille, gardés 30 jours. |
| `server` | `"state" \| "machines" \| "usage" \| "logs" \| "backups"` | non | Avec game_id : ce qui est à lire de son serveur, à la place de details. Peut-être pas encore ouvert : si server.closed, le dire et s'arrêter. |
| `backup_id` | `string` | non | Avec server backups : un lien vers celle-ci. |
| `cursor` | `string` | non | next_cursor de la page précédente. À omettre pour la première. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `games` | `object[]` | oui |  |
| `games[].game_id` | `string` | oui |  |
| `games[].name` | `string` | oui |  |
| `games[].head` | `string \| null` | oui | Dernier commit de main : le jeu tel qu'il est maintenant. Null : vide. |
| `games[].size_bytes` | `integer` | oui |  |
| `games[].updated_at` | `string` | oui |  |
| `games[].trashed_at` | `string \| null` | oui |  |
| `games[].url` | `string \| null` | oui |  |
| `details` | `object \| null` | oui | Null pour la liste. |
| `details.page` | `object` | oui | Sa page, en ligne avec le jeu. title null : son nom. |
| `details.page.title` | `string \| null` | oui |  |
| `details.page.summary` | `string \| null` | oui |  |
| `details.page.description` | `string \| null` | oui |  |
| `details.page.media` | `object[]` | oui |  |
| `details.page.media[].media_id` | `string` | oui |  |
| `details.page.media[].kind` | `"image" \| "video"` | oui |  |
| `details.page.media[].url` | `string` | oui | Adresse de l'image, qui peut expirer, ou de la page de la vidéo. |
| `details.page.media[].caption` | `string \| null` | oui |  |
| `details.page.media[].cover` | `boolean` | oui | Vrai pour l'image montrée sur la carte de l'asset. Une au plus ; sans elle, la première image. |
| `details.clone` | `object` | oui | game_sync peut-il le prendre, et l'envoyer ? Sinon pourquoi, et où sur le site. |
| `details.clone.allowed` | `boolean` | oui |  |
| `details.clone.can_push` | `boolean` | oui |  |
| `details.clone.reason` | `"generation_unpaid" \| "unlock_required" \| "subscription_required" \| null` | oui |  |
| `details.clone.unlock_credits` | `number \| null` | oui | Null : pas à vendre pour l'instant, ou rien à débloquer. Jamais gratuit. |
| `details.clone.url` | `string \| null` | oui |  |
| `details.branches` | `object[]` | oui | Sans main. ia/… : ce que GripForge propose, à accepter avec game_save. |
| `details.branches[].name` | `string` | oui |  |
| `details.branches[].commit` | `string` | oui |  |
| `details.versions` | `object[]` | oui | La plus récente d'abord. |
| `details.versions[].version_id` | `string` | oui |  |
| `details.versions[].title` | `string` | oui |  |
| `details.versions[].saved_at` | `string` | oui |  |
| `details.publication` | `object` | oui |  |
| `details.publication.version` | `integer \| null` | oui | Null : jamais publié tel qu'il est maintenant. |
| `details.publication.commit` | `string \| null` | oui |  |
| `details.publication.targets` | `object[]` | oui | unavailable : à ne pas demander. reason : pourquoi, ou le dernier échec. |
| `details.publication.targets[].target` | `"web" \| "windows" \| "macos" \| "linux" \| "apk" \| "aab" \| "server"` | oui |  |
| `details.publication.targets[].state` | `"available" \| "unavailable" \| "running" \| "ready"` | oui |  |
| `details.publication.targets[].credits` | `number \| null` | oui |  |
| `details.publication.targets[].note` | `string` | oui |  |
| `details.publication.targets[].reason` | `string` | non |  |
| `details.publication.targets[].detail` | `string` | non |  |
| `details.publication.zip` | `object \| null` | oui | Une archive, toutes les cibles. url : 10 minutes. |
| `details.publication.zip.url` | `string` | oui |  |
| `details.publication.zip.size_bytes` | `integer` | oui |  |
| `details.publication.zip.sha256` | `string` | oui |  |
| `details.publication.play_url` | `string \| null` | oui | Null : pas en ligne. |
| `details.playtest` | `object \| null` | non | Essai du dernier travail. passed : le jeu démarre et le héros bouge, rien de plus. not_played : pas un défaut du jeu, rien à corriger. |
| `details.playtest.state` | `"passed" \| "failed" \| "not_played"` | oui |  |
| `details.playtest.message` | `string` | oui |  |
| `details.playtest.branch` | `string` | oui |  |
| `details.playtest.commit` | `string \| null` | oui |  |
| `server` | `object` | non | Ce que server a demandé. Forme : contract/shapes/server.schema.json, expliquée dans la recette. |
| `next_cursor` | `string \| null` | oui | À passer dans cursor pour lire la suite. Null sur la dernière page. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `game_project.not_found` | Aucun jeu n'a ce game_id dans l'espace de cette clé. Lire game_list, aussi avec trashed, et demander à l'utilisateur lequel il veut. |
| `game_project.git_unavailable` | Donner message à l'utilisateur. S'il dit que les jeux ne sont pas encore ouverts, s'arrêter là : réessayer n'y change rien. Sinon, lire game_list avant de réessayer plus tard : le changement a pu être fait. |
| `server.none` | Ce jeu n'a pas de serveur pour le moment : rien à démarrer, à régler ni à payer. Un jeu en a un quand son projet contient du code de serveur et que sa version web est en ligne : game_save avec share. Le dire à l'utilisateur. |
| `server.closed` | L'hébergement des serveurs n'est pas ouvert en ce moment. Rien n'a été lancé. Le dire à l'utilisateur, sans date, et ne pas réessayer. |
| `server.backup_unknown` | Cette sauvegarde n'existe pas, ou plus. Rien n'a été fait. Relire la liste, game_list avec server backups, et dire à l'utilisateur celles qui restent. Ne jamais en choisir une autre à sa place. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a, dans la page « Clés d'API » de son compte. |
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
    "page": "$any",
    "clone": {
      "allowed": true,
      "can_push": true,
      "reason": null,
      "unlock_credits": null,
      "url": null
    },
    "branches": [
      {
        "name": "ia/moat",
        "commit": "9ab39ab39ab39ab39ab39ab39ab39ab39ab39ab3"
      }
    ],
    "versions": "$any",
    "publication": {
      "version": 1,
      "commit": "4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c",
      "targets": "$any",
      "zip": {
        "url": "$any",
        "size_bytes": "$any",
        "sha256": "$any"
      },
      "play_url": "$any"
    }
  },
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Le serveur hébergé d'un jeu : fermé, personne ne joue

Appel :

```json
{
  "name": "game_list",
  "arguments": {
    "game_id": "$fixture.game",
    "server": "state"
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
  "details": null,
  "server": {
    "state": "off",
    "reason": null,
    "settings": {
      "machine": "small",
      "region": "europe",
      "idleMinutes": 2,
      "maxMatchMinutes": 60,
      "playersPerMatch": 8,
      "keepReady": false,
      "backupMinutes": 5,
      "autoWake": true,
      "capDay": 5,
      "capMonth": null
    },
    "address": "$any",
    "version": "$any",
    "versionNumber": 3,
    "players": 0,
    "creditsPerHour": 0.25,
    "canManage": true,
    "agreement": {
      "at": "$any",
      "creditsPerHour": 0.25,
      "creditsPerGibSent": 0.5,
      "diskCreditsPerMonth": 0.25
    },
    "needsAgreement": false
  },
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Les machines, leur prix par heure, et celle qui est suggérée

Appel :

```json
{
  "name": "game_list",
  "arguments": {
    "game_id": "$fixture.game",
    "server": "machines"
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
  "details": null,
  "server": {
    "machines": [
      {
        "id": "small",
        "label": "Small",
        "cpus": 1,
        "memoryMb": 1024,
        "regions": [
          {
            "id": "europe",
            "label": "Europe",
            "creditsPerHour": 0.25,
            "creditsPerGibSent": 0.5,
            "diskCreditsPerMonth": 0.25
          }
        ]
      },
      {
        "id": "large",
        "label": "Large",
        "cpus": 4,
        "memoryMb": 8192,
        "regions": [
          {
            "id": "europe",
            "label": "Europe",
            "creditsPerHour": null,
            "creditsPerGibSent": null,
            "diskCreditsPerMonth": null
          }
        ]
      }
    ],
    "suggestion": {
      "machine": "small",
      "region": "europe",
      "reason": "$any"
    }
  },
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Ce que le serveur a consommé, jour par jour

Appel :

```json
{
  "name": "game_list",
  "arguments": {
    "game_id": "$fixture.game",
    "server": "usage"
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
  "details": null,
  "server": {
    "data": [
      {
        "date": "$any",
        "minutes": 90,
        "matches": 3,
        "sentBytes": 52428800,
        "credits": 1,
        "hours": [
          {
            "start": "$any",
            "minutes": 30,
            "matches": 1,
            "sentBytes": 10485760,
            "credits": 0
          },
          {
            "start": "$any",
            "minutes": 60,
            "matches": 2,
            "sentBytes": 41943040,
            "credits": 1
          }
        ]
      }
    ]
  },
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Ses dernières lignes

Appel :

```json
{
  "name": "game_list",
  "arguments": {
    "game_id": "$fixture.game",
    "server": "logs"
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
  "details": null,
  "server": {
    "data": [
      {
        "at": "$any",
        "level": "info",
        "source": "match",
        "text": "Match 1 started."
      }
    ]
  },
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Les sauvegardes de sa base

Appel :

```json
{
  "name": "game_list",
  "arguments": {
    "game_id": "$fixture.game",
    "server": "backups"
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
  "details": null,
  "server": {
    "data": [
      {
        "id": "$any",
        "createdAt": "$any",
        "kind": "closing",
        "sizeBytes": 20480,
        "version": "$any",
        "versionNumber": 3,
        "current": true
      },
      {
        "id": "$any",
        "createdAt": "$any",
        "kind": "closing",
        "sizeBytes": 16384,
        "version": "$any",
        "versionNumber": 3,
        "current": false
      }
    ]
  },
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Un lien pour télécharger une sauvegarde

Appel :

```json
{
  "name": "game_list",
  "arguments": {
    "game_id": "$fixture.game",
    "server": "backups",
    "backup_id": "$fixture.backup"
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
  "details": null,
  "server": {
    "url": "$any",
    "expiresAt": "$any"
  },
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
