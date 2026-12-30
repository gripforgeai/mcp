# game

Making a game: its plan, the game kept on GripForge, its publication, and the GripForge SDK on the computer of the user. The three tools of the SDK are local: the hosted
server lists none of them. They need no key and send nothing. The plan is made by the hosted server, with a key.

- [game_plan](game_plan.tool.json): plans a game from a few words, many, or a plan to complete.
- [game_list](game_list.tool.json), [game_save](game_save.tool.json), [game_publish](game_publish.tool.json): a game kept on
  GripForge, see below.
- [game_sync](game_sync.tool.json): the same game in a folder of the computer, with Git. Local, with a key.

These five tools are in preview. A server where games are not open yet does not list them, and a call says so. The local program lists
them only when the server does: without a key, it lists none.

- [sdk_list](sdk_list.tool.json): the versions that exist, those installed, the games being played. Reads only.
- [sdk_download](sdk_download.tool.json): downloads a version, checks it, installs it. Only when the user asks.
- [sdk_run](sdk_run.tool.json): runs a command of the SDK (`list`, `new`, `check`, `demo`, `export`), and stops a demo.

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

## A game on GripForge

Four tools, and no more: reading, changing, publishing, and the folder of the computer. `command` chooses what `game_save` and
`game_sync` do, as in `sdk_run`: seven tools of one action each would only weigh on the list that every agent loads.

- **Not a project.** `project_list` and `project_save` are about "My assets", folders that sort assets. A game is a `game_id`.
- **`base`.** Accepting a branch and going back both change what the user looked at: they carry the `head` that was seen, and the
  server refuses them when it is no longer that one. Neither erases anything.
- **Building and changing** have no tool: `game.build` is a generator like any other, with `generation_start`, its cost and its job.
  `buildParams` and `built` of [game.schema.json](../../shapes/game.schema.json) are its `params` and its `result.values`. Except for
  the first build of an empty game, the result is a branch that the user accepts.
- **The page of a game** (title, summary, description, images and videos) has no tool of its own: `game_list` reads it in `details.page`, and
  `game_save` changes it with `present`. `page.media` takes the same items as `media` of `asset_update`, with the same refusals, and one of its
  own for a full page: `game_presentation.media_limit`. The page is kept beside the game: no cost, no version, nothing to publish again. An image
  taken off is deleted for good, which is why `game_save` says it is destructive. Fixtures of `games`: `$fixture.gamemedia` and
  `$fixture.gamemedia2` are two images of the page of `$fixture.game`.
- **`sources`**, in `game_plan` and `game.build`: other games and assets of the user to draw from. Read, never changed.
- **Online.** Publishing gives the archive, and the agent then offers `share`: nothing goes online by itself. `game_save` with `share` puts the web version of the game online, `unshare` takes it off: both are
  free, and both wait for a clear yes. `share` makes the game public, so the key also needs the scope `publish`; so does `present` while the game is online, as everybody sees its page. `unshare` stays in `write`. `play_url` is null as long as the game is not online. `studio.web_missing`: the web version of the game as
  it is now is not ready. `studio.share_unavailable`: the server cannot put games online yet.
- **Preview.** `game_save` with `preview` answers `preview`: a link of one hour to try the game as it is now, built once per commit, free. The
  link needs no account, so whoever has it can play; it is never made longer, a new one closes it. One build at a time in a workspace
  (`game.preview_running`) and 10 a day (`rate.limited`). It is no version: `share`, `game_publish` and `game_list` never see it. `write` is enough.
- **`details.clone`.** What `game_sync` would answer, known beforehand: `allowed`, `can_push`, the `reason` and the `url`. `unlock_credits` is null as
  long as no price is set: unlocking is then unavailable, never free.
