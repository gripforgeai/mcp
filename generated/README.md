# generated

Written by `npm run gen` from the [contract](../contract/README.md). **Never edit these files**: change the
contract, then run the command. They are committed, so that a reader has nothing to build and each pull
request shows what changes for the public. `npm run guard:gen` fails when one is out of date.

| File                    | Content                                                                                                                                                    |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `manifest.json`         | The whole contract in one file, `gripforge.mcp-manifest/1`: instructions, categories, pages, addresses of the site, needs, errors, shapes, tools, recipes. |
| `types.d.ts`            | `ToolInput<'account_get'>` and `ToolOutput<'account_get'>`. A type may accept more than the schema: it does not replace it.                                |
| [site/](site/README.md) | The list of the tools for a page of the site, one file per language.                                                                                       |

About the manifest:

- **Planned tools are in it.** Filter them on `availability` before you serve a list.
- `input` and `output` hold no `$ref`, and keep the French descriptions in `x-fr`, and in `x-short` the short form of what
  many tools repeat, see [contract/schema](../contract/schema/README.md). Neither is ever sent. `toolListEntry`, in
  [packages/contract](../packages/contract/README.md), gives a tool as `tools/list` sends it.
- `limits` gives how many tools a server may list, and the size of that list in bytes: a server measures its own answer with them.
- `ownParams` gives, for each page of `studioUrls`, the parameters of the address that the server fills by itself. The
  other ones are settings. The same name may be one here and the other there, such as `source`.
- `guides` holds the recipes that `doc_get` serves, each with its `doc_id`, and `guideIndex` the page that lists them.
  `tools` names the tools a recipe calls or cites: a server leaves out a step whose tool it does not serve yet.
- `fingerprint` changes with anything in the manifest, its version included. `fingerprintOf` computes it again.

After a merge conflict here, do not merge by hand: run `npm run gen`. Files are always written in the same
order: categories as in their list, then names.

**Français.** Écrit par `npm run gen` depuis le [contrat](../contract/README.md). **Ne jamais modifier ces
fichiers** : changer le contrat, puis lancer la commande. Ils sont commités : un lecteur n'a rien à
construire, et chaque PR montre ce qui change pour le public. `npm run guard:gen` échoue si l'un d'eux est
périmé. `manifest.json` est le contrat entier en un fichier, `types.d.ts` donne le type des arguments et du
résultat de chaque outil (un type peut accepter plus que le schéma, il ne le remplace pas), `site/` la liste
des outils pour une page du site.

- **Les outils prévus sont dans le manifeste** : les filtrer sur `availability` avant de servir une liste.
- `input` et `output` n'ont plus de `$ref` et gardent le français dans `x-fr`, et dans `x-short` la forme courte de ce que
  beaucoup d'outils répètent, voir [contract/schema](../contract/schema/README.md). Aucun des deux n'est envoyé. `toolListEntry` donne un outil
  tel que `tools/list` l'envoie.
- `limits` donne combien d'outils un serveur peut lister, et la taille de cette liste en octets : un serveur mesure sa propre réponse avec eux.
- `ownParams` donne, pour chaque page de `studioUrls`, les paramètres de l'adresse que le serveur remplit seul. Les autres
  sont des réglages. Un même nom peut être l'un ici et l'autre là, comme `source`.
- `guides` porte les recettes que `doc_get` sert, chacune avec son `doc_id`, et `guideIndex` la page qui les liste. `tools`
  nomme les outils qu'une recette appelle ou cite : un serveur omet une étape dont il ne sert pas encore l'outil.
- `fingerprint` change avec tout le contenu, version comprise ; `fingerprintOf` le recalcule.

En cas de conflit de fusion ici, ne pas fusionner à la main : lancer `npm run gen`. L'ordre est toujours le
même : les catégories dans l'ordre de leur liste, puis les noms.
