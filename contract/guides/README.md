# guides

The recipes: one file per task that takes several tools, `<id>.guide.json`, in the form of
[guide.schema.json](../schema/guide.schema.json). [guides.json](../guides.json) is the page that lists them, with what an agent
cannot do. `npm run gen` writes from them the pages of [docs/guides](../../docs/guides/README.md), the entry `guides` of the
manifest, and the skills of the [plugin](../../plugin/README.md).

The server serves each recipe with `doc_get`: its `doc_id` is `guide-<id>`, and `guides` is the list. The steps are the
section `steps`; each entry of `sections` is a section of its own.

| Field       | Content                                                                                              |
| ----------- | ---------------------------------------------------------------------------------------------------- |
| `id`        | Name of the file, and end of the `doc_id`                                                            |
| `title`     | One line, in both languages                                                                          |
| `summary`   | One line, 120 characters at most: what `doc_search` shows                                            |
| `skill`     | `name` and `description` of the skill, in English: the description says when an agent should load it |
| `intro`     | What the task is, and what decides how it goes. Markdown                                             |
| `steps`     | 2 to 12 steps: `text`, and when the step is a call, `call` with `tool` and `arguments`               |
| `needs_yes` | On a step: it acts only after a clear yes from the user. The pages say so in bold                    |
| `sections`  | What does not fit in steps: a table, a variant, the limits. Markdown                                 |

What the check refuses:

- a `call` to a tool that does not exist, or whose `arguments` its schema refuses. A value read in an answer before is written
  `$fixture.name`, as in the examples of a tool;
- a call to a tool whose scope is `publish`, `delete` or `team`, or a call with `confirm`, in a step without `needs_yes`;
- a call with `confirm` that no step before makes without it: the first call announces, the second one acts;
- a text that names a tool or a recipe (`guide-<id>`) that does not exist, or in one language only;
- a number of credits or an amount of money: only an answer of the server knows a price;
- a recipe that neither the instructions nor the description of a tool names: nobody would read it.

A recipe may call a planned tool: its page says which ones are not available yet. The generators it names
(`model3d.autorig`) are checked by the tests, against the list they keep.

**Français.** Les recettes : un fichier par tâche qui demande plusieurs outils, `<id>.guide.json`, à la forme de
[guide.schema.json](../schema/guide.schema.json). [guides.json](../guides.json) est la page qui les liste, avec ce qu'un agent
ne peut pas faire. `npm run gen` en tire les pages de [docs/guides](../../docs/guides/README.md), l'entrée `guides` du
manifeste, et les skills du [plugin](../../plugin/README.md). Le serveur sert chaque recette par `doc_get` : son `doc_id` est
`guide-<id>`, et `guides` en est la liste. Les étapes forment la section `steps` ; chaque entrée de `sections` est une section.

Le contrôle refuse : un appel à un outil qui n'existe pas ou dont le schéma refuse les arguments (une valeur lue dans une
réponse d'avant s'écrit `$fixture.nom`) ; un appel à un outil de portée `publish`, `delete` ou `team`, ou un appel avec
`confirm`, dans une étape sans `needs_yes` ; un appel avec `confirm` qu'aucune étape d'avant ne fait sans lui ; un texte qui
nomme un outil ou une recette qui n'existe pas, ou dans une seule langue ; un nombre de crédits ou une somme d'argent ; une
recette que ni les consignes ni la description d'un outil ne nomment. Une recette peut appeler un outil prévu : sa page dit
lesquels ne sont pas encore disponibles. Les générateurs qu'elle nomme sont vérifiés par les tests.
