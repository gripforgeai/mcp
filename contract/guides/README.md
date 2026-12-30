# guides

The recipes: one file per task that takes several tools, `<id>.guide.json`, in the form of
[guide.schema.json](../schema/guide.schema.json). [guides.json](../guides.json) is the page that lists them, with what an agent
cannot do. `npm run gen` writes from them the pages of [docs/guides](../../docs/guides/README.md), the entries `guides` and
`guideIndex` of the manifest, and the skills of the [plugin](../../plugin/README.md).

**What `doc_get` takes.** The server names a page after its file: a page `docs/<collection>/<language>/<page>.md` is
`mcp/<collection>/<page>`, and the `README.md` of a collection is `mcp/<collection>`. So the `doc_id` of a recipe is
`mcp/guides/<id>`, and `mcp/guides` is the list: a server that holds the pages of `docs/guides` serves them, with nothing to
write for a recipe. It names a section after the words of its English title, without accent nor capital, joined by `-`: the
steps are the section `steps`, and each entry of `sections` writes that name as its `id`.

| Field       | Content                                                                                               |
| ----------- | ----------------------------------------------------------------------------------------------------- |
| `id`        | Name of the file, and end of the `doc_id`                                                             |
| `title`     | One line, in both languages                                                                           |
| `summary`   | One line, 120 characters at most: the first paragraph of the page, which is what `doc_search` shows   |
| `skill`     | `name` and `description` of the skill, in English: the description says when an agent should load it  |
| `intro`     | What the task is, and what decides how it goes. Markdown                                              |
| `steps`     | 2 to 12 steps: `text`, and when the step is a call, `call` with `tool` and `arguments`                |
| `needs_yes` | On a step: it acts only after a clear yes from the user. The pages say so in bold                     |
| `sections`  | What does not fit in steps: a table, a variant, the limits. Markdown, without any title inside a text |

What the check refuses:

- a `call` to a tool that does not exist, or whose `arguments` its schema refuses. A value read in an answer before, or given
  by the user, is written `$fixture.name`, as in the examples of a tool;
- in a step without `needs_yes`: a call to a tool that writes with the scope `publish`, `delete`, `team` or `spend`, a call
  with `confirm`, and a call that gives `current_version` or `overwrite`, whatever its tool. The same for `share`, `unshare`,
  `trash`, `roll_back` and `accept` in `game_save`, `licenses` in `asset_update`, `asset_ids` in `project_save`, and an image that either takes off a page.
  A tool in two steps is apart: its call without `confirm` only announces. Reading needs no yes, whatever the scope it takes;
- a call with `confirm` that no step before makes without it: the first call announces, the second one acts;
- a text that names a tool or a recipe (`mcp/guides/<id>`) that does not exist, or in one language only;
- a number of credits or an amount of money: only an answer of the server knows a price;
- a section whose `id` is not the name that the server gives it, or a title inside a text: it would be a section of its own;
- a recipe that neither the instructions nor the description of a tool names: nobody would read it.

**Who names a recipe.** The description of the tools by which its task starts ends with `Recipe: doc_get mcp/guides/<id>.`,
and stays short: what leaves a description goes into the recipe. The instructions give the beginning of the id once, then the
names: `Recipes (doc_get mcp/guides/<name>): import, versions.` They list a recipe once the tools by which its task starts are
served; `elements`, `packs` and `team` wait for theirs.

A recipe may call a planned tool: its page says at its top which ones are not available yet, and names apart the planned
tools that a text only cites. The manifest does the same: `tools` are the tools that the steps call, `named` those that the
texts only name. The local program gives by itself, without a key, a recipe that calls tools with the scope `none`: it leaves
out a step whose tool is still planned, so no text refers to a step by its number. The generators it names (`model3d.autorig`) are checked by the tests, against the list they keep.

**Français.** Les recettes : un fichier par tâche qui demande plusieurs outils, `<id>.guide.json`, à la forme de
[guide.schema.json](../schema/guide.schema.json). [guides.json](../guides.json) est la page qui les liste, avec ce qu'un agent
ne peut pas faire. `npm run gen` en tire les pages de [docs/guides](../../docs/guides/README.md), les entrées `guides` et
`guideIndex` du manifeste, et les skills du [plugin](../../plugin/README.md).

**Ce que `doc_get` prend.** Le serveur nomme une page d'après son fichier : une page `docs/<recueil>/<langue>/<page>.md` est
`mcp/<recueil>/<page>`, et le `README.md` d'un recueil est `mcp/<recueil>`. Le `doc_id` d'une recette est donc
`mcp/guides/<id>`, et `mcp/guides` en est la liste : un serveur qui détient les pages de `docs/guides` les sert, sans rien
écrire pour une recette. Il nomme une section d'après les mots de son titre anglais, sans accent ni majuscule, joints par `-` :
les étapes forment la section `steps`, et chaque entrée de `sections` écrit ce nom dans son `id`. Le `summary` est le premier
paragraphe de la page : c'est ce que montre `doc_search`.

Le contrôle refuse : un appel à un outil qui n'existe pas ou dont le schéma refuse les arguments (une valeur lue dans une
réponse d'avant, ou donnée par l'utilisateur, s'écrit `$fixture.nom`) ; dans une étape sans `needs_yes`, un appel à un outil
qui écrit avec la portée `publish`, `delete`, `team` ou `spend`, un appel avec `confirm`, et un appel qui donne
`current_version` ou `overwrite`, quel que soit l'outil, de même que `share`, `unshare`, `trash`, `roll_back` et
`accept` dans `game_save`, `licenses` dans `asset_update`, `asset_ids` dans `project_save` et une image que l'un des deux retire d'une page
(un outil en deux temps est à part : son appel sans `confirm` ne fait qu'annoncer, et lire ne demande aucun oui) ; un appel avec `confirm` qu'aucune étape d'avant ne fait sans lui ; un texte qui
nomme un outil ou une recette qui n'existe pas, ou dans une seule langue ; un nombre de crédits ou une somme d'argent ; une
section dont l'`id` n'est pas le nom que le serveur lui donne, ou un titre dans un texte ; une recette que ni les consignes ni
la description d'un outil ne nomment.

**Qui nomme une recette.** La description des outils par lesquels sa tâche commence finit par
`Recette : doc_get mcp/guides/<id>.`, et reste courte : ce qui quitte une description va dans la recette. Les consignes donnent
le début de l'identifiant une fois, puis les noms. Elles listent une recette dès que les outils par lesquels sa tâche commence
sont servis ; `elements`, `packs` et `team` attendent les leurs.

Une recette peut appeler un outil prévu : sa page dit en tête lesquels ne sont pas encore disponibles, et nomme à part les
outils prévus qu'un texte ne fait que citer. Le manifeste fait de même : `tools` porte les outils que les étapes appellent,
`named` ceux que les textes nomment seulement. Les générateurs qu'elle nomme sont vérifiés par les tests.

Le programme local donne lui-même, sans clé, une recette qui appelle des outils de portée `none` ; il laisse de côté une étape dont
l'outil est encore prévu, donc aucun texte ne cite une étape par son numéro.
