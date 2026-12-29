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

| Request                                                                   | What it costs                                           |
| ------------------------------------------------------------------------- | ------------------------------------------------------- |
| `calculated_only`, a `scope` other than `all`, a question of `mode: step` | nothing, and nothing to confirm                         |
| Another engine, a request that is not a game, a plan that fails           | nothing, and nothing to confirm                         |
| `mode: full`, or the answer to an option that has `paid`                  | the weekly usage, or a cost to confirm before it starts |

- **Size.** Up to 20,000 characters of JSON, `plan` is whole. Beyond, it is null and `summary` gives the steps, the decisions, the
  templates and the kits. `file` always has the whole plan. It is the limit that the contract sets on an answer in an example.
- **Step by step.** No state is kept: each call gives every answer so far, with a new `idempotency_key`. The same key with
  other arguments answers `validation.failed`, on `/idempotency_key`. `mode: step` with a `scope` other than `all` does too.
- **Question.** The calculated plan, partial, always comes with it: to show, not to follow.
- **The key.** A refusal given before a job exists uses no key: the same call goes again with it. A job that ended as failed has
  used it: a new one.
- **Version.** A build of a branch, `develop@<build>` as `sdk_list` writes it, is taken as its branch: the plan is made on the current
  build, and a warning says so.
- **Not clear.** `mode: full` takes `answers` too. When the engine is not clear or two choices contradict each other, no model is
  called: the answer is free, with the status `question`, a partial plan, `question` and the other ones in `questions`. The user
  answers, then the same request goes again with `answers`. A cost confirmed for this call is not charged. With `planned`, `questions` holds what may still be said.
- **Not covered.** `not_covered` names what the plan advises nothing for: the agent says it, and invents nothing.
- **Engine.** Left out, it is read in the request. A request that clearly asks for Godot, Unreal or Unity gives `coming_soon`. A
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
[game.schema.json](../../shapes/game.schema.json) ; un plan seulement calculé peut revenir déjà fini. Sont gratuits, sans rien à
confirmer : `calculated_only`, une portée autre que `all`, une question du pas à pas, un autre moteur, une demande qui n'est pas un
jeu, un plan qui échoue (`game.plan_failed`, `charged` à 0). Peuvent coûter : `mode: full`, et la réponse à une option marquée `paid`.
Jusqu'à 20 000 caractères de JSON, `plan` est entier ; au-delà il est null et `summary` donne les étapes, les décisions, les
templates et les kits ; `file` a toujours le plan entier. Pas à pas, aucun état n'est gardé : chaque appel donne toutes les réponses,
avec une nouvelle `idempotency_key`, et une question vient toujours avec le plan calculé, partiel ; un refus rendu avant qu'un
travail existe ne consomme pas la clé, un travail fini en échec la consomme ; `develop@<build>` est lu comme sa branche, et un
avertissement dit que le plan est fait sur le build courant ; la même clé avec d'autres arguments rend `validation.failed`, comme `mode: step` avec une portée
autre que `all`. `mode: full` accepte aussi `answers` : si le moteur n'est pas clair ou si deux choix se contredisent, aucun modèle n'est
appelé, et la réponse est gratuite, même si un coût avait été confirmé pour cet appel, au statut `question`, avec un plan partiel, `question` et les autres dans `questions`.
`not_covered` nomme ce pour quoi le plan ne conseille rien : l'agent le dit et n'invente rien. Sans `engine`, le moteur est lu dans la demande : une demande claire de Godot, Unreal ou Unity rend `coming_soon`, une
simple mention jamais. Ce que le compte permet est lu par le serveur : aucun argument ne le dit, et un argument inconnu est refusé.
Limite : l'outil a la portée `spend`, même pour ce qui est gratuit ; une clé qui ne fait que lire n'a pas de plan dans cette version.

**Le SDK.** `sdk_list` lit les versions qui existent, celles
installées et les jeux en cours ; `sdk_download` télécharge une version, la vérifie et l'installe, seulement quand
l'utilisateur le demande ; `sdk_run` lance une commande du SDK (`list`, `new`, `check`, `demo`), et arrête une démo.

**Une seule place pour chaque chose.** Toute commande qui touche un projet est dans le SDK, dans son `bin/sdk`. `sdk_run`
transmet la commande et rend la réponse telle quelle, dans `result` : son format est celui du SDK, écrit dans
`tools/workbench/schema/sdk-output.schema.json` de chaque version. Un refus du SDK est une réponse, avec `ok` faux et son
propre `code` ; une erreur de ce contrat (`sdk.command_failed`) veut dire qu'il n'y a pas eu de réponse.
