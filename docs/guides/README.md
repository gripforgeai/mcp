# guides

The recipes: how to do one task with several tools. Written by `npm run gen` from
[contract/guides](../../contract/guides/README.md), one folder per language: **never edit these pages**, change the recipe.
The reference of each tool is in [reference/](../reference/README.md).

- [English](en/README.md)
- [Français](fr/README.md)

An agent reads the same pages with `doc_get`. The server names a page after its file: `en/README.md` and `fr/README.md` are
`mcp/guides`, the list, and `<id>.md` is `mcp/guides/<id>`, one recipe. Each title of the second level is a section, named after
its English words: the steps are the section `steps`. The server shows the first paragraph of a page in `doc_search`, and
leaves out the link to the other language and the line that says where the page comes from.

**Français.** Les recettes : comment faire une tâche avec plusieurs outils. Écrites par `npm run gen` depuis
[contract/guides](../../contract/guides/README.md), un dossier par langue : **ne jamais modifier ces pages**, changer la
recette. La référence de chaque outil est dans [reference/](../reference/README.md). Un agent lit les mêmes pages par
`doc_get`. Le serveur nomme une page d'après son fichier : `en/README.md` et `fr/README.md` sont `mcp/guides`, la liste, et
`<id>.md` est `mcp/guides/<id>`, une recette. Chaque titre de second niveau est une section, nommée d'après ses mots anglais :
les étapes sont la section `steps`. Le serveur montre le premier paragraphe d'une page dans `doc_search`, et retire le lien
vers l'autre langue et la ligne qui dit d'où vient la page. [English](en/README.md), [français](fr/README.md).
