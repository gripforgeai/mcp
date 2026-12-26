# apps

Programs that are not npm packages. Each one builds alone. The local program starts the studio window when it is on
the computer: see [packages/mcp](../packages/mcp/README.md#studio-window).

- [studio-window/](studio-window/README.md): opens a GripForge studio page in its own window. Written in Rust.
- [explorer/](explorer/README.md): a static page that shows the tools of the MCP server to a person and opens studios.
  It has its own `package.json` and lock file: the third-party tool it shows is installed there and nowhere else.

**Français.** Les programmes qui ne sont pas des paquets npm. Chacun se construit seul. Le programme local lance la
fenêtre de studio quand elle est sur le poste : voir [packages/mcp](../packages/mcp/README.md#studio-window). `studio-window` ouvre une page de studio GripForge dans sa propre fenêtre ; il est écrit en
Rust. `explorer` est une page statique qui montre les outils du serveur MCP à une personne et ouvre des studios ; il a son
propre `package.json` et son fichier de verrou : l'outil tiers qu'il montre est installé là et nulle part ailleurs.
