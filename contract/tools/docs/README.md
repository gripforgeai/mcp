# docs

The documentation, read on demand instead of all at once. Available from version 1.0.0, which is not out yet.

- [doc_search](doc_search.tool.json): finds pages, one line each.
- [doc_get](doc_get.tool.json): reads a page. A long one gives its sections first.

The pages of settings (`docs/reference/en/settings-….md`) are part of what is served, in both languages. They are the only
place where an agent finds the values that `studio_open` and `generation_open` accept, and these two tools send it there
with `doc_search`: those pages must always be found and read.

The recipes are served too, in both languages: `mcp/guides` lists them, and `mcp/guides/<id>` reads one, see
[contract/guides](../../guides/README.md). These are the ids that the server gives to the pages of `docs/guides`: a page
`docs/<collection>/<language>/<page>.md` is `mcp/<collection>/<page>`, and the `README.md` of a collection is
`mcp/<collection>`. The instructions and the descriptions name them, so `doc_get` must answer these ids without a search. The
steps of a recipe are its section `steps`. A recipe that calls a tool which is not served yet says so at its top.

The page of the labels is served too, and is not in this repository: the server writes it from what the site holds. It lists
the categories, the main types of each one, the tags in use, and the license codes of each category with what each one allows.
`doc_search` with "asset labels" must always find it, in both languages: `asset_update` and the refusals of a code that does
not exist send an agent there. Not served yet.

**Français.** La documentation, lue à la demande plutôt que d'un coup. Disponibles à partir de la version 1.0.0,
qui n'est pas encore sortie. [doc_search](doc_search.tool.json) trouve des pages, une ligne chacune.
[doc_get](doc_get.tool.json) lit une page ; une page longue donne d'abord ses sections.

Les pages de réglages (`docs/reference/fr/settings-….md`) font partie de ce qui est servi, dans les deux langues. C'est le
seul endroit où un agent trouve les valeurs que `studio_open` et `generation_open` acceptent, et ces deux outils l'y
envoient avec `doc_search` : ces pages doivent toujours être trouvées et lues.

Les recettes sont servies aussi, dans les deux langues : `mcp/guides` les liste, et `mcp/guides/<id>` en lit une, voir
[contract/guides](../../guides/README.md). Ce sont les identifiants que le serveur donne aux pages de `docs/guides` : une page
`docs/<recueil>/<langue>/<page>.md` est `mcp/<recueil>/<page>`, et le `README.md` d'un recueil est `mcp/<recueil>`. Les
consignes et les descriptions les nomment : `doc_get` doit répondre à ces identifiants sans recherche. Les étapes d'une recette
sont sa section `steps`. Une recette qui appelle un outil pas encore servi le dit en tête.

La page des étiquettes est servie aussi, et n'est pas dans ce dépôt : le serveur l'écrit depuis ce que le site détient. Elle
liste les catégories, les types principaux de chacune, les étiquettes en usage, et les codes de licence de chaque catégorie avec
ce que chacun permet. `doc_search` avec « étiquettes d'asset » (ou "asset labels") doit toujours la trouver, dans les deux
langues : `asset_update` et les refus d'un code qui n'existe pas y envoient l'agent. Pas encore servie.
