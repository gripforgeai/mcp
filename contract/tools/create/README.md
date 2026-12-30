# create

Generations and asset processes. Available from version 1.0.0, which is not out yet.

1. [generator_list](generator_list.tool.json): what can be generated, or what applies to an asset. `use` is one sentence per
   generator: what it is for and on what it works. It may be absent: no server gives it yet.
2. [generator_get](generator_get.tool.json): the exact parameters of one generator, and what the site recommends.
3. [generation_start](generation_start.tool.json): starts it. The only tool that spends.

## What a start costs, and when it asks

There is no quote, and no step before a start. `generation_start` is called directly, and what pays decides:

| What pays                                    | The first call                                 | What the agent does                                               |
| -------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------- |
| Nothing: the process costs nothing           | starts, and returns `job`                      | follows the job                                                   |
| The weekly usage of the subscription         | starts, and returns `job`                      | follows the job. It does not ask, and does not announce a cost    |
| Purchased credits                            | starts nothing, and returns `confirmation`     | says "this costs 10 credits", and waits for a clear yes           |
| An included creation, of the month or bought | starts nothing, and returns `confirmation`     | says "this costs 1 model, 4 of 5 left", and waits for a clear yes |
| Nothing can pay                              | starts nothing: the error `credits.cannot_pay` | gives its message and its link to the user                        |

After the yes of the user, the second call is the first one again, with the same `idempotency_key`, plus `confirm`: the value
that `confirmation` gave. One yes covers one start. If the cost or what pays changed in between, nothing starts either: the
answer is a new `confirmation`, to announce again. A `confirm` given when nothing is to confirm changes nothing: it starts.
A `confirm` is the yes to one announced cost of one call: one that the server does not know, that is more than one hour old, that already
started a job with another `idempotency_key`, or that comes with another `generator` or other `params`, is never a yes. Nothing
starts, and the answer is a new `confirmation`, to announce again. Nothing outside the weekly usage is ever spent without it.

- `confirmation.pays` is `credits` or `included`. With `credits`, `credits` is the number to say, and nothing is charged above
  it: the charge is made when the work succeeds, in whole credits. With `included`, `units` says what it takes (`count` of a
  `kind`), how many are left now (`left`) and out of how many (`total`).
- `out_of_pack` lists the options asked for that stop an included creation from paying: credits then pay, and the user may
  prefer to drop the option.
- One source pays a generation, never two. The order is a setting of the account: see [space](../space/README.md).
- A subscriber never reads the weekly usage as a number of credits: the `cost` and the `charged` of a job are then null. When the usage comes
  near its limit, the answers carry the warning `credits.quota_near`, with the part used, in percent. It never blocks.

[generation_open](generation_open.tool.json) is the other way: it opens the page of the site with its settings already
chosen, and the user starts it there. The server writes the address. A text to write never goes into it: the warning
`page.not_filled` names what the user must enter. No job follows the page; look with `job_list`.
`asset_id` and `job_id` are for the generators that their descriptions name. With another one, or a `job_id` of another
generator, the answer is `validation.failed`. The job of a 3D model shows its progress, then the model; to edit the
model, use `studio_open`.

One call starts one generator. To chain several (a model, then its game format), start the next one once `job_get` says
that the first succeeded, on its own: each step that costs is announced and confirmed by itself.

`title` and the sentences of `rules` come from GripForge, in the language of the request, English by default. They
are never written here. A wrong parameter gives `generation.invalid_params`, with one entry of `fields` per
parameter: `/params/type`.

A generator that starts from an asset takes a `versionId`: the `version_id` that `asset_get` gives, not the number. Left out,
it starts from the latest version that is ready, which may not be the current one.

A new generator adds no tool: its parameters are read with `generator_get`, and are not copied in this repository.

Most generators create an asset or a new version. Some create none: `result` is then `values`, for example for a
HUD theme or the elements found in a HUD image. The finished job carries them in `result.values`, whose content
depends on the generator: the examples of [job_get](../jobs/job_get.tool.json) show both.

**Français.** Les générations et les traitements d'asset. Disponibles à partir de la version 1.0.0, qui n'est pas
encore sortie.

1. [generator_list](generator_list.tool.json) : ce qui peut être généré, ou ce qui s'applique à un asset. `use` est une phrase
   par générateur : à quoi il sert et sur quoi il marche. Il peut manquer : aucun serveur ne le donne encore.
