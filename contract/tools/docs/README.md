# docs

The documentation, read on demand instead of all at once. Planned: GripForge does not serve them yet.

- [doc_search](doc_search.tool.json): finds pages, one line each.
- [doc_get](doc_get.tool.json): reads a page. A long one gives its sections first.

The pages of settings (`docs/reference/en/settings-….md`) are part of what is served, in both languages. They are the only
place where an agent finds the values that `studio_open` and `generation_open` accept, and these two tools send it there
with `doc_search`: neither becomes stable before those pages are found and read.

**Français.** La documentation, lue à la demande plutôt que d'un coup. Prévus : GripForge ne les sert pas
encore. [doc_search](doc_search.tool.json) trouve des pages, une ligne chacune. [doc_get](doc_get.tool.json) lit
une page ; une page longue donne d'abord ses sections.

Les pages de réglages (`docs/reference/fr/settings-….md`) font partie de ce qui est servi, dans les deux langues. C'est le
seul endroit où un agent trouve les valeurs que `studio_open` et `generation_open` acceptent, et ces deux outils l'y
envoient avec `doc_search` : aucun ne devient stable avant que ces pages soient trouvées et lues.
