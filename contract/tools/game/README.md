# game

Making a game on the computer of the user, with the GripForge SDK. The three tools are local: the hosted server lists none of
them. They need no key and send nothing.

- [sdk_list](sdk_list.tool.json): the versions that exist, those installed, the games being played. Reads only.
- [sdk_download](sdk_download.tool.json): downloads a version, checks it, installs it. Only when the user asks.
- [sdk_run](sdk_run.tool.json): runs a command of the SDK (`list`, `new`, `check`, `demo`), and stops a demo.

**One place for each thing.** Every command that touches a project is in the SDK, in its `bin/sdk`. `sdk_run` passes the command
on and gives the answer back as it is, in `result`: its format is the one of the SDK, written in
`tools/workbench/schema/sdk-output.schema.json` of each version. A refusal of the SDK is an answer, with `ok` false and its
own `code`; an error of this contract (`sdk.command_failed`) means that there was no answer.

**Français.** Faire un jeu sur le poste de l'utilisateur, avec le SDK GripForge. Les trois outils sont locaux : le serveur
hébergé n'en liste aucun. Ils ne demandent pas de clé et n'envoient rien. `sdk_list` lit les versions qui existent, celles
installées et les jeux en cours ; `sdk_download` télécharge une version, la vérifie et l'installe, seulement quand
l'utilisateur le demande ; `sdk_run` lance une commande du SDK (`list`, `new`, `check`, `demo`), et arrête une démo.

**Une seule place pour chaque chose.** Toute commande qui touche un projet est dans le SDK, dans son `bin/sdk`. `sdk_run`
transmet la commande et rend la réponse telle quelle, dans `result` : son format est celui du SDK, écrit dans
`tools/workbench/schema/sdk-output.schema.json` de chaque version. Un refus du SDK est une réponse, avec `ok` faux et son
propre `code` ; une erreur de ce contrat (`sdk.command_failed`) veut dire qu'il n'y a pas eu de réponse.