- **`game_project.merged_to_try`.** A warning of `accept`: the change is merged, and both sides took the same name or the same key somewhere. `message` says where.
- **`stop`.** `game_save` ends the build under way of the game, whoever started it in the space: this program, the site, another agent. It answers once
  the stop is written: nothing more starts by itself. The steps already done stay in the game, or in the branch of the change. A change that is ready, and waits for a yes, is not touched. Nothing under way: `studio.nothing_to_stop`. Still starting: `studio.build_starting`, to call again a moment later. The key needs `write`; a key kept to one project stops that one
  only. The session of an embedded page does not call this tool.
- **`details.playtest`.** The automatic try of the last work, or null. `passed` only says that the game starts and that the hero moves. `not_played` is
  no fault of the game, and asks for no correction. `message` is in the language of the caller. A server may leave the field out: it is not required.
- **`game.simpler`.** A warning of `game_plan` and `generation_start`: `message` lists what is simpler or postponed. It is
  told to the user, and nothing is asked.
- **Publishing.** The game as it is now: the server freezes its commit and numbers the version, so neither is an argument. One
  archive, several targets among `web`, `windows`, `macos`, `linux`, `apk`, `aab`, `server`. `game_list` gives the state and the price of each: only the
  server says which ones are open. The others are `unavailable`, with a `reason` (coming soon, no price yet, service down), never free. The price of each target asked for is in
  `confirmation.parts`, their sum in `credits`, and the offer holds for 15 minutes. As long as the game has not changed, another target completes the same
  version and only that one is paid. Always in credits here: `game.first_free` says that the first game for the web is free on the site,
  and gives the link. Sending the same `confirm` twice pays once, so there is no `idempotency_key`.
- **`server`**, a target of `game_publish`: the online server of a game that has one, where servers are open. Paid and agreed to like the others, never in the archive.
  Where it is not open, `game_list` does not show it and asking for it is refused with `game.export_soon`. `share` without it puts the game online with the warning
  `studio.server_absent`; it is refused, `studio.server_missing`, only when the version online already has a server, whose players would lose it.
- **A target that fails** does not take the others with it: it has a `reason`, one of the `game.export_…` codes of
  [errors.json](../../errors.json), and its credits are given back.
- **No game is refused for being too ambitious.** What is assumed, simplified or postponed comes with the free plan (`assumptions` and `later`, beside `plan`, so that a plan
  too long to be given still has them), what is left undone in `later` and the `steps` of the result (`partial`: it plays, parts wait). `notes`, optional in a `confirmation`, is the place to say it again beside
  the cost.
- **With the subscription, planning, making and changing a game show no price and wait for no agreement.** A cost is
  confirmed only when the answer has `confirmation`. The
  agent never starts a 3D generation by itself for a game: assets of the community, of the user, or a simple shape.
