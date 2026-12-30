# game_sync

[Référence des outils](README.md) / [Jeu (utilisateurs avancés)](game.md)

**Prendre un jeu sur ce poste, le renvoyer**

> **Aperçu.** Pas encore ouvert à tous : cet outil ne marche que s'il figure dans votre liste. Il peut encore changer.

Prend un jeu de GripForge sur ce poste et renvoie les changements, avec Git : clone dans un nouveau dossier, pull, push. Avec l'abonnement, ou le jeu débloqué. Ne remplace jamais un changement fait d'un côté ou de l'autre. Recette : mcp/guides/game.

|  |  |
| --- | --- |
| Lieu d'exécution | Sur votre machine, dans le paquet npm |
| Portée de la clé | `project_read` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Besoin auquel il répond | Garder un jeu sur GripForge : le nommer, revenir à une version, accepter une modification, le prendre sur un poste et le renvoyer. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `command` | `"clone" \| "pull" \| "push"` | oui | push : portée project_write en plus. |
| `folder` | `string` | oui | Chemin absolu. clone : un dossier nouveau, ou vide. pull, push : ce clone. |
| `game_id` | `string` | non | clone : lu dans game_list. |
| `branch` | `string` | non | clone, pull : celle où travailler. push : celle qui reçoit. Absent : la branche courante. |
| `message` | `string` | non | push : commite d'abord tous les changements du dossier, sauf ce qu'écarte .gitignore. |
| `big_files` | `boolean` | non | clone, pull. false : sans les modèles, images et sons. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `game_id` | `string` | oui |  |
| `folder` | `string` | oui |  |
| `branch` | `string` | oui |  |
| `commit` | `string \| null` | oui | Ce que contient le dossier maintenant. Null : un jeu vide. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `game.git_missing` | Dire à l'utilisateur quoi installer : Git 2.31 ou plus récent, sur git-scm.com, ou Git LFS, sur git-lfs.com, pour les modèles, images et sons. Ne pas l'installer sans son accord. |
| `game.not_a_clone` | Donner le dossier que game_sync a fait avec la commande clone. Pour un jeu fait ailleurs sur ce poste : cloner son game_id dans un autre dossier, y mettre les fichiers, puis push. |
| `game.behind` | Rien n'a été envoyé ni remplacé. Si message nomme une branche qui commence par work/, les commits de ce dossier y sont aussi gardés. Faire d'abord pull. Si pull le redit, les deux côtés ont changé : dans le dossier, git merge origin/main (ou la branche nommée), sans réseau. Régler chaque fichier en conflit avec l'utilisateur, git add, git commit, puis push. Si cela ne se règle pas : git merge --abort, push avec cette branche work/ dans branch, puis accept avec game_save. Ne jamais forcer. |
| `game.changes_left` | Rien n'a été remplacé. Montrer ces fichiers à l'utilisateur, puis push avec un message qui dit ce qui a changé, ou demander s'il faut les mettre de côté. |
| `game.conflict_marks` | Rien n'a été envoyé, et aucun commit n'a été fait. Dans chaque fichier nommé dans message, régler le conflit avec l'utilisateur : garder ce qu'il choisit, et retirer les lignes \<\<\<\<\<\<\<, ======= et \>\>\>\>\>\>\>. Si elles sont déjà dans un commit, faire un commit des fichiers corrigés, puis refaire push. Un fichier qui montre ces lignes en exemple : les décaler d'une espace. |
| `game_project.push_refused` | GripForge a refusé l'envoi, et rien n'a changé dans le jeu : message dit pourquoi. Le corriger, ou le dire à l'utilisateur, puis renvoyer. |
| `game.git_failed` | Lire le message : c'est ce que Git a dit. Regarder le dossier avec git status avant de réessayer une fois, et le dire à l'utilisateur en cas de nouvel échec. |
| `game_project.not_found` | Aucun jeu n'a ce game_id dans l'espace de cette clé. Lire game_list, aussi avec trashed, et demander à l'utilisateur lequel il veut. |
| `game_project.trashed` | Ce jeu est à la corbeille. Demander à l'utilisateur s'il faut l'en sortir : game_save, commande restore. |
| `game_project.branch_not_found` | Cette branche n'est pas dans le jeu : elle a pu être déjà acceptée. Lire ses branches avec game_list et son game_id. |
| `game.subscriber_only` | Avoir ce jeu sur un ordinateur demande l'abonnement, ou son déblocage en crédits, sur le site. Le dire à l'utilisateur, lui donner message et le lien de « url ». Ne jamais payer de soi-même, et ne pas chercher un autre moyen. |
| `game.free_not_cloned` | Un jeu fait gratuitement ne se clone pas : il se joue et se modifie sur le site. Le dire à l'utilisateur, lui donner message et le lien de « url ». Ne jamais rien payer de soi-même, et ne pas chercher un autre moyen. |
| `game_project.no_room` | L'espace n'a plus de place pour cela. Le dire à l'utilisateur : il peut vider la corbeille ou supprimer des assets sur le site. Lire et cloner marchent toujours. |
| `game_project.git_unavailable` | Donner message à l'utilisateur. S'il dit que les jeux ne sont pas encore ouverts, s'arrêter là : réessayer n'y change rien. Sinon, lire game_list avant de réessayer plus tard : le changement a pu être fait. |
| `file.write_failed` | Vérifier qu'il reste de la place sur le disque et que ce dossier est accessible en écriture, ou choisir un autre dossier, puis rappeler. |
| `service.no_answer` | Vérifier la connexion à internet. Si l'appel lance ou change quelque chose, il a pu aboutir : regarder d'abord avec job_list ou asset_get. Pour relancer une génération, garder la même idempotency_key. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a, dans la page « Clés d'API » de son compte. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack, projet, jeu ou équipe changés, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list, game_list, member_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Prendre un jeu sur ce poste

Appel :

```json
{
  "name": "game_sync",
  "arguments": {
    "command": "clone",
    "game_id": "$fixture.game",
    "folder": "/projects/castle"
  }
}
```

Résultat :

```json
{
  "game_id": "$any",
  "folder": "/projects/castle",
  "branch": "main",
  "commit": "4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c4f1c",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Envoyer les changements sur une branche

Appel :

```json
{
  "name": "game_sync",
  "arguments": {
    "command": "push",
    "folder": "/projects/castle",
    "branch": "moat",
    "message": "Dig a moat"
  }
}
```

Résultat :

```json
{
  "game_id": "$any",
  "folder": "/projects/castle",
  "branch": "moat",
  "commit": "$any",
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Apporter ce qui a changé

Appel :

```json
{
  "name": "game_sync",
  "arguments": {
    "command": "pull",
    "folder": "/projects/castle"
  }
}
```

Résultat :

```json
{
  "game_id": "$any",
  "folder": "/projects/castle",
  "branch": "main",
  "commit": "$any",
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.
