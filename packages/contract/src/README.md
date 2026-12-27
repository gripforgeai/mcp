# src

Source of the package, compiled to `dist/`. `index.ts` is the only entry point.

| File                | Role                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------ |
| `load.ts`           | Reads the folder; the entry points                                                         |
| `parse.ts`          | Files to contract: JSON, lists, shapes, then each tool against its schema                  |
| `tool-rules.ts`     | Rules about one tool that a schema cannot express: names, references, examples             |
| `contract-rules.ts` | Rules about the whole: sizes (`LIMITS`), names, short forms, instructions, published tools |
| `studio-urls.ts`    | What the addresses of the site accept, and the lists the tools take from it                |
| `listing.ts`        | A tool as `tools/list` sends it                                                            |
| `manifest.ts`       | The whole contract as one object, its order and its fingerprint                            |
| `json-schema.ts`    | Walks through a JSON Schema, replaces references, short forms, placeholders                |
| `validator.ts`      | The JSON Schema validator and its messages                                                 |
| `types.ts`          | Types of the contract                                                                      |

A rule goes in `contract/schema/` when a schema can express it: editors then show it too.

**Français.** Source du paquet, compilée dans `dist/`. `index.ts` est le seul point d'entrée. `load.ts` lit le
dossier, `parse.ts` en fait un contrat, `tool-rules.ts` vérifie un outil, `contract-rules.ts` l'ensemble,
`studio-urls.ts` les adresses du site et les outils qui les reprennent. Une
règle va dans `contract/schema/` quand un schéma peut l'exprimer : les éditeurs la montrent alors aussi.
