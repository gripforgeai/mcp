# create

Generations and asset processes. All planned: GripForge does not serve them yet.

1. [generator_list](generator_list.tool.json): what can be generated, or what applies to an asset.
2. [generator_get](generator_get.tool.json): the exact parameters of one generator, and what the site recommends.
3. [generation_quote](generation_quote.tool.json): the cost. Nothing starts, nothing is charged.
4. [generation_start](generation_start.tool.json): starts it, never above `max_cost`. The only tool that spends.

A new generator adds no tool: its parameters are read with `generator_get`, and are not copied in this repository.

Most generators create an asset or a new version. Some create none: `result` is then `values`, for example for a
HUD theme or the elements found in a HUD image. The finished job carries them in `result.values`, whose content
depends on the generator: the examples of [job_get](../jobs/job_get.tool.json) show both.

**Français.** Les générations et les traitements d'asset. Tous prévus : GripForge ne les sert pas encore.

1. [generator_list](generator_list.tool.json) : ce qui peut être généré, ou ce qui s'applique à un asset.
2. [generator_get](generator_get.tool.json) : les paramètres exacts d'un générateur, et ce que le site conseille.
3. [generation_quote](generation_quote.tool.json) : le coût. Rien n'est lancé, rien n'est débité.
4. [generation_start](generation_start.tool.json) : lance, jamais au-dessus de `max_cost`. Le seul outil qui dépense.

Un nouveau générateur n'ajoute aucun outil : ses paramètres se lisent avec `generator_get` et ne sont pas
recopiés dans ce dépôt.

La plupart des générateurs créent un asset ou une nouvelle version. Certains n'en créent aucun : `result` vaut
alors `values`, par exemple pour un thème de HUD ou les éléments trouvés dans une image de HUD. Le travail
terminé les porte dans `result.values`, dont le contenu dépend du générateur : les exemples de
[job_get](../jobs/job_get.tool.json) montrent les deux.
