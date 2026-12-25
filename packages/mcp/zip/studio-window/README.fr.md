# Fenêtre de studio GripForge pour Linux x64

[English version](README.md)

Un programme qui ouvre **une fenêtre** sur une page de [GripForge](https://gripforge.ai) faite pour être intégrée, comme
un studio, et s'arrête quand cette fenêtre est fermée.

> **Pas encore utile.** Le client MCP de GripForge lance ce programme quand un agent ouvre un studio, mais le serveur qui
> donne l'adresse de la page n'est pas encore sorti.

## Ce qu'il lui faut

- Linux sur un processeur x86-64, avec glibc 2.34 ou plus récente.
- Une session graphique, X11 ou Wayland.
- Google Chrome ou Chromium, installé sur l'ordinateur. Un snap n'est pas accepté. Cette archive ne contient aucun
  navigateur.

## Où le mettre

Dézipper l'archive **dans le dossier qui contient déjà `gripforge-mcp`**, tiré de l'archive du client **de la même
version**. Les deux dossiers doivent être côte à côte :

```
<dossier>/gripforge-mcp/gripforge-mcp.mjs
<dossier>/gripforge-studio-window/gripforge-studio-window
```

Rien d'autre ne s'installe. Si votre outil d'archives perd le droit d'exécution du programme, le rendre avec
`chmod +x gripforge-studio-window`.

Pour changer de version, supprimer les deux dossiers et dézipper les deux nouvelles archives. Le client connaît le
SHA-256 du programme livré avec lui : il n'en lance pas un autre, et rend un lien à la place. Le programme ne se met jamais à
jour tout seul.

## Regarder son ordinateur

```sh
<dossier>/gripforge-studio-window/gripforge-studio-window doctor
```

Il dit si une fenêtre peut s'ouvrir, avec quel navigateur et quelle carte graphique, et ce qui manque. Il n'ouvre rien.

## Ce que contient le dossier

| Fichier                      | Rôle                                                                          |
| ---------------------------- | ----------------------------------------------------------------------------- |
| `gripforge-studio-window`    | Le programme.                                                                 |
| `README.md`, `README.fr.md`  | Cette page, en anglais et en français.                                        |
| `LICENSE`                    | La licence du programme.                                                      |
| `THIRD-PARTY-LICENSES.txt`   | Les licences des dépendances.                                                 |
| `RUST-LIBRARY-LICENSES.html` | Les licences de la bibliothèque standard de Rust, contenue dans le programme. |

Le code source est public : [github.com/gripforgeai/mcp](https://github.com/gripforgeai/mcp).