- **What the key needs.** `game_sync` has its own scopes, which `read` and `write` do not hold: `project_read` to take a game (on the site, "Get
  my games"), and `project_write` too to send it ("Send my games"). A refusal, `auth.scope`, names what is missing.
- **Its server.** `server` of `game_list` reads it, the `…_server` commands of `game_save` act on it: no tool of its own, as the list of tools
  is at its ceiling. The answers keep the names of the site, in [server.schema.json](../../shapes/server.schema.json): `server` and `estimate` are open objects in `tools/list`,
  and the tests hold every example against that shape. `game_list` gives, by the value of `server`, `state`, `machines`, `usage`, `logs` or
  `backups` (`download` with `backup_id`), and `details` is null. `game_save` always gives `state`.
- **Two calls for what may cost or replace.** `start_server`, `set_server` and `restore_server` do nothing without `confirm`: the answer has
  `confirm`, and `estimate` for the first two, so `set_server` is also the way to price any settings. A `confirm` works once, for 10 minutes, for the same account, workspace, game and arguments, at the same
  price, with the same settings and the server in the same state: otherwise nothing is done, and the answer is a new announcement. `start_server` on a server already open answers its state, and nothing more is paid. Every change of a setting takes this way, a lower limit too: there is
  no rule to guess. `stop_server` and `back_up_server` act at once, and cost nothing.
- **The first yes.** Nobody opens a server before the user has accepted its cost, which is the yes to `set_server`: until then `needsAgreement` is true, `start_server` answers `server.agreement_needed`, and `share` stays free and gives that code
  as a warning. A price that goes up is asked again.
- **What these commands need.** `write`, and `spend` too for `start_server` and `set_server`, even without `confirm`. The `cost` of `game_save` stays `free`: no call is charged, the server is, by the hour that it is open.
  An agent never buys credits.
- **Data set `servers`**, for the examples: `games`, where `$fixture.game` has a server that is off, `$fixture.backup` is one of its backups, and the server of `$fixture.opengame` is ready.
- **Who may.** Having the project on a computer takes the subscription, or that game unlocked with credits on the site: otherwise `game.subscriber_only`.
  A game made for free is not cloned: `game.free_not_cloned`. The server decides, says why in `message` and where in `url`. An agent never pays for the
  unlocking.

**The right to use Git.** `game_sync` asks `POST <address of the server>/games/<game_id>/git`, with the key, for `{ "access": "read" }`
or `{ "access": "write", "branch": "moat" }`. The answer is `gitAccess` of [game.schema.json](../../shapes/game.schema.json), a refusal is
`errorResult` of [error.schema.json](../../shapes/error.schema.json) with an HTTP status that is not 200. It is not a tool, because an
agent reads the result of a tool, and so does the journal of its client. Git sends the token as the password of `Basic`, with any name.

**Français.** Faire un jeu : son plan, le jeu gardé sur GripForge, sa publication, puis le SDK GripForge sur le poste de l'utilisateur. Les trois outils du SDK sont locaux : le
serveur hébergé n'en liste aucun. Ils ne demandent pas de clé et n'envoient rien. Le plan est fait par le serveur hébergé, avec
une clé.

`game_plan` prépare un jeu depuis peu ou beaucoup de mots, ou un plan à compléter. Il est en préversion, comme les quatre autres outils d'un jeu : un serveur où les jeux ne sont pas encore ouverts ne les liste pas, et un appel le dit.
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

**Un jeu sur GripForge.** Quatre outils, pas plus : lire (`game_list`), modifier (`game_save`), publier (`game_publish`), et le dossier du
poste (`game_sync`, local, avec une clé). `command` choisit ce que font `game_save` et `game_sync`, comme dans `sdk_run`. Tous sont
prévus : le serveur ne les donne pas encore. Un jeu n'est pas un projet de « Mes assets ». `base` porte le `head` que l'utilisateur a vu,
et le serveur refuse si ce n'est plus celui-là ; aucune version n'est jamais effacée. La page d'un jeu (titre, résumé, description, images,
vidéos) n'a pas d'outil à elle : `game_list` la lit dans `details.page`, `game_save` la change avec `present`, et `page.media` prend les mêmes
éléments que `media` d'`asset_update`, avec les mêmes refus, plus `game_presentation.media_limit` pour une page pleine. Elle est gardée à côté du
jeu : sans coût, sans version, rien à republier. Une image retirée est supprimée définitivement : c'est pourquoi `game_save` se dit
destructeur. Dans `games`, `$fixture.gamemedia` et `$fixture.gamemedia2` sont deux images de la page de `$fixture.game`. Construire et modifier n'ont pas d'outil : `game.build` est un
générateur, avec `generation_start` ; `buildParams` et `built` de [game.schema.json](../../shapes/game.schema.json) sont ses `params` et ses
`result.values`, et sauf pour la première construction d'un jeu vide, le résultat est une branche à accepter. `sources` nomme les autres
jeux et les assets où puiser : lus, jamais modifiés. Une publication est le jeu tel qu'il est
maintenant : le serveur fige le commit et numérote la version, donc aucun des deux n'est un argument. Une archive, plusieurs cibles parmi `web`,
`windows`, `macos`, `linux`, `apk`, `aab`, `server`. `game_list` donne l'état et le prix de chacune : le serveur seul dit lesquelles sont ouvertes, les autres
sont `unavailable`, avec une `reason` (bientôt, pas encore de prix, service arrêté), jamais gratuites. Le prix de chaque cible demandée est dans `confirmation.parts`, et l'offre vaut
15 minutes. Tant que le jeu n'a pas changé, une autre cible complète la même version et se paie seule. Toujours en crédits ici : `game.first_free`
dit que le premier jeu pour le web est gratuit sur le site, avec le lien. Le même `confirm` envoyé deux fois paie une fois : pas
d'`idempotency_key`. Une cible qui échoue a une `reason`, un des codes `game.export_…`, et ses crédits sont rendus. Aucun jeu n'est refusé
parce qu'il est trop ambitieux : ce qui est supposé, simplifié ou reporté vient avec le plan
gratuit (`assumptions` et `later`, à côté de `plan`, donc aussi quand il est trop long pour être donné), ce qui n'est pas fait dans `later` et les `steps` du résultat (`partial` : il se joue, des parties attendent), et `notes`, facultatif dans une
`confirmation`, le redit à côté du coût.

