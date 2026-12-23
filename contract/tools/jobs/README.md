# jobs

Everything that takes time: generations, imports, studio sessions. Planned: GripForge does not serve them yet.

- [job_get](job_get.tool.json): the state of one job, then its result or its error. Wait `poll_after_s` between
  two readings. A result always has `assets`; it has `values` when the generator creates no asset.
  A failed job has `error`, and `charged` says what it cost. Its `how_to_fix` never asks to start again alone.
- [job_list](job_list.tool.json): the jobs of the space. Generations stay listed. An import is listed for sure only
  while its file is converted and for 15 minutes after; one that needed no conversion may not be listed at all. Its
  asset is found with `asset_search`. A studio session is forgotten after about 90 days.

**Français.** Tout ce qui dure : générations, imports, sessions de studio. Prévus : GripForge ne les sert pas
encore. [job_get](job_get.tool.json) donne l'état d'un travail, puis son résultat ou son erreur ; attendre
`poll_after_s` entre deux lectures. Un résultat a toujours `assets` ; il a `values` quand le générateur ne crée
aucun asset. Un travail en échec a `error`, et `charged` dit ce qu'il a coûté ; sa consigne ne demande jamais de relancer
seul. [job_list](job_list.tool.json) donne les travaux de l'espace. Les générations restent listées. Un import n'est
listé à coup sûr que pendant la conversion de son fichier et 15 minutes après ; sans conversion, il peut ne pas l'être du
tout : retrouver son asset avec `asset_search`. Une session de studio est oubliée après environ 90 jours.
