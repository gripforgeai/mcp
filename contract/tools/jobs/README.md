# jobs

Everything that takes time: generations, imports, studio sessions. Available from version 1.0.0, which is not out yet.

- [job_get](job_get.tool.json): the state of one job, then its result or its error. Wait `poll_after_s` between
  two readings. A result always has `assets`; it has `values` when the generator creates no asset, and for a session where
  the user showed a place (`studio_open`, tab `place`): `values` is then `gripforge.place/1`, see
  the recipe `mcp/guides/place` (`docs/guides/en/place.md`). That session ends `succeeded` with the place, or `cancelled` with the reason.
  A failed job has `error`, and `charged` says what it cost. Its `how_to_fix` never asks to start again alone.
  A build of a game that somebody stopped (`game_save`, `stop`, or the site) is `cancelled` with `job.stopped`: `message` says what is kept.
  `created_at` says when a job was asked for, to find the one of yesterday; it may be absent, no server gives it yet.
  `job.lost` may still change: the work can end later, make its asset and be charged. Read the
  job again before anything else.
- [job_list](job_list.tool.json): the jobs of the account of the key, in the space of the key. Those of the other
  members of the space are not there, and `job_get` answers `job.not_found` for them. Generations stay listed. An
  import is listed for sure only while its file is converted and for 15 minutes after; one that needed no
  conversion may not be listed at all. Its asset is found with `asset_search`. A studio session is forgotten after
  about 90 days.

**Français.** Tout ce qui dure : générations, imports, sessions de studio. Disponibles à partir de la version
1.0.0, qui n'est pas encore sortie. [job_get](job_get.tool.json) donne l'état d'un travail, puis son résultat ou
son erreur ; attendre `poll_after_s` entre deux lectures. Un résultat a toujours `assets` ; il a `values` quand le
générateur ne crée aucun asset, et pour une session où l'utilisateur a montré un endroit (`studio_open`, onglet `place`) :
`values` suit alors `gripforge.place/1`, voir la recette `mcp/guides/place` (`docs/guides/fr/place.md`) ; cette session finit
`succeeded` avec l'endroit, ou `cancelled` avec la raison. Un travail en échec a `error`, et `charged` dit ce qu'il a coûté ; sa consigne ne
demande jamais de relancer seul. La construction d'un jeu que quelqu'un a arrêtée (`game_save`, `stop`, ou le site) est `cancelled` avec `job.stopped` : `message` dit ce qui est gardé. `created_at` dit quand un travail a été demandé, pour retrouver celui d'hier ; il peut manquer,
aucun serveur ne le donne encore. `job.lost` peut encore changer : le travail peut finir plus tard, créer son asset
et être débité. Relire le travail avant toute autre chose. [job_list](job_list.tool.json) donne les travaux du
compte de la clé, dans l'espace de la clé. Ceux des autres membres de l'espace n'y sont pas, et `job_get` rend
`job.not_found` pour eux. Les générations restent listées. Un import n'est listé à coup sûr que pendant la
conversion de son fichier et 15 minutes après ; sans conversion, il peut ne pas l'être du tout : retrouver son
asset avec `asset_search`. Une session de studio est oubliée après environ 90 jours.
