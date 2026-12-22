# shapes

Results that several tools share, as JSON Schema. A tool uses one with
`{ "$ref": "../../shapes/job.schema.json#/$defs/jobResult" }`; the reference is replaced by the shape before
the tool is served.

| File                           | Definitions                                                                                   |
| ------------------------------ | --------------------------------------------------------------------------------------------- |
| [job](job.schema.json)         | `jobResult`: what every long tool returns at once. `job`: its state, read again with `job_id` |
| [error](error.schema.json)     | `errorResult`: a tool that fails returns it as a normal result marked as an error             |
| [warning](warning.schema.json) | `warnings`: advice in a result that succeeded. It never blocks                                |
| [quote](quote.schema.json)     | `quoteResult`: the cost before anything starts. `cost` is null when the account sees no cost  |
| [asset](asset.schema.json)     | `asset`: an asset, named the same way everywhere                                              |
| [page](page.schema.json)       | `cursor` and `nextCursor`: reading a long list page by page                                   |

`jobResult` also has `url`, `opened` and `expires_at`: they are present only for a job of kind `studio`.
A finished job has `result.assets`, empty when nothing was created, and `result.values` for a generator that
only gives values. `values` is an open object: its content belongs to the generator, not to the shape.

**Français.** Les résultats que plusieurs outils partagent, en JSON Schema. Un outil en utilise un par
`$ref` ; la référence est remplacée par la forme avant que l'outil soit servi. `jobResult` est rendu tout de
suite par chaque outil long, `errorResult` par un outil qui échoue, `warnings` accompagne une réussite sans
jamais bloquer, `quoteResult` donne le coût avant tout lancement (`cost` est null quand le compte ne voit pas
de coût). `url`, `opened` et `expires_at` ne sont présents que pour un travail de type `studio`. Un travail terminé a `result.assets`, vide quand rien n'a
été créé, et `result.values` pour un générateur qui ne rend que des valeurs : un objet ouvert, dont le contenu
appartient au générateur et non à la forme.
