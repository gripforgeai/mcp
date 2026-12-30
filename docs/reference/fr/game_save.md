# game_save

[Référence des outils](README.md) / [Jeu (utilisateurs avancés)](game.md)

**Créer ou modifier un jeu**

> **Aperçu.** Pas encore ouvert à tous : cet outil ne marche que s'il figure dans votre liste. Il peut encore changer.

Crée ou renomme un jeu, écrit sa page (present), le met à la corbeille ou l'en sort, accepte une branche, revient à une version, met son web en ligne ou l'en retire, gratuit (share, unshare), donne un lien d'essai d'une heure (preview), lance son serveur, à l'heure (…\_server). Avant share, unshare, trash, accept, roll_back, confirm, retirer une image : montrer ce qui change, avoir un oui clair.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `write` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Supprime ou arrête quelque chose |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Besoin auquel il répond | Garder un jeu sur GripForge : le nommer, revenir à une version, accepter une modification, le prendre sur un poste et le renvoyer. Faire tourner le serveur d'un jeu en ligne, et savoir ce qu'il coûte. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `command` | `"create" \| "rename" \| "present" \| "trash" \| "restore" \| "accept" \| "roll_back" \| "share" \| "unshare" \| "stop" \| "preview" \| "set_server" \| "start_server" \| "stop_server" \| "back_up_server" \| "restore_server"` | oui | share : portée publish en plus. stop : la construction. set\_, start_server : spend. …\_server : peut-être pas encore ouvert ; si server.closed, le dire, arrêter. |
| `game_id` | `string` | non | Lu dans game_list. Tout sauf create. |
| `name` | `string` | non | create, rename. |
| `branch` | `string` | non | accept : branche à fusionner. |
| `commit` | `string` | non | accept : commit de branch vu par l'utilisateur. |
| `version_id` | `string` | non | roll_back : lu dans game_list. |
| `base` | `string` | non | Nécessaire à accept, roll_back et share : head du jeu vu par l'utilisateur. Changé depuis : refusé. |
| `page` | `object` | non | present : seulement ce qui change. null vide un texte. |
| `page.title` | `string \| null` | non | null : le nom du jeu. |
| `page.summary` | `string \| null` | non | Une ou deux phrases. |
| `page.description` | `string \| null` | non | Le texte complet. |
| `page.media` | `object[]` | non | Comme media d'asset_update. |
| `page.media[].media_id` | `string` | non | Une de la page. |
| `page.media[].upload_id` | `string` | non | Nouvelle image. |
| `page.media[].video_url` | `string` | non | Nouvelle vidéo. |
| `page.media[].caption` | `string \| null` | non | null : aucune. |
| `page.media[].cover` | `boolean` | non | Image seulement. |
| `page.media[].position` | `integer` | non | 0 : en premier. |
| `page.media[].remove` | `true` | non | Définitif. |
| `settings` | `object` | non | set_server : ceux qui changent, nommés comme dans game_list avec server state. |
| `backup_id` | `string` | non | restore_server : lu dans game_list avec server backups. |
| `confirm` | `string` | non | set_server, start_server, restore_server : le confirm de la réponse, après un oui clair de l'utilisateur. |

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
| `page` | `object` | non | Sa page, en ligne avec le jeu. title null : son nom. |
| `page.title` | `string \| null` | oui |  |
| `page.summary` | `string \| null` | oui |  |
| `page.description` | `string \| null` | oui |  |
| `page.media` | `object[]` | oui |  |
| `page.media[].media_id` | `string` | oui |  |
| `page.media[].kind` | `"image" \| "video"` | oui |  |
| `page.media[].url` | `string` | oui | Adresse de l'image, qui peut expirer, ou de la page de la vidéo. |
| `page.media[].caption` | `string \| null` | oui |  |
| `page.media[].cover` | `boolean` | oui | Vrai pour l'image montrée sur la carte de l'asset. Une au plus ; sans elle, la première image. |
| `server` | `object` | non |  |
| `estimate` | `object` | non |  |
| `confirm` | `string` | non | Présent : rien n'est encore fait. À renvoyer avec les mêmes arguments, après un oui clair. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |
| `preview` | `object` | non |  |
| `preview.state` | `"building" \| "ready" \| "failed"` | oui |  |
| `preview.url` | `string` | non | Toute personne qui l'a peut jouer. |
| `preview.expires_at` | `string` | non |  |
| `preview.note` | `string` | non |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `game_project.not_found` | Aucun jeu n'a ce game_id dans l'espace de cette clé. Lire game_list, aussi avec trashed, et demander à l'utilisateur lequel il veut. |
| `game_project.trashed` | Ce jeu est à la corbeille. Demander à l'utilisateur s'il faut l'en sortir : game_save, commande restore. |
| `revision_stale` | Le jeu a changé depuis que l'utilisateur l'a vu. Le relire avec game_list, montrer ce qui est nouveau, et redemander avant de rappeler avec son nouveau head. |
| `game_project.branch_not_found` | Cette branche n'est pas dans le jeu : elle a pu être déjà acceptée. Lire ses branches avec game_list et son game_id. |
| `game_project.conflict` | La branche et le jeu ont changé aux mêmes endroits : rien n'a été fusionné. Dire à l'utilisateur lesquels, d'après pieces s'il est là, sinon message. Puis donner url, la page du jeu, où il peut régler cette copie de travail, ou redemander la modification sur le jeu tel qu'il est, ou fusionner dans un clone (game_sync). |
| `game_project.broken` | Réunis, les deux changements casseraient le jeu : rien n'a été fusionné. Dire à l'utilisateur quoi, d'après problems, et donner url, la page du jeu. Pour corriger : fusionner dans un clone (game_sync), réparer, vérifier avec sdk_run, puis push. |
| `game_project.merged_to_try` | Le changement est fusionné. Dire à l'utilisateur ce que liste « message » : les deux côtés y ont pris le même nom ou la même touche. Proposer de jouer pour vérifier. Si quelque chose ne va pas, le corriger avec lui, ou revenir en arrière avec roll_back après un oui clair. |
| `game_project.unrelated` | Cette branche n'a pas d'histoire commune avec le jeu, elle ne peut donc pas être acceptée. Le dire à l'utilisateur, et refaire la modification depuis un clone du jeu. |
| `game_project.version_not_found` | Cette version n'est pas dans le jeu. Lire ses versions avec game_list et son game_id. |
| `asset.media_not_found` | Cette image ou cette vidéo n'est pas sur cette page. Lire media_id avec asset_get, ou game_list pour un jeu, puis rappeler. Rien n'a été changé. |
| `game_presentation.media_limit` | Rien n'a été changé : la page d'un jeu contient 30 images et vidéos au plus. Demander à l'utilisateur lesquelles retirer, et les envoyer avec remove dans le même appel, en premier. |
| `asset.media_video_url` | Rien n'a été changé : cette adresse n'est pas une vidéo que le site sait montrer. Le message nomme les sites qu'il prend. Demander à l'utilisateur l'adresse de la page de la vidéo ; un fichier vidéo n'est jamais envoyé. |
| `asset.media_cover_image` | Rien n'a été changé : une vidéo n'est jamais la couverture d'un asset ou d'un jeu. Donner cover à une image de la page (kind image dans asset_get, ou game_list pour un jeu), ou en ajouter une avec upload_id. |
| `upload.not_found` | Ne pas renvoyer le fichier tout de suite : cet envoi est peut-être déjà devenu un asset. Regarder d'abord avec job_list, puis asset_search. Seulement si rien n'y est, il a été nettoyé ou n'a jamais existé : recommencer avec upload_start, ou asset_upload dans le paquet local. Pour une image de fiche, regarder plutôt la fiche avec asset_get ; si elle n'y est pas, la renvoyer avec media_upload, ou upload_start avec use : media. |
| `upload.incomplete` | Il manque des parties. Envoyer chaque partie à son adresse, puis rappeler avec le même upload_id : upload_finish pour un fichier à importer, asset_update (media) pour une image de fiche. Dans le paquet local : rappeler asset_upload, ou media_upload pour une image de fiche. |
| `upload.not_pending` | Cet envoi est déjà terminé ou refusé. Chercher son import avec job_list, puis son asset avec asset_search, avant d'envoyer de nouveau le fichier. Pour une image de fiche, regarder plutôt la fiche avec asset_get ; si elle n'y est pas, la renvoyer avec media_upload, ou upload_start avec use : media. |
| `upload.wrong_use` | Cet envoi a été commencé pour un autre usage. Une image de fiche commence par upload_start avec use « media », puis va dans asset_update (media), jamais dans upload_finish. Un fichier à importer commence sans use, puis va dans upload_finish. Commencer le bon envoi et renvoyer le fichier. |
| `upload.content_refused` | Le contenu du fichier ne correspond pas à son type, et l'envoi a été supprimé. Vérifier le fichier, puis recommencer avec upload_start, ou asset_upload dans le paquet local. Pour une image de fiche, avec media_upload, ou upload_start avec use : media. |
| `studio.share_unavailable` | La mise en ligne des jeux n'est pas encore ouverte, et rien n'a changé. Le dire à l'utilisateur, sans date. |
| `studio.web_missing` | La version web du jeu tel qu'il est maintenant n'est pas prête, et rien n'est mis en ligne. Lire publication.targets dans game_list : si web est running, attendre ; sinon, proposer game_publish avec web, dont le prix est dit d'abord. |
| `studio.server_missing` | Des joueurs utilisent le serveur de la version en ligne, et celui de cette version n'est pas construit : le jeu en ligne reste tel qu'il est. Le dire à l'utilisateur. Pour le jeu actuel, proposer game_publish avec web et server, dont le coût est dit d'abord, puis rappeler share. Pour une ancienne version, revenir d'abord à elle dans le jeu, par roll_back. |
| `studio.server_absent` | Le jeu est en ligne : dire à l'utilisateur ce qui ne marche pas encore. Version actuelle du jeu : proposer de construire son serveur, par game_publish avec server, sans la remettre en ligne ensuite. Ancienne version : revenir d'abord à elle dans le jeu, par roll_back, ou garder le jeu actuel ; construire web et server, puis le mettre en ligne par share. Le coût est dit d'abord. |
| `studio.server_updating` | Le serveur de ce jeu passe encore à la version mise en ligne avant, et le jeu en ligne reste tel qu'il est. Le dire à l'utilisateur, attendre quelques minutes, relire game_list, puis rappeler. |
| `studio.build_starting` | La construction est en train de démarrer, et n'a pas été arrêtée. Attendre quelques secondes, puis rappeler game_save avec les mêmes arguments. |
| `studio.nothing_to_stop` | Rien n'est en construction dans ce jeu, et rien n'a changé : la construction vient peut-être de finir. Lire le jeu avec game_list, et dire à l'utilisateur ce qu'il contient. |
| `game.preview_running` | Un aperçu se prépare déjà dans cet espace, un seul à la fois. Rien n'est parti, et rien n'est payé : rappeler dans quelques minutes. |
| `game.export_service_down` | Le service de construction est injoignable pour le moment. Le dire à l'utilisateur, et relire game_list plus tard : ne pas renvoyer la demande en boucle. |
| `game_project.no_room` | L'espace n'a plus de place pour cela. Le dire à l'utilisateur : il peut vider la corbeille ou supprimer des assets sur le site. Lire et cloner marchent toujours. |
| `game_project.git_unavailable` | Donner message à l'utilisateur. S'il dit que les jeux ne sont pas encore ouverts, s'arrêter là : réessayer n'y change rien. Sinon, lire game_list avant de réessayer plus tard : le changement a pu être fait. |
| `game_project.push_refused` | GripForge a refusé l'envoi, et rien n'a changé dans le jeu : message dit pourquoi. Le corriger, ou le dire à l'utilisateur, puis renvoyer. |
| `disk_usage.over` | Le stockage du compte dépasse sa limite. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `server.none` | Ce jeu n'a pas de serveur pour le moment : rien à démarrer, à régler ni à payer. Un jeu en a un quand son projet contient du code de serveur et que sa version web est en ligne : game_save avec share. Le dire à l'utilisateur. |
| `server.broken` | La machine de ce serveur est en panne, et rappeler ne la relance pas : l'équipe GripForge est prévenue et la remet en route. Son disque et ses sauvegardes sont gardés, et rien n'est débité pendant ce temps. Le dire à l'utilisateur, et relire son état plus tard par game_list. |
| `server.closed` | L'hébergement des serveurs n'est pas ouvert en ce moment. Rien n'a été lancé. Le dire à l'utilisateur, sans date, et ne pas réessayer. |
| `server.agreement_needed` | L'utilisateur n'a pas encore accepté le coût de ce serveur, ou l'un de ses prix a monté depuis. Personne ne peut l'ouvrir, et rien n'est payé. Appeler set_server avec la machine et une limite, capDay, dire le coût, et n'envoyer son confirm qu'après un oui clair. |
| `server.price_changed` | Le prix a changé depuis qu'il a été dit. Rien n'a été réglé ni payé. Rappeler sans confirm, dire le nouveau coût à l'utilisateur, et attendre un oui clair. |
| `server.price_missing` | Cette machine n'a pas encore de prix : rien n'a été lancé. Elle n'est pas gratuite. En proposer une qui a un prix : game_list avec server machines. |
| `server.no_credits` | Pas assez de crédits : le serveur reste fermé, et ses sauvegardes sont gardées. Le dire à l'utilisateur, qui achète des crédits sur le site : account_get donne buy_url. Ne jamais acheter à sa place. |
| `server.cap_reached` | La limite fixée par l'utilisateur, capDay ou capMonth, est atteinte : le serveur reste fermé. Le lui dire. Ne la relever que s'il le demande, par set_server et un oui clair à son estimation. |
| `server.paused` | Le serveur est en pause, ou le jeu n'est pas en ligne. Hors ligne : proposer d'abord share. Sinon, lire reason avec game_list et server state : credits ou cap, l'utilisateur décide ; trash, sortir d'abord le jeu de la corbeille ; autre chose, seul GripForge peut le rouvrir. Le dire à l'utilisateur. |
| `server.backup_failed` | La sauvegarde n'a pas marché, et aucune plus ancienne n'a été remplacée. Lire l'état et les sauvegardes avec game_list, et le dire à l'utilisateur. Ne rien démarrer ni remettre de soi-même. |
| `server.backup_unknown` | Cette sauvegarde n'existe pas, ou plus. Rien n'a été fait. Relire la liste, game_list avec server backups, et dire à l'utilisateur celles qui restent. Ne jamais en choisir une autre à sa place. |
| `server.not_ready` | Seul un serveur en service (ready) peut être sauvegardé maintenant. Lire son état : éteint, sa dernière sauvegarde contient déjà tout. Ne pas le démarrer pour cela : le dire à l'utilisateur. |
| `server.starts_limited` | Trop de serveurs démarrent en même temps. Rien n'a été lancé ni débité. Attendre retry_after_s, puis rappeler une seule fois. Ne pas insister en boucle : le dire à l'utilisateur. |
| `server.too_many` | Ce compte a déjà autant de serveurs ouverts qu'il le peut. Rien n'a été lancé. Le dire à l'utilisateur, qui choisit lequel arrêter : ne jamais en arrêter un à sa place. |
| `server.update_running` | Le jeu est en cours de mise à jour, et son serveur avec lui : impossible de l'arrêter ou de lui remettre une sauvegarde maintenant. Lire son état toutes les dix secondes environ, puis redemander. Le dire à l'utilisateur. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a, dans la page « Clés d'API » de son compte. |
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
    "commit": "9ab39ab39ab39ab39ab39ab39ab39ab39ab39ab3",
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

