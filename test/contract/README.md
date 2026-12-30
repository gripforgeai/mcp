# Tests of the contract

- `tool.test.mjs`: rules about one tool.
- `lists.test.mjs`: closed lists and shapes.
- `whole.test.mjs`: sizes, names against each other, instructions, published tools.
- `manifest.test.mjs`: the manifest, its order and its fingerprint.
- `declared.test.mjs`: the tools this repository declares: names, scopes, tools always loaded, ways shown by examples.
- `projects-packs.test.mjs`: the projects of "My assets" and the packs: sorting, the version a pack is written from, what a
  published pack hides, how a version that a pack holds is freed, the test data its examples start from.
- `team-and-gaps.test.mjs`: the team of a space and its own scope, the two steps of each change, the images of an asset page,
  the VFX pages, and where an agent finds the categories, tags and licenses that exist.
- `texts.test.mjs`: what an agent reads first: the generators and the tools it names exist, what makes an asset is told from
  what processes one, no price, a clear yes before spending or publishing.
- `guides.test.mjs`: the recipes: what a call, a step that acts and a text may hold, the ids and the sections that `doc_get`
  takes, the recipes this repository declares, and that the instructions or a short description name each of them.
- `studio-urls.test.mjs`: the addresses of the site, and the tools that open a page with them.
- `place.test.mjs`: the tab `place` of `studio_open`: a page of its own, how one that the site does not write yet
  waits in its file, the pages shown alone, the place read with `job_get` and its closed form `gripforge.place/1`, the recipe that names every field.
- `game-projects.test.mjs`: a game kept on GripForge: what may be asked, `game.build`, the price of each target, and what no tool gives.
- `game-plan.test.mjs`: the plan of a game: what may be asked, what is free, the closed form `gripforge.game-planned/1`, the recipe that follows it.
- `short-form.test.mjs`: the short forms (`x-short`) of `tools/list`: size before and after, what stays whole, what is refused.
- `loading.test.mjs`: the real contract of this repository, and how it loads.

Every rule has a case that must be refused, and the lawful cases next to it. They run on a small contract
built by [support/contract.mjs](../support/README.md), with the real schemas and shapes.

**Français.** Chaque règle a un cas refusé et, à côté, les cas permis. Ils tournent sur un petit contrat
construit par [support/contract.mjs](../support/README.md), avec les vrais schémas et les vraies formes.
`manifest.test.mjs` vérifie le manifeste, son ordre et son empreinte.
`guides.test.mjs` vérifie les recettes : ce qu'un appel, une étape qui agit et un texte peuvent porter, les identifiants et
les sections que `doc_get` prend, les recettes que le dépôt déclare, et que les consignes ou une description courte nomment chacune.
`declared.test.mjs` vérifie les outils que le dépôt déclare.
`projects-packs.test.mjs` vérifie les projets de « Mes assets » et les packs : le rangement, la version d'où un pack
est écrit, ce qu'un pack publié cache, comment se libère une version qu'un pack contient, les données de test d'où partent
ses exemples.
`team-and-gaps.test.mjs` vérifie l'équipe d'un espace et sa portée à part, les deux temps de chaque changement, les images de
la fiche d'un asset, les pages VFX, et où un agent trouve les catégories, étiquettes et licences qui existent.
`texts.test.mjs` vérifie ce qu'un agent lit d'abord : les générateurs et les outils cités existent, ce qui
crée un asset est distingué de ce qui en traite un, aucun prix, un oui clair avant de dépenser ou de publier.
`studio-urls.test.mjs` vérifie les adresses du site et les outils qui ouvrent une page avec elles.
`place.test.mjs` vérifie l'onglet `place` de `studio_open` : une page à part, comment une page que le site n'écrit
pas encore attend dans son fichier, les pages montrées seules, l'endroit lu par `job_get` et sa forme fermée `gripforge.place/1`, le guide qui nomme
chaque champ.
`short-form.test.mjs` vérifie les formes courtes (`x-short`) de `tools/list` : taille avant et après, ce qui reste entier.
`loading.test.mjs` vérifie le vrai contrat du dépôt et son chargement.
`game-plan.test.mjs` vérifie le plan d'un jeu : ce qui se demande, ce qui est gratuit, la forme rendue, et la recette qui le suit.
