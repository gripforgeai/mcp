# @gripforgeai/mcp-contract

Reads and checks the [contract of the tools](../../contract/README.md). Not published on its own.

```js
import { loadContract, toolListEntry } from '@gripforgeai/mcp-contract'

const contract = loadContract('/path/to/contract')
const list = contract.tools.map(toolListEntry)
```

- `loadContract(folder)` returns the lists, the shapes and the tools, with every `$ref` replaced by its shape.
  It throws a `ContractError`, which lists every problem, when a rule about the content is broken.
- `toolListEntry(tool)` gives a tool as `tools/list` sends it: in English only, and with the short
  form (`x-short`) of what many tools repeat. It does not leave out the
  planned tools: filter them on `availability`. It also takes a tool of the manifest.
- `createManifest(contract, version)` gives the whole contract as one object, in a stable order: it is
  [generated/manifest.json](../../generated/README.md). `fingerprintOf(manifest)` computes its fingerprint
  again.
- `contract.guides` holds the recipes and `contract.guideIndex` the page that lists them. `docIdOf(id)` gives the id that
  `doc_get` takes for a recipe, `mcp/guides/<id>`; `mcp/guides` is the one of the list. `sectionIdOf(title)` gives the name
  of a section, from its English title; the steps are the section `steps`. `toolsOfGuide(guide)` gives the tools that the
  steps of a recipe call, `namedToolsOfGuide(guide, contract)` those that its texts only name, and
  `citedTools(text, contract)` the tools that any text names.
- `checkContract(files, { version, awaited })` returns every problem, the rules about the whole included:
  sizes, instructions, published tools. `npm run guard:contract` uses it.
- `createValidator()` gives the JSON Schema validator of the contract, and `problemsOf(validate, value)` one
  readable line per problem. `problemsByPath(problems)` sorts them by faulty value, as `fields` of an error does.
- `openableNames(contract.studioUrls)` gives the tabs, settings and generators that `studio_open` and `generation_open`
  list. `tabsOf(page)` gives the tabs of one page, `settingsOf(page)` its settings, and `ownParamsOf(page)` the parameters that the
  server fills by itself, which the manifest holds in `ownParams`.
  `latestOnlyTabs(page)` gives the tabs that ignore a version. For a generator of a creation page, `isReadFor` tells whether a
  parameter is read, and `startsOf` whether the page can start from an asset or show a job again.
- `measureContract(contract)` returns every size that has a ceiling, with that ceiling. The size of `tools/list` is that of
  the longest list one client receives: `toolLists(tools)` gives the two of them, the one of the hosted server and the one of
  the local package, which leaves out the hosted tools that its own replace. `hiddenBy(own)` names what it leaves out: the
  program lists with the same function.

The only dependency is `ajv`, which validates JSON Schema.

**Français.** Lit et vérifie le [contrat des outils](../../contract/README.md). Non publié seul.
`contract.guides` porte les recettes et `contract.guideIndex` la page qui les liste ; `docIdOf(id)` donne l'identifiant
que `doc_get` prend pour une recette, `sectionIdOf(titre)` le nom d'une section, `toolsOfGuide` les outils que ses étapes
appellent, et `namedToolsOfGuide` ceux que ses textes nomment seulement.
`loadContract(dossier)` rend les listes, les formes et les outils, chaque `$ref` remplacé par sa forme ; il
lève une `ContractError` qui liste tous les problèmes. `toolListEntry(outil)` donne un outil tel que
`tools/list` l'envoie, en anglais seulement et avec la forme courte
(`x-short`) de ce que beaucoup d'outils répètent ; il n'écarte pas les outils prévus, à filtrer sur
`availability`. `createManifest(contrat, version)` donne le contrat entier en un objet, dans un ordre stable
: c'est [generated/manifest.json](../../generated/README.md) ; `fingerprintOf` recalcule son empreinte.
`createValidator` donne le validateur JSON Schema du contrat, `problemsOf` une ligne par problème et `problemsByPath` les range par valeur fautive.
`openableNames` donne les onglets, réglages et générateurs que `studio_open` et `generation_open` listent ; `tabsOf`
les onglets d'une page, `settingsOf` ses réglages, `ownParamsOf` les paramètres que le serveur remplit seul, rangés dans
`ownParams` du manifeste.
`measureContract` rend chaque taille plafonnée et son plafond ; celle de `tools/list` est celle de la plus longue liste qu'un
client reçoit, parmi les deux que donne `toolLists` : celle du serveur hébergé, et celle du paquet local, sans les outils
hébergés que les siens remplacent (`hiddenBy`, que le programme utilise aussi pour lister). `checkContract` rend tous les problèmes,
règles d'ensemble comprises (tailles, instructions, outils publiés). Seule dépendance : `ajv`, qui valide le
JSON Schema.