### Arrêter la construction d'un jeu

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "stop",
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

### Écrire la page d'un jeu, avec une image et une vidéo

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "present",
    "game_id": "$fixture.game",
    "page": {
      "title": "Castle at dusk",
      "summary": "Hold the keep until dawn.",
      "media": [
        {
          "upload_id": "$fixture.uploadMedia",
          "caption": "The keep",
          "cover": true
        },
        {
          "video_url": "$fixture.videoUrl"
        }
      ]
    }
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
    "trashed_at": null,
    "url": "$any"
  },
  "page": {
    "title": "Castle at dusk",
    "summary": "Hold the keep until dawn.",
    "description": null,
    "media": "$any"
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Mettre une image en premier, et en retirer une autre

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "present",
    "game_id": "$fixture.game",
    "page": {
      "media": [
        {
          "media_id": "$fixture.gamemedia",
          "remove": true
        },
        {
          "media_id": "$fixture.gamemedia2",
          "position": 0,
          "cover": true
        }
      ]
    }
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
    "trashed_at": null,
    "url": "$any"
  },
  "page": {
    "title": null,
    "summary": null,
    "description": null,
    "media": [
      {
        "media_id": "$any",
        "kind": "image",
        "url": "$any",
        "caption": null,
        "cover": true
      }
    ]
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### L'utilisateur a dit oui : la version web est mise en ligne

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "share",
    "game_id": "$fixture.game",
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

### L'utilisateur a dit oui : le jeu n'est plus en ligne

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "unshare",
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
    "trashed_at": null,
    "url": "$any"
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Essayer le jeu sans le mettre en ligne

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "preview",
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
    "head": "$any",
    "size_bytes": "$any",
    "updated_at": "$any",
    "trashed_at": null,
    "url": "$any"
  },
  "preview": {
    "state": "building"
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Le coût du serveur par heure : rien n'est lancé

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "start_server",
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
    "trashed_at": null,
    "url": "$any"
  },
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
  "estimate": {
    "creditsPerHour": 0.25,
    "creditsPerGibSent": 0.5,
    "diskCreditsPerMonth": 0.25,
    "creditsPerDayMax": 5,
    "balance": 40,
    "hoursLeft": 160
  },
  "confirm": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### L'utilisateur a dit oui : le serveur s'ouvre

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "start_server",
    "confirm": "$fixture.confirm",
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
    "trashed_at": null,
    "url": "$any"
  },
  "server": {
    "state": "starting",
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
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Ce que coûteraient d'autres réglages : rien n'a changé

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "set_server",
    "settings": {
      "keepReady": true,
      "capDay": 10
    },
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
    "trashed_at": null,
    "url": "$any"
  },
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
  "estimate": {
    "creditsPerHour": 0.25,
    "creditsPerGibSent": 0.5,
    "diskCreditsPerMonth": 0.25,
    "creditsPerDayMax": 10,
    "balance": 40,
    "hoursLeft": 160
  },
  "confirm": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### L'utilisateur a dit oui à ces réglages

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "set_server",
    "settings": {
      "keepReady": true,
      "capDay": 10
    },
    "confirm": "$fixture.confirm",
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
    "trashed_at": null,
    "url": "$any"
  },
  "server": {
    "state": "off",
    "reason": null,
    "settings": {
      "machine": "small",
      "region": "europe",
      "idleMinutes": 2,
      "maxMatchMinutes": 60,
      "playersPerMatch": 8,
      "keepReady": true,
      "backupMinutes": 5,
      "autoWake": true,
      "capDay": 10,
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
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Arrêter le serveur : il sauvegarde d'abord

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "stop_server",
    "game_id": "$fixture.opengame"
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
    "trashed_at": null,
    "url": "$any"
  },
  "server": {
    "state": "draining",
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
    "players": 2,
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
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Sauvegarder sa base maintenant

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "back_up_server",
    "game_id": "$fixture.opengame"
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
    "trashed_at": null,
    "url": "$any"
  },
  "server": {
    "state": "ready",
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
    "players": 2,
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
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Avant de remettre une sauvegarde plus ancienne : rien n'a changé

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "restore_server",
    "backup_id": "$fixture.backup",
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
    "trashed_at": null,
    "url": "$any"
  },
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
  "confirm": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### L'utilisateur a dit oui : la sauvegarde est remise

Appel :

```json
{
  "name": "game_save",
  "arguments": {
    "command": "restore_server",
    "backup_id": "$fixture.backup",
    "confirm": "$fixture.confirm",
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
    "trashed_at": null,
    "url": "$any"
  },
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
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
