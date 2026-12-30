# shapes

Results that several tools share, as JSON Schema. A tool uses one with
`{ "$ref": "../../shapes/job.schema.json#/$defs/jobResult" }`; the reference is replaced by the shape before
the tool is served.

| File                               | Definitions                                                                                                                                                                                                                                                                  |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [job](job.schema.json)             | `jobResult`: what every long tool returns at once. `job`: its state, read again with `job_id`                                                                                                                                                                                |
| [error](error.schema.json)         | `errorResult`: a tool that fails returns it as a normal result marked as an error                                                                                                                                                                                            |
| [warning](warning.schema.json)     | `warnings`: advice in a result that succeeded. It never blocks                                                                                                                                                                                                               |
| [spend](spend.schema.json)         | `spendResult`: the job started, or `confirmation`: a cost to announce first, and nothing started                                                                                                                                                                             |
| [asset](asset.schema.json)         | `asset`: an asset, named the same way everywhere                                                                                                                                                                                                                             |
| [open](open.schema.json)           | `openResult`: a page to open for the user, and a job when GripForge can follow what they do there                                                                                                                                                                            |
| [generator](generator.schema.json) | `generator`: what a list and a page say of a generator. `id` and `params`: the arguments that ask for one                                                                                                                                                                    |
| [upload](upload.schema.json)       | The arguments that say what uploaded files become, and what each one is, the same in the two packages                                                                                                                                                                        |
| [page](page.schema.json)           | `cursor` and `nextCursor`: reading a long list page by page                                                                                                                                                                                                                  |
| [project](project.schema.json)     | `project`: a project of "My assets", a folder that sorts assets. Not a game                                                                                                                                                                                                  |
| [member](member.schema.json)       | `member`, `invitation`: the team of a space. `invitationPreview`: one that `member_save` shows, made or not                                                                                                                                                                  |
| [media](media.schema.json)         | `media`: an image or a video of an asset page                                                                                                                                                                                                                                |
| [game](game.schema.json)           | `planned`: what a job of `game_plan` gives, `gripforge.game-planned/1`, read in `result.values` of a job                                                                                                                                                                     |
|                                    | `game`, `details`, `page`, `publication`, `target`: a game kept on GripForge. `buildParams`, `built`: what `game.build` takes and gives. `sources`: what to draw from. `notes`: what is simplified, postponed or assumed. `gitAccess`: what the local program alone receives |
| [place](place.schema.json)         | `shown`: what a user showed on an image or a 3D model, `gripforge.place/1`, read in `result.values` of a job                                                                                                                                                                 |
| [server](server.schema.json)       | `state`, `settings`, `machines`, `estimate`, `usage`, `logs`, `backups`, `download`: the hosted server of a game, with the names of the site. No tool points to it, so `tools/list` does not carry it: [game](../tools/game/README.md) says which one is given when          |

In an error, `fields` goes from the path of a value in the arguments (`/params/type`) to its messages.
The error of a tool is a `refusal`: the fields of `error`, and three more for a game that could not be merged (`pieces`, `pieces_total`,
`problems`). A job only has `error`, so `tools/list` does not carry them.
`openResult` always has `job`: null for a normal page of the site, that nothing can follow.
`spendResult` always has `job` and `confirmation`, and one of them is null: a tool that may spend either starts, or announces
what it would cost and waits for a second call. The schema itself refuses both together, and neither (`if`, `then`, `else`). See
[create](../tools/create/README.md).
A finished job has `result.assets`, empty when nothing was created, and `result.values` for a generator that
only gives values, or for the analysis of files before an import. `values` is an open object: its content belongs to the generator, not to the shape.
One content of `values` has a shape of its own: `shown` of [place](place.schema.json), the place that a user showed in the page
opened by `studio_open` with the tab `place`. It has three closed forms: on an image, on a 3D model, or nothing shown and why. No
tool points to it, so `tools/list` does not carry it: [the guide](../../docs/guides/en/place.md) describes each field, and the
examples of `job_get` are held against it.

`planned` of [game](game.schema.json) is another one: a plan, a question or an engine that is not open yet. The examples of
`game_plan` are held against it: see [game](../tools/game/README.md).

In `tools/list`, only `job_get` says what each field of a job and of a warning holds, and only `generation_start` what each field of
a `confirmation` holds. An asset too is described by `job_get` alone. `parts` of a `confirmation` gives the price of each thing when several
are paid at once, such as the targets of a game. The other tools send a short form that refers to them: see `x-short` in [schema/](../schema/README.md). The answers are the same.

**Français.** Les résultats que plusieurs outils partagent, en JSON Schema. Un outil en utilise un par
`$ref` ; la référence est remplacée par la forme avant que l'outil soit servi. `jobResult` est rendu tout de
suite par chaque outil long, `errorResult` par un outil qui échoue, `warnings` accompagne une réussite sans
jamais bloquer, `spendResult` rend le travail lancé, ou `confirmation` : un coût à annoncer d'abord, rien n'étant
lancé ; le schéma refuse les deux ensemble, et aucun des deux. `openResult` est une page à ouvrir pour l'utilisateur ; son `job` est null pour une page normale du site, que rien ne peut suivre.
L'erreur d'un outil est un `refusal` : les champs d'`error`, et trois autres pour un jeu qui n'a pas pu être fusionné (`pieces`, `pieces_total`,
`problems`). Un travail n'a qu'`error` : `tools/list` ne les porte donc pas.
`project` est un projet de « Mes assets », un dossier qui range des assets, pas un jeu.
`member` et `invitation` décrivent l'équipe d'un espace et ses invitations encore ouvertes, `invitationPreview` l'invitation que montre `member_save`, déjà faite ou non, `media` une image ou une vidéo de la fiche d'un asset.
`generator` décrit un générateur et les deux arguments qui en demandent un, `upload` les arguments qui disent ce que deviennent des fichiers envoyés, et ce qu'est chacun.
Dans une erreur, `fields` va du chemin d'une valeur dans les arguments (`/params/type`) à ses messages. Un travail terminé a `result.assets`, vide quand rien n'a
été créé, et `result.values` pour un générateur qui ne rend que des valeurs, ou pour l'analyse de fichiers avant un import : un objet ouvert, dont le contenu
appartient au générateur et non à la forme. Un contenu de `values` a sa propre forme : `shown` de
[place](place.schema.json), l'endroit qu'un utilisateur a montré dans la page ouverte par `studio_open` avec l'onglet `place`,
en trois formes fermées : sur une image, sur un modèle 3D, ou rien de montré et pourquoi. Aucun outil n'y mène, donc
`tools/list` ne la porte pas : [le guide](../../docs/guides/fr/place.md) décrit chaque champ, et les exemples de
`job_get` lui sont comparés. `planned` de [game](game.schema.json) en est un autre : un plan, une
question, ou un moteur qui n'est pas encore ouvert ; les exemples de `game_plan` lui sont comparés. Dans `tools/list`, seul
`job_get` dit ce que contient chaque champ d'un travail et d'un avertissement, et seul `generation_start` chaque champ d'une
`confirmation`, dont `parts` donne le prix de chaque chose quand plusieurs se paient à la fois, comme les cibles d'un jeu ; les autres outils envoient une forme courte qui y renvoie, voir
`x-short` dans [schema/](../schema/README.md). Les réponses ne changent pas. `server` décrit le serveur hébergé d'un jeu avec les noms du site ; aucun outil n'y
mène, et [game](../tools/game/README.md) dit laquelle de ses formes est donnée, et quand.
