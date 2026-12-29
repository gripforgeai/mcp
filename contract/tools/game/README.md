# game

Making a game: its plan, then the GripForge SDK on the computer of the user. The three tools of the SDK are local: the hosted
server lists none of them. They need no key and send nothing. The plan is made by the hosted server, with a key.

- [game_plan](game_plan.tool.json): plans a game from a few words, many, or a plan to complete. Planned: no server gives it yet.

- [sdk_list](sdk_list.tool.json): the versions that exist, those installed, the games being played. Reads only.
- [sdk_download](sdk_download.tool.json): downloads a version, checks it, installs it. Only when the user asks.
- [sdk_run](sdk_run.tool.json): runs a command of the SDK (`list`, `new`, `check`, `demo`), and stops a demo.

**One place for each thing.** Every command that touches a project is in the SDK, in its `bin/sdk`. `sdk_run` passes the command
on and gives the answer back as it is, in `result`: its format is the one of the SDK, written in
`tools/workbench/schema/sdk-output.schema.json` of each version. A refusal of the SDK is an answer, with `ok` false and its
own `code`; an error of this contract (`sdk.command_failed`) means that there was no answer.

## The plan

**What it returns.** The result of `generation_start`, and nothing new: a `job`, or a `confirmation`. The rules of the money are
those of [create](../create/README.md): the weekly usage pays without asking, credits or an included creation wait for a clear
yes to the cost announced. The plan is in `result.values` of the job, in the form `planned` of
[game.schema.json](../../shapes/game.schema.json). A plan that is only calculated may come back finished, in the first answer.

**In two calls, both free.** First the request, with `calculated_only`: the plan holds `suggestions` (templates and kits, with a
reason) and `question` says what is not known. The server guesses nothing from the text. The agent reads the request, chooses, asks
the user, and calls again with the choices in `answers`: the server adds what the chosen kits require, the base that plays and the
steps. A plan written by a model is an option, mostly for the site.

| Request                                                                               | What it costs                                           |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `calculated_only`, a `scope` other than `all`, `mode: step`, no `view` in `answers`   | nothing, and nothing to confirm                         |
| Another engine, chosen or only named, a request that is not a game, a plan that fails | nothing                                                 |
| `mode: full` with the choice `view`, without `calculated_only`                        | the weekly usage, or a cost to confirm before it starts |

**A question always comes before a cost.** Without `view`, the server answers with the free plan, whatever was asked: suggestions and
the question. With it, a free answer may
still ask for an engine that the words leave unclear; the written plan never asks. It is made for GripForge, and for the web when no
platform was said: `game.platform_web` says so with the cost, and changing it is free. A request that names another engine, without the choice `engine`, never pays: the free plan is made,
`game.engine_unclear` says so and the question on the engine is asked. Nobody pays, then receives a question. While the
written plan is not open, asking for it answers `validation.failed` on `/calculated_only`.

- **Size.** Up to 20,000 characters of JSON, `plan` is whole. Beyond, it is null and `summary` gives the steps, decisions,
  templates, kits, optional kits, suggestions and warnings; the questions stay beside it. `file` always has the whole plan. It is the limit that the contract sets on an answer in an example.
- **Closed.** The form `plan` names every field of a plan, and the server gives no other: nothing about what the plan cost to make, nor
  how the account pays. `lookIn`, on an asset, says where to get it, in order.
- **Suggestions.** None is a normal result: the agent then looks in the catalogue, `sdk_run` with `list`.
- **Step by step.** No state is kept: each call gives every answer so far, with a new `idempotency_key`. The same key with
  other arguments answers `validation.failed`, on `/idempotency_key`. `mode: step` with a `scope` other than `all` does too.
- **Question.** It comes with the calculated plan, which has no steps yet: to show, not to follow. At most three are ever asked:
  `engine`, `view`, `platforms`. They come one at a time,
  `remaining` counts them. The last one never holds the plan back: it is then in `questions`, with the status `planned`.
- **Finished.** `planned` has steps, except for a part alone (`scope`): suggestions only.
- **Choices.** One way to give them, no argument of their own: `answers` takes `engine`, `view`, `template`, `kits` (one entry per kit) and `platforms`, 40 at most. An unknown choice
  ends the job with `game.unknown_choice`, two views that exclude each other with `game.choice_conflict`: free.
- **The key.** A refusal given before a job exists uses no key: the same call goes again with it. A job that ended as failed has
  used it: a new one.
- **Version.** A build of a branch, `develop@<build>` as `sdk_list` writes it, is taken as its branch: the plan is made on the current
  build, and a warning says so.
- **Not covered.** The agent compares the request and the suggestions: what nothing covers is told to the user, never invented.
- **Engine.** Without the choice `engine`, it is read in the request. A request that clearly asks for Godot, Unreal or Unity gives `coming_soon`. A
  mere mention never does: the plan is made for GripForge with a warning, or a question is asked.
