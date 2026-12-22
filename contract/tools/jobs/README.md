# jobs

Everything that takes time: generations, imports, studio sessions. Planned: GripForge does not serve them yet.

- [job_get](job_get.tool.json): the state of one job, then its result or its error. Wait `poll_after_s` between
  two readings. A result always has `assets`; it has `values` when the generator creates no asset.
- [job_list](job_list.tool.json): the jobs of the space, in progress or finished.

**Français.** Tout ce qui dure : générations, imports, sessions de studio. Prévus : GripForge ne les sert pas
encore. [job_get](job_get.tool.json) donne l'état d'un travail, puis son résultat ou son erreur ; attendre
`poll_after_s` entre deux lectures. Un résultat a toujours `assets` ; il a `values` quand le générateur ne crée
aucun asset. [job_list](job_list.tool.json) donne les travaux de l'espace, en cours ou
terminés.
