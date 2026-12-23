# create

Generations and asset processes. All planned: GripForge does not serve them yet.

1. [generator_list](generator_list.tool.json): what can be generated, or what applies to an asset.
2. [generator_get](generator_get.tool.json): the exact parameters of one generator, and what the site recommends.
3. [generation_quote](generation_quote.tool.json): the cost. Nothing starts, nothing is charged.
4. [generation_start](generation_start.tool.json): starts it, never above `max_cost`. The only tool that spends.

[generation_open](generation_open.tool.json) is the other way: it opens the page of the site with its settings already
chosen, and the user starts it there. The server writes the address. A text to write never goes into it: the warning
`page.not_filled` names what the user must enter. No job follows the page; look with `job_list`.
`asset_id` and `job_id` are for the generators that their descriptions name. With another one, or a `job_id` of another
generator, the answer is `validation.failed`. The job of a 3D model shows its progress, then the model; to edit the
model, use `studio_open`.

One call starts one generator. To chain several (a model, then its game format), start the next one once `job_get` says
that the first succeeded, with its own quote: the cost of each step stays agreed.

`title` and the sentences of `rules` come from GripForge, in the language of the account. They are never written here.
A wrong parameter gives `generation.invalid_params`, with one entry of `fields` per parameter: `/params/type`.

A new generator adds no tool: its parameters are read with `generator_get`, and are not copied in this repository.

Most generators create an asset or a new version. Some create none: `result` is then `values`, for example for a
HUD theme or the elements found in a HUD image. The finished job carries them in `result.values`, whose content
depends on the generator: the examples of [job_get](../jobs/job_get.tool.json) show both.

**Français.** Les générations et les traitements d'asset. Tous prévus : GripForge ne les sert pas encore.

1. [generator_list](generator_list.tool.json) : ce qui peut être généré, ou ce qui s'applique à un asset.
2. [generator_get](generator_get.tool.json) : les paramètres exacts d'un générateur, et ce que le site conseille.
3. [generation_quote](generation_quote.tool.json) : le coût. Rien n'est lancé, rien n'est débité.
4. [generation_start](generation_start.tool.json) : lance, jamais au-dessus de `max_cost`. Le seul outil qui dépense.

[generation_open](generation_open.tool.json) est l'autre voie : il ouvre la page du site avec ses réglages déjà choisis, et
l'utilisateur lance lui-même. Le serveur écrit l'adresse. Un texte à écrire n'y va jamais : l'avertissement
`page.not_filled` nomme ce que l'utilisateur doit saisir. Aucun travail ne suit la page ; regarder avec `job_list`.
`asset_id` et `job_id` valent pour les générateurs que leurs descriptions nomment. Avec un autre, ou un `job_id` d'un autre
générateur, la réponse est `validation.failed`. Le travail d'un modèle 3D montre son avancement, puis le modèle ; pour le
modifier, prendre `studio_open`.

Un appel lance un seul générateur. Pour en enchaîner plusieurs (un modèle, puis son format jeu), lancer le suivant quand
`job_get` dit que le premier a réussi, avec son propre devis : le coût de chaque étape reste accepté.

`title` et les phrases de `rules` viennent de GripForge, dans la langue du compte. Elles ne sont jamais écrites ici. Un
paramètre faux rend `generation.invalid_params`, avec une entrée de `fields` par paramètre : `/params/type`.

Un nouveau générateur n'ajoute aucun outil : ses paramètres se lisent avec `generator_get` et ne sont pas
recopiés dans ce dépôt.

La plupart des générateurs créent un asset ou une nouvelle version. Certains n'en créent aucun : `result` vaut
alors `values`, par exemple pour un thème de HUD ou les éléments trouvés dans une image de HUD. Le travail
terminé les porte dans `result.values`, dont le contenu dépend du générateur : les exemples de
[job_get](../jobs/job_get.tool.json) montrent les deux.
