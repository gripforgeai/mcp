# Client MCP de GripForge

[English version](README.md)

Le programme qui relie un agent IA à [GripForge](https://gripforge.ai) par le protocole MCP (Model Context
Protocol). Tout ce qu'il lui faut est dans ce dossier : il suffit d'avoir Node.js 22.13 ou plus récent. Rien ne
s'installe.

Avec votre clé API, le programme passe les appels de l'agent à `https://gripforge.ai/mcp` : trouver, créer et traiter des assets,
ouvrir un studio. Il envoie aussi les fichiers que l'agent nomme et enregistre des assets sur votre ordinateur. Ce qu'il liste
dépend du serveur et des droits de votre clé.

## S'en servir

Dézipper l'archive à un endroit où elle peut rester : elle donne un dossier nommé `gripforge-mcp`. Régler ensuite
`GRIPFORGE_API_KEY`, et relier Claude Code, ou `codex`, `gemini`, `cursor` :

```sh
node <dossier>/gripforge-mcp/gripforge-mcp.mjs connect claude
```

Avec un client qui lit un fichier JSON :

```json
{
  "mcpServers": {
    "gripforge": {
      "command": "node",
      "args": ["<dossier>/gripforge-mcp/gripforge-mcp.mjs"],
      "env": { "GRIPFORGE_API_KEY": "<votre clé>" }
    }
  }
}
```

Pour changer de version, supprimer le dossier et dézipper la nouvelle archive au même endroit. Le programme ne se met
jamais à jour tout seul.

Le même programme est une commande pour vous : `node <dossier>/gripforge-mcp/gripforge-mcp.mjs help` liste ce qu'elle sait faire.
Elle s'y nomme `gripforge`, comme dans sa [documentation](https://github.com/gripforgeai/mcp/tree/main/docs/commands).

## Réglages

- `GRIPFORGE_API_KEY` : votre clé. Sans elle, les outils sont listés, et chaque appel dit quoi faire.
- `GRIPFORGE_API_URL` : un autre serveur que `https://gripforge.ai/mcp`. Votre clé y est envoyée : n'y mettre qu'une
  adresse de confiance.
- `GRIPFORGE_STUDIO_WINDOW` : un studio peut s'ouvrir dans sa propre fenêtre, si le
  [programme de la fenêtre](https://github.com/gripforgeai/mcp/tree/main/apps/studio-window) est sur votre ordinateur.
  Pour Linux x64, il est dans une autre archive de la même version, à dézipper à côté de ce dossier. Il est vérifié avant
  chaque lancement, et un autre fichier donne un lien à la place. `off` : seul un lien est donné. Sinon, le chemin complet
  du programme que vous choisissez, qui n'est alors pas vérifié. Sur un ordinateur sans session graphique, les outils de
  studio ne sont pas listés.
- `GRIPFORGE_STUDIO_GPU` : `nvidia` demande la carte NVIDIA pour cette fenêtre, sous Linux. Jamais prise sans être demandée. Pas
  encore essayé sur un vrai écran.
- `GRIPFORGE_STUDIO_DOWNLOADS` : où cette fenêtre enregistre les fichiers que vous demandez, le chemin complet d'un dossier ou
  `off`. Sans elle, `GripForge` dans vos téléchargements.
- `GRIPFORGE_STUDIO_ORIGIN`, `GRIPFORGE_STUDIO_HEADERS` : un autre serveur dont cette fenêtre peut aussi montrer les pages
  intégrées, et les en-têtes qu'il demande, un `Nom: valeur` par ligne. N'y mettre qu'un serveur de confiance.
- `GRIPFORGE_SDK_DIR` : le chemin complet du dossier où s'installe le SDK de jeux, à la place du dossier habituel. Les outils
  `sdk_…` ne demandent pas de clé ; Linux x64 seulement aujourd'hui.
- `GRIPFORGE_SDK_URL` : un autre endroit où lire les versions du SDK. Ce qu'il donne est lancé sur votre ordinateur : n'y mettre
  qu'une adresse de confiance.

## Ce que contient le dossier

| Fichier                     | Rôle                                                                |
| --------------------------- | ------------------------------------------------------------------- |
| `gripforge-mcp.mjs`         | Le programme, avec le code de ses dépendances.                      |
| `manifest.json`             | Les outils qu'il connaît. À garder à côté du programme.             |
| `studio-window.json`        | Seulement avec une fenêtre de studio : le SHA-256 de son programme. |
| `README.md`, `README.fr.md` | Cette page, en anglais et en français.                              |
| `LICENSE`                   | La licence du programme.                                            |
| `THIRD-PARTY-LICENSES.txt`  | Les licences des dépendances.                                       |

Le code source est public : [github.com/gripforgeai/mcp](https://github.com/gripforgeai/mcp).
