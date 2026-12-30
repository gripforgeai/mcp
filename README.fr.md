# Client MCP de GripForge

[English version](README.md)

> **Ce dépôt est en reconstruction.** Le [programme local](packages/mcp/README.md) de la prochaine version
> majeure est là et s'essaie depuis les sources, mais ni le paquet ni le serveur qui répond à ses outils ne sont
> sortis : il n'y a rien d'utile à installer depuis cette branche.

C'est le dépôt public de `@gripforgeai/mcp`, le client qui relie un agent IA à
[GripForge](https://gripforge.ai) par le protocole MCP (Model Context Protocol).

## Où on en est

- **La version sur npm (0.1.x)** vient de l'ancien code. Ce code a été retiré de cette branche ; il
  reste lisible dans l'historique Git. Le paquet npm, lui, n'a pas changé.
- **La prochaine version** sera une nouvelle version majeure. Ses outils sont décrits dans la
  [référence](docs/reference/fr/README.md) des outils : _Disponible_ veut dire disponible à partir de
  cette version, et un outil marqué _Prévu_ viendra plus tard.
- `server.json` est généré pour la prochaine version, et n'est envoyé nulle part avant sa publication.
- `smithery.yaml`, `glama.json` et `Dockerfile` décrivent encore la version précédente. Le `Dockerfile` ne
  se construit pas sur cette branche, car il copie l'ancien code.

## Installer la version 1.0.0

- [gripforge-mcp-1.0.0.zip](https://media.gripforge.ai/mcp/v1.0.0/gripforge-mcp-1.0.0.zip) : le programme local. Il ne demande que Node.js 22.13 ou plus
  récent. [Comment s'en servir](packages/mcp/zip/README.fr.md).
- [gripforge-studio-window-1.0.0-linux-x64.zip](https://media.gripforge.ai/mcp/v1.0.0/gripforge-studio-window-1.0.0-linux-x64.zip) : la
  fenêtre de studio, pour Linux x64 seulement. On peut s'en passer : l'agent donne alors un lien vers le studio.
  [Où la mettre](packages/mcp/zip/studio-window/README.fr.md).

[latest.json](https://media.gripforge.ai/mcp/latest.json) donne la version courante, avec la taille et le SHA-256 de chaque archive.

## Ce que contient le dépôt

| Dossier                           | Contenu                                                       |
| --------------------------------- | ------------------------------------------------------------- |
| [contract/](contract/README.md)   | Ce que sont les outils. Des données, la source unique.        |
| [generated/](generated/README.md) | Ce que lisent les programmes : écrit depuis le contrat.       |
| [docs/](docs/README.md)           | La référence des outils et les recettes, depuis le contrat.   |
| [plugin/](plugin/README.md)       | Un plugin avec un skill par recette. Pas encore publié.       |
| [packages/](packages/README.md)   | Les paquets npm. Seul `packages/mcp` est destiné à npm.       |
| [apps/](apps/README.md)           | Les programmes hors npm : fenêtre de studio, explorateur.     |
| [tools/](tools/README.md)         | Les contrôles qui gardent ce dépôt public propre.             |
| [test/](test/README.md)           | Les tests. Ils tournent sans réseau et sans aucune clé d'API. |

## Y travailler

Il faut Node.js 22.18 ou plus récent.

```sh
npm ci
npm run check
```

`npm run check` lance tout ce que lance la CI. Lire [CONTRIBUTING.fr.md](CONTRIBUTING.fr.md)
([CONTRIBUTING.md](CONTRIBUTING.md) en anglais) avant d'ouvrir une PR, et [AGENTS.md](AGENTS.md) pour
les agents IA. Les changements sont listés dans [CHANGELOG.md](CHANGELOG.md).

## Licence

[MIT](LICENSE)
