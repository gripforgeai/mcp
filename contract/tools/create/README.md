# create

Generations and asset processes. Available from version 1.0.0, which is not out yet.

1. [generator_list](generator_list.tool.json): what can be generated, or what applies to an asset.
2. [generator_get](generator_get.tool.json): the exact parameters of one generator, and what the site recommends.
3. [generation_quote](generation_quote.tool.json): the cost. Nothing starts, nothing is charged.
4. [generation_start](generation_start.tool.json): starts it, never above `max_cost`. The only tool that spends.

`max_cost` limits the start, then the charge, which is made when the work succeeds, at the price of that moment. The charge
is in whole credits: `12.5` allows 12. An account whose subscription pays sees no cost in the quote: `max_cost` then has no
amount to limit.

**Planned**: `payment`, in the quote, says what would pay. `units` tells whether an included creation is used, not `source`: a
subscription pays with its weekly usage or with a creation of the month. When one is used, no credit is charged; `cost` and
`max_cost` still give the price in credits to an account that sees it. To change what pays first, see
[account_update](../space/account_update.tool.json).

[generation_open](generation_open.tool.json) is the other way: it opens the page of the site with its settings already
chosen, and the user starts it there. The server writes the address. A text to write never goes into it: the warning
`page.not_filled` names what the user must enter. No job follows the page; look with `job_list`.
`asset_id` and `job_id` are for the generators that their descriptions name. With another one, or a `job_id` of another
generator, the answer is `validation.failed`. The job of a 3D model shows its progress, then the model; to edit the
model, use `studio_open`.

One call starts one generator. To chain several (a model, then its game format), start the next one once `job_get` says
that the first succeeded, with its own quote: the cost of each step stays agreed.

`title` and the sentences of `rules` come from GripForge, in the language of the request, English by default. They
are never written here. A wrong parameter gives `generation.invalid_params`, with one entry of `fields` per
parameter: `/params/type`.

Some generators take a `versionId`, the internal identifier of a version. `asset_get` only gives version numbers, which are
not accepted there. Left out, the generator starts from the latest version that is ready, which may not be the current one.

A new generator adds no tool: its parameters are read with `generator_get`, and are not copied in this repository.

Most generators create an asset or a new version. Some create none: `result` is then `values`, for example for a
HUD theme or the elements found in a HUD image. The finished job carries them in `result.values`, whose content
depends on the generator: the examples of [job_get](../jobs/job_get.tool.json) show both.

**Français.** Les générations et les traitements d'asset. Disponibles à partir de la version 1.0.0, qui n'est pas
encore sortie.

1. [generator_list](generator_list.tool.json) : ce qui peut être généré, ou ce qui s'applique à un asset.
2. [generator_get](generator_get.tool.json) : les paramètres exacts d'un générateur, et ce que le site conseille.
3. [generation_quote](generation_quote.tool.json) : le coût. Rien n'est lancé, rien n'est débité.
4. [generation_start](generation_start.tool.json) : lance, jamais au-dessus de `max_cost`. Le seul outil qui dépense.

`max_cost` limite le lancement, puis le débit, fait quand le travail réussit, au prix de ce moment. Le débit est en crédits
entiers : `12.5` en permet 12. Un compte dont l'abonnement paie ne voit pas de coût dans le devis : `max_cost` n'a alors
aucun montant à limiter.

**Prévu** : `payment`, dans le devis, dit ce qui paierait. C'est `units` qui dit si une création incluse est prise, pas `source` :
un abonnement paie avec son usage de la semaine ou avec une création du mois. Quand une création est prise, aucun crédit n'est
débité ; `cost` et `max_cost` donnent toujours le prix en crédits à un compte qui le voit. Pour changer ce qui paie d'abord, voir
[account_update](../space/account_update.tool.json).

[generation_open](generation_open.tool.json) est l'autre voie : il ouvre la page du site avec ses réglages déjà choisis, et
l'utilisateur lance lui-même. Le serveur écrit l'adresse. Un texte à écrire n'y va jamais : l'avertissement
`page.not_filled` nomme ce que l'utilisateur doit saisir. Aucun travail ne suit la page ; regarder avec `job_list`.
`asset_id` et `job_id` valent pour les générateurs que leurs descriptions nomment. Avec un autre, ou un `job_id` d'un autre
générateur, la réponse est `validation.failed`. Le travail d'un modèle 3D montre son avancement, puis le modèle ; pour le
modifier, prendre `studio_open`.

Un appel lance un seul générateur. Pour en enchaîner plusieurs (un modèle, puis son format jeu), lancer le suivant quand
`job_get` dit que le premier a réussi, avec son propre devis : le coût de chaque étape reste accepté.

`title` et les phrases de `rules` viennent de GripForge, dans la langue de la requête, l'anglais par défaut. Elles
ne sont jamais écrites ici. Un paramètre faux rend `generation.invalid_params`, avec une entrée de `fields` par
paramètre : `/params/type`.

Certains générateurs prennent un `versionId`, l'identifiant interne d'une version. `asset_get` ne donne que des numéros de
version, qui n'y sont pas acceptés. Absent, le générateur part de la dernière version prête, qui n'est pas forcément la
version courante.

Un nouveau générateur n'ajoute aucun outil : ses paramètres se lisent avec `generator_get` et ne sont pas
recopiés dans ce dépôt.

La plupart des générateurs créent un asset ou une nouvelle version. Certains n'en créent aucun : `result` vaut
alors `values`, par exemple pour un thème de HUD ou les éléments trouvés dans une image de HUD. Le travail
terminé les porte dans `result.values`, dont le contenu dépend du générateur : les exemples de
[job_get](../jobs/job_get.tool.json) montrent les deux.
