# sdk_run

[Référence des outils](README.md) / [Jeu (utilisateurs avancés)](game.md)

**Lancer le SDK de jeux**

Lance une commande du SDK installé. list : ses templates et kits. new : écrit le projet de base d'un jeu dans project. check : le projet est-il juste ? demo : le sert ; donner l'url à l'utilisateur ; il se joue jusqu'à stop, ou la fin de ce programme. export : son zip web. result est la réponse du SDK telle quelle : si ok est faux, code et error disent pourquoi. Un projet garde sa version.

|  |  |
| --- | --- |
| Lieu d'exécution | Sur votre machine, dans le paquet npm |
| Portée de la clé | Aucune : marche sans clé |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Commande du SDK qu'il lance | `sdk list\|new\|check\|demo\|export` |
| Besoin auquel il répond | Installer le SDK, puis créer, vérifier et jouer un jeu sur ce poste. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `command` | `"list" \| "new" \| "check" \| "demo" \| "export" \| "stop"` | oui | stop arrête la démo de project, ou toutes sans lui. |
| `project` | `string` | non | Chemin absolu du dossier du jeu. Nécessaire à new, check, demo et export. |
| `version` | `string` | non | Version installée. Absent : celle du projet, sinon la dernière. Donnée : le projet y passe. |
| `mode` | `"dev" \| "web"` | non | demo. dev : avec le débogueur, F9. web : comme en production. |
| `virtual_input` | `boolean` | non | new : ajoute la manette tactile. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `version` | `string \| null` | oui |  |
| `result` | `object` | oui |  |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `sdk.system_unsupported` | Dire à l'utilisateur qu'aucune version n'existe encore pour ce système. Ne pas chercher un autre moyen : il n'y en a pas. |
| `sdk.not_installed` | Demander à l'utilisateur s'il faut l'installer, avec sa taille et son dossier lus dans sdk_list, puis appeler sdk_download. |
| `sdk.command_failed` | Réessayer une fois. En cas de nouvel échec, dire à l'utilisateur ce que dit le message, et essayer une autre version du SDK s'il est d'accord. |
| `file.write_failed` | Vérifier qu'il reste de la place sur le disque et que ce dossier est accessible en écriture, ou choisir un autre dossier, puis rappeler. |

## Exemples

### Créer un jeu

Appel :

```json
{
  "name": "sdk_run",
  "arguments": {
    "command": "new",
    "project": "/projects/castle"
  }
}
```

Résultat :

```json
{
  "version": "v1.2.0",
  "result": {
    "schema": "gripforge.sdk-new/1",
    "command": "new",
    "ok": true,
    "project": "/projects/castle/project.gripforge",
    "id": "castle",
    "kits": "$any",
    "options": []
  },
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Un projet refusé

Appel :

```json
{
  "name": "sdk_run",
  "arguments": {
    "command": "check",
    "project": "/projects/castle"
  }
}
```

Résultat :

```json
{
  "version": "v1.2.0",
  "result": {
    "schema": "gripforge.sdk-check/1",
    "command": "check",
    "ok": false,
    "code": "project_refused",
    "error": "$any",
    "report": {
      "schema": "gripforge.build-report/1",
      "ok": false,
      "errors": 1,
      "warnings": 0,
      "issues": [
        {
          "level": "error",
          "code": "$any",
          "message": "$any"
        }
      ]
    }
  },
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Le jouer

Appel :

```json
{
  "name": "sdk_run",
  "arguments": {
    "command": "demo",
    "project": "/projects/castle"
  }
}
```

Résultat :

```json
{
  "version": "v1.2.0",
  "result": {
    "schema": "gripforge.sdk-play/1",
    "command": "demo",
    "ok": true,
    "project": "/projects/castle",
    "file": "project.gripforge",
    "outside": true,
    "mode": "dev",
    "script": "$any",
    "args": "$any",
    "url": "$any",
    "pid": "$any",
    "opened": null
  },
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Son zip web, fait sur ce poste

Appel :

```json
{
  "name": "sdk_run",
  "arguments": {
    "command": "export",
    "project": "/projects/castle"
  }
}
```

Résultat :

```json
{
  "version": "v1.2.0",
  "result": {
    "schema": "gripforge.sdk-export/1",
    "command": "export",
    "ok": true,
    "project": "/projects/castle",
    "file": "project.gripforge",
    "compiler": "$any",
    "exit": 0,
    "archives": [
      {
        "target": "web",
        "file": "/projects/castle/.build/export/castle-0.1.0-web.zip",
        "bytes": "$any",
        "sha256": "$any",
        "files": "$any",
        "unpacked": "$any"
      }
    ],
    "issues": []
  },
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.