**En ligne.** Publier donne l'archive, puis l'agent propose `share` : rien n'est mis en ligne tout seul. `game_save` avec `share` met la version web du jeu en ligne, `unshare` la retire : les deux sont gratuits et
attendent un oui clair. `share` rend le jeu public : la clé doit avoir aussi la portée `publish` ; `present` aussi tant que le jeu est en ligne, car tout le monde voit sa page. `unshare` reste en `write`. `play_url` est null tant que le jeu n'est pas en ligne. `studio.web_missing` : la version web du jeu tel qu'il est maintenant
n'est pas prête. `studio.share_unavailable` : le serveur ne peut pas encore mettre de jeu en ligne. `details.clone` dit d'avance ce que `game_sync`
répondrait : `allowed`, `can_push`, la `reason` et l'`url` ; `unlock_credits` est null tant qu'aucun prix n'est fixé, et le déblocage est alors
indisponible, jamais gratuit. `game.simpler`, avertissement de `game_plan` et `generation_start` : `message` liste ce qui est
plus simple ou reporté. Le dire à l'utilisateur, sans rien demander.
`server`, cible de `game_publish` : le serveur en ligne d'un jeu qui en a un, là où les serveurs sont ouverts. Payé et accepté comme les autres, jamais dans l'archive. Là où il
n'est pas ouvert, `game_list` ne le montre pas et le demander est refusé avec `game.export_soon`. Sans lui, `share` met le jeu en ligne avec l'avertissement
`studio.server_absent` ; le refus `studio.server_missing` n'arrive que si la version en ligne a déjà un serveur, que ses joueurs perdraient.
`game_project.merged_to_try`, avertissement d'`accept` : le changement est fusionné, et les deux côtés ont pris le même nom ou la même touche quelque part. `message` dit où.
`stop`, de `game_save`, met fin à la construction en cours du jeu, qui que ce soit qui l'ait lancée dans l'espace : ce programme, le site, un autre agent. La réponse vient une fois
l'arrêt écrit : plus rien ne part tout seul. Les étapes déjà faites restent dans le jeu, ou dans la branche de la modification. Une modification prête, qui attend un oui, n'est pas touchée. Rien en cours : `studio.nothing_to_stop`. Encore en train de démarrer : `studio.build_starting`, à rappeler un instant après. La clé a besoin de `write` ; limitée à un projet, elle n'arrête
que celui-là. La session d'une page intégrée n'appelle pas cet outil.
`details.playtest` : l'essai automatique du dernier travail, ou null. `passed` dit seulement que le jeu démarre et que le héros bouge. `not_played` n'est
pas un défaut du jeu et n'appelle aucune correction. `message` est dans la langue de l'appelant. Un serveur peut ne pas rendre ce champ : il n'est pas exigé.