- **What the account may do** is read by the server from the account. No argument says it, and an unknown one is refused.
- **A failure** ends the job with the error `game.plan_failed`: `charged` is 0.
- **Limit.** The tool has the scope `spend`, even for what is free: a key that only reads cannot have a plan in this version.

**Français.** Faire un jeu : son plan, puis le SDK GripForge sur le poste de l'utilisateur. Les trois outils du SDK sont locaux : le
serveur hébergé n'en liste aucun. Ils ne demandent pas de clé et n'envoient rien. Le plan est fait par le serveur hébergé, avec
une clé.

`game_plan` prépare un jeu depuis peu ou beaucoup de mots, ou un plan à compléter. Il est prévu : aucun serveur ne le donne encore.
Il rend ce que rend `generation_start`, un `job` ou une `confirmation`, avec les mêmes règles d'argent : voir
[create](../create/README.md). Le plan est dans `result.values` du travail, à la forme `planned` de
[game.schema.json](../../shapes/game.schema.json) ; un plan seulement calculé peut revenir déjà fini.

En deux appels, gratuits. D'abord la demande, avec `calculated_only` : le plan porte `suggestions` (templates et kits, avec leur
raison), et `question` dit ce qu'on ne sait pas. Le serveur ne devine rien dans le texte : l'agent lit la demande, choisit, demande à
l'utilisateur, et rappelle avec les choix dans `answers` (`engine`, `view`, `template`, `kits`, une entrée par kit, `platforms` ; 40 au
plus). Le serveur ajoute ce que ces kits exigent, le socle jouable et les étapes. Un plan rédigé par un modèle reste une option, utile
surtout au site : seul `mode: full` avec le choix `view`, sans `calculated_only`, peut coûter. Une question vient
toujours avant un coût : sans `view`, la réponse est la gratuite, quoi qu'on ait demandé ; avec, une réponse
gratuite peut encore demander un moteur resté incertain, le plan rédigé jamais. Il est fait pour GripForge, et pour le web si aucune
plateforme n'a été dite : `game.platform_web` le dit avec le coût, et en changer est gratuit. Une demande qui nomme un autre moteur, sans le choix `engine`, ne paie
jamais : le plan gratuit part, `game.engine_unclear` le dit et la question du moteur est posée. Tant que le plan rédigé n'est pas ouvert, le
demander rend `validation.failed` sur `/calculated_only`. Sont gratuits, sans rien à confirmer : `calculated_only`, une
portée autre que `all`, `mode: step`, une question, un autre moteur, une demande qui n'est pas un jeu, un plan qui échoue. Une
question vient avec un plan sans étapes, à ne pas suivre. Un choix inconnu finit le travail avec `game.unknown_choice`, deux vues qui
s'excluent avec `game.choice_conflict`. Ce que rien ne couvre se dit à l'utilisateur et ne s'invente pas.

Jusqu'à 20 000 caractères de JSON, `plan` est entier ; au-delà il est null et `summary` donne les étapes, décisions, templates, kits,
kits facultatifs, suggestions et avertissements ; `file` a toujours le plan entier. La forme `plan` est fermée : elle
nomme chaque champ, et le serveur n'en donne aucun autre, ni ce que le plan a coûté à faire, ni comment le compte paie. `lookIn`, sur un
asset, dit où l'obtenir, dans l'ordre. Aucune suggestion est un résultat normal : l'agent cherche alors dans le catalogue. Aucun état n'est gardé : chaque appel donne toutes
les réponses, avec une nouvelle `idempotency_key`. Un refus rendu avant qu'un travail existe ne consomme pas la clé, un travail fini en
échec la consomme ; la même clé avec d'autres arguments rend `validation.failed`, comme `mode: step` avec une portée autre que `all`.
`develop@<build>` est lu comme sa branche, et un avertissement dit que le plan est fait sur le build courant. Sans le choix `engine`, le moteur est lu dans la demande : une demande claire de Godot, Unreal ou Unity rend `coming_soon`, une simple mention jamais. Ce que le compte permet est lu par le serveur : aucun argument ne le dit, et un argument inconnu est refusé.
Limite : l'outil a la portée `spend`, même pour ce qui est gratuit ; une clé qui ne fait que lire n'a pas de plan dans cette version.

**Le SDK.** `sdk_list` lit les versions qui existent, celles
installées et les jeux en cours ; `sdk_download` télécharge une version, la vérifie et l'installe, seulement quand
l'utilisateur le demande ; `sdk_run` lance une commande du SDK (`list`, `new`, `check`, `demo`), et arrête une démo.

**Une seule place pour chaque chose.** Toute commande qui touche un projet est dans le SDK, dans son `bin/sdk`. `sdk_run`
transmet la commande et rend la réponse telle quelle, dans `result` : son format est celui du SDK, écrit dans
`tools/workbench/schema/sdk-output.schema.json` de chaque version. Un refus du SDK est une réponse, avec `ok` faux et son
propre `code` ; une erreur de ce contrat (`sdk.command_failed`) veut dire qu'il n'y a pas eu de réponse.
