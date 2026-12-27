# plugin

A plugin for the clients that load plugins and skills. It brings the local program and one skill per recipe, so that the right
recipe is loaded by itself when a task starts. **It is not published**: it will be, with version 1.0.0 of the package, which is
not out yet. Until then `.mcp.json` names a version that npm does not have.

Everything here is written by `npm run gen`, except the two `README.md`: never edit it.

| Path                         | Content                                                                                             |
| ---------------------------- | --------------------------------------------------------------------------------------------------- |
| `.claude-plugin/plugin.json` | Name, version and description of the plugin. The version is the one of the package                  |
| `.mcp.json`                  | How the local program is started: that same version, with the key read in `GRIPFORGE_API_KEY`       |
| [skills/](skills/README.md)  | One skill of entry, `gripforge`, and one per recipe of [the contract](../contract/guides/README.md) |

The key is never written in the plugin: it stays in the environment of the user.

**A skill is a comfort, not a need.** Everything works without it: an agent without skills has the instructions of the
server, the descriptions of the tools, and the same recipes with `doc_get`. Nothing exists in a skill only. A skill that
is installed grows old, so it holds no price, and it tells the agent where the latest version of its text is.

**Français.** Un plugin pour les clients qui chargent des plugins et des skills. Il apporte le programme local et un skill par
recette, pour que la bonne recette se charge d'elle-même au début d'une tâche. **Il n'est pas publié** : il le sera avec la
version 1.0.0 du paquet, qui n'est pas sortie ; d'ici là `.mcp.json` nomme une version que npm n'a pas. Tout ici est écrit par
`npm run gen`, sauf les deux `README.md` : ne jamais le modifier. `.claude-plugin/plugin.json` porte le nom, la version et la
description ; `.mcp.json` dit comment lancer le programme local, à cette même version, avec la clé lue dans
`GRIPFORGE_API_KEY` ; [skills/](skills/README.md) porte un skill d'entrée et un par recette du
[contrat](../contract/guides/README.md). La clé n'est jamais écrite dans le plugin.

**Un skill est un confort, pas un besoin.** Tout marche sans lui : un agent sans skills a les consignes du serveur, les
descriptions des outils, et les mêmes recettes par `doc_get`. Rien n'existe seulement dans un skill. Un skill installé
vieillit : il ne porte donc aucun prix, et dit à l'agent où se trouve la dernière version de son texte.
