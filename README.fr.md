# Client MCP de GripForge

[English version](README.md)

> **Ce dépôt est en reconstruction.** Le code présent ici ne fait encore rien : c'est le socle
> (paquets, contrôles, règles de documentation, format des outils) de la prochaine version majeure. Il n'y a rien à
> installer depuis cette branche.

C'est le dépôt public de `@gripforgeai/mcp`, le client qui relie un agent IA à
[GripForge](https://gripforge.ai) par le protocole MCP (Model Context Protocol).

## Où on en est

- **La version sur npm (0.1.x)** vient de l'ancien code. Ce code a été retiré de cette branche ; il
  reste lisible dans l'historique Git. Le paquet npm, lui, n'a pas changé.
- **La prochaine version** sera une nouvelle version majeure. Ses outils ne sont pas décrits ici
  avant d'exister : chacun sera documenté dans le changement qui l'ajoute.
- `server.json`, `smithery.yaml`, `glama.json` et `Dockerfile` décrivent encore la version
  précédente. Le `Dockerfile` ne se construit pas sur cette branche, car il copie l'ancien code.

## Ce que contient le dépôt

| Dossier                         | Contenu                                                       |
| ------------------------------- | ------------------------------------------------------------- |
| [contract/](contract/README.md) | Ce que sont les outils. Des données, la source unique.        |
| [packages/](packages/README.md) | Les paquets npm. Seul `packages/mcp` est destiné à npm.       |
| [tools/](tools/README.md)       | Les contrôles qui gardent ce dépôt public propre.             |
| [test/](test/README.md)         | Les tests. Ils tournent sans réseau et sans aucune clé d'API. |

## Y travailler

Il faut Node.js 22.13 ou plus récent.

```sh
npm ci
npm run check
```

`npm run check` lance tout ce que lance la CI. Lire [CONTRIBUTING.fr.md](CONTRIBUTING.fr.md)
([CONTRIBUTING.md](CONTRIBUTING.md) en anglais) avant d'ouvrir une PR, et [AGENTS.md](AGENTS.md) pour
les agents IA. Les changements sont listés dans [CHANGELOG.md](CHANGELOG.md).

## Licence

[MIT](LICENSE)
