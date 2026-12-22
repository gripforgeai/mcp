# site

`catalog.en.json` and `catalog.fr.json`, `gripforge.mcp-catalog/1`: the tools by category, for a page that
lists them. Each file holds one language. Written by `npm run gen`: do not edit.

- `arguments` and `result` are flat lists. `job.id` is a field of `job`, `assets[].name` a field of each item,
  and `*` any name.
- `availability`, `runs`, `scope`, `cost` and `long` are raw values: how to show them is up to the site.
- Planned tools are there: show them as coming, or leave them out. A category without a tool is absent.

**Français.** Les outils par catégorie, pour une page qui les liste ; un fichier par langue. Écrit par
`npm run gen` : ne pas modifier. `arguments` et `result` sont des listes à plat : `job.id` est un champ de
`job`, `assets[].name` un champ de chaque élément, `*` n'importe quel nom. `availability`, `runs`, `scope`,
`cost` et `long` sont des valeurs brutes : le site choisit comment les montrer. Les outils prévus y sont : les
annoncer comme tels, ou les écarter. Une catégorie sans outil est absente.
