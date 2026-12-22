# packages

The npm packages of this repository. `contract` reads and checks the
[contract of the tools](../contract/README.md); the two others are empty for now.

| Package                        | Name                        | Published on npm |
| ------------------------------ | --------------------------- | ---------------- |
| [contract](contract/README.md) | `@gripforgeai/mcp-contract` | no               |
| [core](core/README.md)         | `@gripforgeai/mcp-core`     | no               |
| [mcp](mcp/README.md)           | `@gripforgeai/mcp`          | yes, later       |

`mcp` may use `core` and `contract`, `core` may use `contract`, `contract` uses neither.

**Français.** Les paquets npm de ce dépôt. `contract` lit et vérifie le contrat des outils ; les deux
autres sont vides pour l'instant. `mcp` peut utiliser `core` et `contract`, `core` peut utiliser `contract`,
`contract` n'utilise aucun des deux. Seul `mcp` sera publié.
