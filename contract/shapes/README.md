# shapes

Results that several tools share, as JSON Schema. A tool uses one with
`{ "$ref": "../../shapes/job.schema.json#/$defs/startedResult" }`; the reference is replaced by the shape before
the tool is served.

| File                               | Definitions                                                                                                |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| [job](job.schema.json)             | `startedResult`: what a tool that starts a job returns at once. `jobResult`: its state, read with `job_id` |
| [error](error.schema.json)         | `errorResult`: a tool that fails returns it as a normal result marked as an error                          |
| [warning](warning.schema.json)     | `warnings`: advice in a result that succeeded. It never blocks                                             |
| [quote](quote.schema.json)         | `quoteResult`: the cost before anything starts. `cost` is null when the account sees no cost               |
| [asset](asset.schema.json)         | `asset`: an asset, named the same way everywhere                                                           |
| [open](open.schema.json)           | `openResult`: a page to open for the user, and a job when GripForge can follow what they do there          |
| [generator](generator.schema.json) | `generator`: what a list and a page say of a generator. `id` and `params`: the arguments that ask for one  |
| [upload](upload.schema.json)       | The arguments that say what an uploaded file becomes, the same in the two packages                         |
| [page](page.schema.json)           | `cursor` and `nextCursor`: reading a long list page by page                                                |

`startedJob` has the same fields as `job`, but does not detail `result` and `error`: `job_get` does, once for every tool.

In an error, `fields` goes from the path of a value in the arguments (`/params/type`) to its messages.
`openResult` always has `job`: null for a normal page of the site, that nothing can follow.
A finished job has `result.assets`, empty when nothing was created, and `result.values` for a generator that
only gives values. `values` is an open object: its content belongs to the generator, not to the shape.

**Français.** Les résultats que plusieurs outils partagent, en JSON Schema. Un outil en utilise un par
`$ref` ; la référence est remplacée par la forme avant que l'outil soit servi. `startedResult` est rendu tout de
suite par un outil qui lance un travail : les mêmes champs que `jobResult`, sans le détail de `result` ni de `error`, que seul `job_get` décrit ; `errorResult` par un outil qui échoue, `warnings` accompagne une réussite sans
jamais bloquer, `quoteResult` donne le coût avant tout lancement (`cost` est null quand le compte ne voit pas
de coût). `openResult` est une page à ouvrir pour l'utilisateur ; son `job` est null pour une page normale du site, que rien ne peut suivre.
`generator` décrit un générateur et les deux arguments qui en demandent un, `upload` les arguments qui disent ce que devient un fichier envoyé.
Dans une erreur, `fields` va du chemin d'une valeur dans les arguments (`/params/type`) à ses messages. Un travail terminé a `result.assets`, vide quand rien n'a
été créé, et `result.values` pour un générateur qui ne rend que des valeurs : un objet ouvert, dont le contenu
appartient au générateur et non à la forme.