Avec l'abonnement, planifier, faire et modifier un jeu ne montrent aucun prix et n'attendent aucun accord. Un coût ne se confirme que si la réponse porte `confirmation`.
L'agent ne lance jamais de lui-même une génération 3D pour un jeu : assets de la communauté, de l'utilisateur, ou une forme simple.

`game_sync` demande le droit d'utiliser Git par `POST <adresse du serveur>/games/<game_id>/git`, avec la clé : `{ "access": "read" }` ou
`{ "access": "write", "branch": "moat" }`. La réponse est `gitAccess`, un refus est `errorResult` avec un statut HTTP autre que 200. Ce
n'est pas un outil : un agent lit le résultat d'un outil, et le journal de son client aussi. Git envoie le jeton comme mot de passe
`Basic`, avec n'importe quel nom. La clé doit avoir `project_read` pour prendre un jeu (sur le site, « Récupérer mes jeux »), et `project_write`
en plus pour l'envoyer (« Envoyer mes jeux ») : `read` et `write` ne les contiennent pas, et le refus `auth.scope` nomme ce qui manque. Il faut l'abonnement, ou le
déblocage de ce jeu en crédits, sur le site : sinon `game.subscriber_only`. Un jeu fait gratuitement ne se clone pas : `game.free_not_cloned`. Le
serveur décide, dit pourquoi dans `message` et où dans `url`. Un agent ne paie jamais ce déblocage.

**Son serveur.** `server`, de `game_list`, le lit ; les commandes `…_server` de `game_save` agissent dessus : pas d'outil à lui, car la liste des outils est à son
plafond. Les réponses gardent les noms du site, dans [server.schema.json](../../shapes/server.schema.json) : `server` et `estimate` sont des objets ouverts dans
`tools/list`, et les essais comparent chaque exemple à cette forme. `start_server`, `set_server` et `restore_server` ne font rien sans `confirm` : la réponse
porte `confirm`, et `estimate` pour les deux premiers ; `set_server` sert donc aussi à estimer n'importe quels réglages. Un `confirm` sert une fois, pendant 10 minutes, pour le même compte, le même espace, le même jeu et les mêmes arguments, au même
prix, avec les mêmes réglages et le serveur dans le même état : sinon rien n'est fait, et la réponse est une nouvelle annonce. `start_server` sur un serveur déjà ouvert rend son état, et rien de plus n'est payé. Tout changement de réglage passe par là, même une limite
abaissée. `stop_server` et `back_up_server` agissent tout de suite, et ne coûtent rien. Personne n'ouvre un serveur avant que l'utilisateur ait accepté son coût, par le oui à
`set_server` : jusque-là `needsAgreement` est vrai, `start_server` répond `server.agreement_needed`, et `share` reste gratuit et rend ce code en avertissement. Un prix qui monte est redemandé. La clé a besoin de `write`, et de `spend` en plus pour `start_server` et
`set_server`, même sans `confirm`. Le `cost` de `game_save` reste `free` : aucun appel n'est débité, c'est le serveur qui l'est, par heure d'ouverture. Un agent n'achète jamais de crédits. Le jeu de données
`servers` est `games`, où `$fixture.game` a un serveur éteint, `$fixture.backup` est une de ses sauvegardes, et le serveur de `$fixture.opengame` est en service.

**Le SDK.** `sdk_list` lit les versions qui existent, celles
installées et les jeux en cours ; `sdk_download` télécharge une version, la vérifie et l'installe, seulement quand
l'utilisateur le demande ; `sdk_run` lance une commande du SDK (`list`, `new`, `check`, `demo`, `export`), et arrête une démo.

**Une seule place pour chaque chose.** Toute commande qui touche un projet est dans le SDK, dans son `bin/sdk`. `sdk_run`
transmet la commande et rend la réponse telle quelle, dans `result` : son format est celui du SDK, écrit dans
`tools/workbench/schema/sdk-output.schema.json` de chaque version. Un refus du SDK est une réponse, avec `ok` faux et son
propre `code` ; une erreur de ce contrat (`sdk.command_failed`) veut dire qu'il n'y a pas eu de réponse.