2. [generator_get](generator_get.tool.json) : les paramètres exacts d'un générateur, et ce que le site conseille.
3. [generation_start](generation_start.tool.json) : lance. Le seul outil qui dépense.

Il n'y a ni devis ni étape avant un lancement : `generation_start` s'appelle directement, et ce qui paie décide. Si le traitement
ne coûte rien, ou si l'usage de la semaine de l'abonnement paie, le premier appel lance et rend `job` : l'agent ne demande rien
et n'annonce aucun coût. Si des crédits achetés ou une création incluse (du mois, ou achetée) paieraient, le premier appel ne
lance rien et rend `confirmation` : l'agent dit « cela coûte 10 crédits », ou « cela coûte 1 modèle, reste 4 sur 5 », et attend un
oui clair. Si rien ne peut payer, l'erreur est `credits.cannot_pay`.

Après le oui de l'utilisateur, le second appel reprend le premier, avec la même `idempotency_key`, plus `confirm` : la valeur
donnée par `confirmation`. Un oui vaut un lancement. Si le coût ou ce qui paie a changé entre-temps, rien n'est lancé non plus :
la réponse est une nouvelle `confirmation`, à annoncer de nouveau. Un `confirm` donné quand rien n'est à confirmer ne change
rien : le travail part. Un `confirm` est le oui à un coût annoncé, pour un appel : inconnu du serveur, vieux de plus d'une heure, déjà
suivi d'un travail avec une autre `idempotency_key`, ou donné avec un autre `generator` ou d'autres `params`, il n'est jamais
un oui. Rien n'est lancé, et la réponse est une nouvelle `confirmation`, à annoncer de nouveau. Rien n'est dépensé hors de
l'usage de la semaine sans lui.

`confirmation.pays` vaut `credits` ou `included`. Avec `credits`, `credits` est le nombre à dire, et rien n'est débité au-delà :
le débit est fait quand le travail réussit, en crédits entiers. Avec `included`, `units` dit ce que cela prend (`count` d'un
`kind`), combien il en reste maintenant (`left`) et sur combien (`total`). `out_of_pack` liste les options demandées qui
empêchent une création incluse de payer : les crédits paient alors, et l'utilisateur peut préférer retirer l'option. Une seule
réserve paie une génération, jamais deux ; l'ordre est un réglage du compte, voir [space](../space/README.md). Un abonné ne lit
jamais l'usage de la semaine en nombre de crédits : le `cost` et le `charged` d'un travail sont alors null. Quand l'usage approche de sa limite,
les réponses portent l'avertissement `credits.quota_near`, avec la part consommée, en pourcentage. Il ne bloque jamais.

[generation_open](generation_open.tool.json) est l'autre voie : il ouvre la page du site avec ses réglages déjà choisis, et
l'utilisateur lance lui-même. Le serveur écrit l'adresse. Un texte à écrire n'y va jamais : l'avertissement
`page.not_filled` nomme ce que l'utilisateur doit saisir. Aucun travail ne suit la page ; regarder avec `job_list`.
`asset_id` et `job_id` valent pour les générateurs que leurs descriptions nomment. Avec un autre, ou un `job_id` d'un autre
générateur, la réponse est `validation.failed`. Le travail d'un modèle 3D montre son avancement, puis le modèle ; pour le
modifier, prendre `studio_open`.

Un appel lance un seul générateur. Pour en enchaîner plusieurs (un modèle, puis son format jeu), lancer le suivant quand
`job_get` dit que le premier a réussi, seul : chaque étape qui coûte est annoncée et confirmée à part.

`title` et les phrases de `rules` viennent de GripForge, dans la langue de la requête, l'anglais par défaut. Elles
ne sont jamais écrites ici. Un paramètre faux rend `generation.invalid_params`, avec une entrée de `fields` par
paramètre : `/params/type`.

Un générateur qui part d'un asset prend un `versionId` : le `version_id` que donne `asset_get`, pas le numéro. Absent, il part
de la dernière version prête, qui n'est pas forcément la version courante.

Un nouveau générateur n'ajoute aucun outil : ses paramètres se lisent avec `generator_get` et ne sont pas
recopiés dans ce dépôt.

La plupart des générateurs créent un asset ou une nouvelle version. Certains n'en créent aucun : `result` vaut
alors `values`, par exemple pour un thème de HUD ou les éléments trouvés dans une image de HUD. Le travail
terminé les porte dans `result.values`, dont le contenu dépend du générateur : les exemples de
[job_get](../jobs/job_get.tool.json) montrent les deux.
