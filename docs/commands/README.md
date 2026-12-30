# The command `gripforge`

The package [@gripforgeai/mcp](../../packages/mcp/README.md) gives two commands, which are the same program:

- `gripforge-mcp`, without argument, is what an agent starts;
- `gripforge <command>` is for you, or for a script.

> From the [archive of version 1.0.0](https://media.gripforge.ai/mcp/v1.0.0/gripforge-mcp-1.0.0.zip), once [unzipped](../../packages/mcp/zip/README.md), write `node <folder>/gripforge-mcp/gripforge-mcp.mjs` in place of
> `gripforge`. From the source, after `npm ci` and `npm run build`, write
> `node <repository>/packages/mcp/bin/gripforge-mcp.js`. The package is not on npm yet: once it is,
> `npm install -g @gripforgeai/mcp` will give the command.

| Command                          | What it does                                           | Example                                           |
| -------------------------------- | ------------------------------------------------------ | ------------------------------------------------- |
| `gripforge connect <agent>`      | Connects an agent to GripForge, for good               | `gripforge connect claude`                        |
| `gripforge disconnect <agent>`   | Undoes it                                              | `gripforge disconnect codex`                      |
| `gripforge claude`, `… codex`    | Starts the agent connected, without changing a setting | `gripforge claude --continue`                     |
| `gripforge sdk install`          | Installs the SDK of games                              | `gripforge sdk install 1.2.0`                     |
| `gripforge sdk versions`         | The versions that are published and installed          | `gripforge sdk versions --json`                   |
| `gripforge sdk use <version>`    | The game of this folder takes an installed version     | `gripforge sdk use 1.2.0`                         |
| `gripforge sdk <command of SDK>` | Runs a command of the SDK, as it is                    | `gripforge sdk new my-game`                       |
| `gripforge tools [tool or word]` | Lists the tools, or describes one                      | `gripforge tools asset_search`                    |
| `gripforge call <tool> [json]`   | Calls a tool                                           | `gripforge call asset_search '{"query":"sword"}'` |
| `gripforge doctor`               | Says what is ready, what is missing, and what to do    | `gripforge doctor`                                |

`gripforge help <command>` says more. The help is in French when the computer is, otherwise in English. The errors of the
tools are in English.

## Your key

It is read from `GRIPFORGE_API_KEY`, and from nowhere else: never from an argument, which other users of the computer can see. It
is never shown nor stored. The SDK does not receive it. The settings that `connect` writes only name the variable: the agent
needs it when it starts.

## Agents

`connect` knows `claude`, `codex`, `gemini` and `cursor`. It shows what it is going to write, asks, and keeps what is already there;
`--replace` takes the place of an entry `gripforge` that it did not write. `disconnect` only takes back what
`connect` wrote. In a script, `--yes` answers.

`gripforge claude` and `gripforge codex` start the agent that is already on your computer. Every argument goes to it, `--help`
included, and nothing is written in its settings. A short text about GripForge, made from the
[instructions of the tools](../../contract/README.md), is added to its instructions; `--no-prompt`, right after the name of the
agent, leaves it out. Codex holds one such text only: if your settings have one, yours is kept. When the agent is not installed, the command says so and downloads nothing.

## SDK

Linux x64 only today: elsewhere, the command says so and downloads nothing. `install`, `versions` and `use` belong to `gripforge`.
Any other word goes to the SDK, with its arguments, its outputs and its exit code untouched: `new`, `list`, `check`, `template`,
`demo`. The version is the one that the game keeps, otherwise the newest one installed.

## Tools

`call` goes through the same program as an agent, so nothing is easier to spend or to delete:

- a tool that costs, invites or deletes first **announces** it. In a terminal, you are asked for your yes. In a script,
  nothing is done and the exit code is 3: call again with the same arguments and the `confirm` of the answer. `--yes` does not
  replace it;
- a tool that publishes, or changes what pays, the current version or the licenses of an asset, or a file of yours, asks before it
  is called. The same to remove an image from a page, to move assets to another project or out of theirs, and to share a game, stop sharing it, put it in the trash, take it back to a
  version or merge a branch into it. In a script, `--yes` answers.

As for an agent, a generation starts at once when the weekly usage of your subscription pays for it.

The arguments are one JSON object: between quotes, in a file with `--input <file>`, or on the standard input with `-`. The
command stays as long as a game that it serves, or a studio window that it opened.

## For a script

`--json` gives one JSON value on the standard output. An error is `{ "ok": false, "error": { "code", "message", "how_to_fix" } }`.

| Exit code | Meaning                                                     |
| --------- | ----------------------------------------------------------- |
| 0         | Done                                                        |
| 1         | Refused, or failed                                          |
| 2         | Badly written: nothing was done                             |
| 3         | Waits for a yes: nothing was done                           |
| 4         | Something is missing: a key or its right, an agent, the SDK |

An agent, or a command of the SDK, gives its own exit code.

## Français

Le paquet [@gripforgeai/mcp](../../packages/mcp/README.md) donne deux commandes, qui sont le même programme : `gripforge-mcp`,
sans argument, est ce que lance un agent ; `gripforge <commande>` est pour vous, ou pour un script.

> Depuis l'[archive de la version 1.0.0](https://media.gripforge.ai/mcp/v1.0.0/gripforge-mcp-1.0.0.zip), une fois [dézippée](../../packages/mcp/zip/README.fr.md), écrire `node <dossier>/gripforge-mcp/gripforge-mcp.mjs` à la place de
> `gripforge`. Depuis les sources, après `npm ci` et `npm run build`, écrire
> `node <dépôt>/packages/mcp/bin/gripforge-mcp.js`. Le paquet n'est pas encore sur npm : une fois qu'il y sera,
> `npm install -g @gripforgeai/mcp` donnera la commande.

- `gripforge connect <agent>` relie un agent à GripForge, `gripforge disconnect <agent>` le défait.
- `gripforge claude`, `gripforge codex` lancent l'agent déjà relié, sans changer un réglage.
- `gripforge sdk install`, `sdk versions`, `sdk use <version>` installent le SDK de jeux, listent les versions, en donnent une au
  jeu du dossier. `gripforge sdk <commande du SDK>` lance une commande du SDK telle quelle.
- `gripforge tools [outil ou mot]` liste les outils, ou en décrit un. `gripforge call <outil> [json]` en appelle un.
- `gripforge doctor` dit ce qui est prêt, ce qui manque, et quoi faire.

Un exemple de chacune est dans le tableau plus haut. `gripforge help <commande>` en dit plus. L'aide est en français quand le
poste l'est, sinon en anglais. Les erreurs des outils sont en anglais.

**Votre clé.** Elle est lue dans `GRIPFORGE_API_KEY`, et nulle part ailleurs : jamais dans un argument, que les autres
utilisateurs de l'ordinateur peuvent voir. Elle n'est jamais affichée ni rangée. Le SDK ne la reçoit pas. Les réglages écrits par
`connect` ne font que nommer la variable : l'agent en a besoin quand il démarre.

**Agents.** `connect` connaît `claude`, `codex`, `gemini` et `cursor`. Il montre ce qu'il va écrire, demande, et garde ce qui est
déjà là ; `--replace` prend la place d'une entrée `gripforge` qu'il n'a pas écrite. `disconnect` ne reprend que ce que
`connect` a écrit. Dans un script, `--yes` répond. `gripforge claude` et `gripforge codex` lancent l'agent déjà présent sur le
poste : tous les arguments lui sont transmis, `--help` compris, et rien n'est écrit dans ses réglages. Un court texte sur
GripForge, tiré des [instructions des outils](../../contract/README.md), s'ajoute à ses consignes ; `--no-prompt`, juste après le nom
de l'agent, s'en passe. Codex n'a de place que pour un seul texte de ce genre : si vos réglages en ont un, le vôtre est gardé. Si l'agent n'est pas installé, la commande le dit et ne télécharge rien.

**SDK.** Linux x64 seulement aujourd'hui : ailleurs, la commande le dit et ne télécharge rien. `install`, `versions` et `use` sont à
`gripforge`. Tout autre mot part au SDK, avec ses arguments, ses sorties et son code de sortie intacts : `new`, `list`, `check`,
`template`, `demo`. La version est celle que garde le jeu, sinon la plus récente installée.

**Outils.** `call` passe par le même programme qu'un agent : rien n'y est plus facile à dépenser ou à supprimer.

- Un outil qui coûte, invite ou supprime l'**annonce** d'abord. Dans un terminal, votre oui est demandé. Dans un script, rien
  n'est fait et le code de sortie est 3 : relancer avec les mêmes arguments et le `confirm` de la réponse. `--yes` ne le remplace
  pas.
- Un outil qui publie, ou change ce qui paie, la version courante ou les licences d'un asset, ou un fichier à vous, demande avant
  l'appel. De même pour retirer une image d'une page, ranger des assets dans un autre projet ou les sortir du leur, et pour mettre un jeu en ligne, l'en retirer, le mettre à la corbeille, le
  ramener à une version ou y fusionner une branche. Dans un script, `--yes` répond.

Comme pour un agent, une génération part tout de suite quand l'usage hebdomadaire de votre abonnement la paie. Les arguments sont un
seul objet JSON : entre guillemets, dans un fichier avec `--input <fichier>`, ou sur l'entrée standard avec `-`. La commande reste
tant qu'un jeu est servi ou qu'une fenêtre de studio est ouverte.

**Pour un script.** `--json` donne une seule valeur JSON sur la sortie standard ; une erreur y a son `code`, son `message` et son
`how_to_fix`. Codes de sortie : 0 fait, 1 refusé ou échoué, 2 mal écrit, 3 attend un oui, 4 il manque une clé ou son droit, un
agent ou le SDK. Un agent, ou une commande du SDK, donne son propre code.
