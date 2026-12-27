# gen

The generators behind `npm run gen`. [gen.mjs](../gen.mjs) loads the contract, calls them, then writes or
compares. Each one is a function from the manifest to text: it reads no file, no clock and no environment.

| File            | Writes                                                                                              |
| --------------- | --------------------------------------------------------------------------------------------------- |
| `types.mjs`     | `generated/types.d.ts`                                                                              |
| `reference.mjs` | `docs/reference/en/` and `docs/reference/fr/`                                                       |
| `settings.mjs`  | The pages `settings-<page>.md` of that reference: what the address of each page of the site accepts |
| `guides.mjs`    | `docs/guides/en/` and `docs/guides/fr/`: the list of the recipes and a page per recipe              |
| `plugin.mjs`    | `plugin/`: the entry of the plugin, how it starts the program, and a skill per recipe               |
| `site.mjs`      | `generated/site/catalog.<language>.json`                                                            |
| `server.mjs`    | `server.json`, from the `package.json` of `packages/mcp`                                            |
| `fields.mjs`    | Nothing: lists the fields of a schema, for `reference.mjs` and `site.mjs`                           |
| `texts.mjs`     | Nothing: the sentences of the documentation, in both languages                                      |
| `markdown.mjs`  | Nothing: links, tables and escaped texts                                                            |
| `json.mjs`      | Nothing: how JSON is written                                                                        |

The manifest itself is made by `createManifest`, in [packages/contract](../../packages/contract/README.md).

What a tool does is never written here: it comes from the contract. The tables of fields leave out what they
cannot say in a word, such as a minimum or "one argument or the other": say it in the description.

**Français.** Les générateurs derrière `npm run gen`. [gen.mjs](../gen.mjs) charge le contrat, les appelle, puis
écrit ou compare. Chacun va du manifeste à un texte : il ne lit ni fichier, ni horloge, ni environnement. Le
manifeste vient de `createManifest`, dans [packages/contract](../../packages/contract/README.md). Ce que fait un
outil n'est jamais écrit ici : cela vient du contrat. Les tableaux de champs taisent ce qui ne tient pas en un
mot, comme un minimum ou « un argument ou l'autre » : le dire dans la description. `settings.mjs` écrit une page par
studio et par page Créer, depuis le fichier d'adresses que le site fournit. `guides.mjs` écrit les pages des recettes, et
`plugin.mjs` le plugin et un skill par recette.
