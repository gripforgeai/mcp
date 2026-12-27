# Tests of the generators

- `gen.test.mjs`: same contract, same files; what is out of date is found and repaired; the command itself.
- `types.test.mjs`: compiles `types.d.ts` with real values, the examples of the contract included.
- `documents.test.mjs`: the reference, the catalogue of the site and `server.json`.
- `guides.test.mjs`: the pages of the recipes, the plugin and its skills.
- `fields.test.mjs`: the flat list of the fields of a schema.

They run on the small contract of [support/contract.mjs](../support/README.md), in temporary folders. That the
files of this repository are up to date is checked by `npm run guard:gen`, not here.

**Français.** `gen.test.mjs` : même contrat, mêmes fichiers ; ce qui est périmé est trouvé et réparé ; la
commande elle-même. `types.test.mjs` compile `types.d.ts` avec de vraies valeurs, exemples du contrat compris.
`documents.test.mjs` : la référence, le catalogue du site et `server.json`. `guides.test.mjs` : les pages des recettes, le
plugin et ses skills. `fields.test.mjs` : la liste à plat
des champs d'un schéma. Que les fichiers du dépôt soient à jour est vérifié par `npm run guard:gen`, pas ici.
