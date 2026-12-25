# generated

Written by `npm run gen` from the [contract](../contract/README.md). **Never edit these files**: change the
contract, then run the command. They are committed, so that a reader has nothing to build and each pull
request shows what changes for the public. `npm run guard:gen` fails when one is out of date.

| File                    | Content                                                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `manifest.json`         | The whole contract in one file, `gripforge.mcp-manifest/1`: instructions, categories, pages, addresses of the site, needs, errors, shapes, tools. |
| `types.d.ts`            | `ToolInput<'account_get'>` and `ToolOutput<'account_get'>`. A type may accept more than the schema: it does not replace it.                       |
| [site/](site/README.md) | The list of the tools for a page of the site, one file per language.                                                                              |

About the manifest:

- **Planned tools are in it.** Filter them on `availability` before you serve a list.
- **Planned fields are apart**, in the `planned` key of a tool (`output`, `examples`): `output` only says what is served.
- `input` and `output` hold no `$ref`, and keep the French descriptions in `x-fr`. `toolListEntry`, in
  [packages/contract](../packages/contract/README.md), gives a tool as `tools/list` sends it.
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
- **Les champs prévus sont à part**, dans la clé `planned` d'un outil (`output`, `examples`) : `output` ne dit que ce qui est servi.
- `input` et `output` n'ont plus de `$ref` et gardent le français dans `x-fr`. `toolListEntry` donne un outil
  tel que `tools/list` l'envoie.
- `fingerprint` change avec tout le contenu, version comprise ; `fingerprintOf` le recalcule.

En cas de conflit de fusion ici, ne pas fusionner à la main : lancer `npm run gen`. L'ordre est toujours le
même : les catégories dans l'ordre de leur liste, puis les noms.
