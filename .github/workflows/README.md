# Workflows

- `ci.yml`: runs on every pull request and on `main` and `merge/**`. Same steps as `npm run check`,
  then the [studio window](../../apps/studio-window/README.md) on Linux, Windows and macOS, with the Chrome of the runner; on Linux, also started by the local program.
- `publish.yml`: runs on a `v*` tag only. It checks the tag, publishes to npm, then to the MCP registry.
  npm trusts this file by its name: do not rename it.

Both run on GitHub-hosted runners and use no secret. Actions are pinned by commit.

**Français.** `ci.yml` tourne sur chaque PR, sur `main` et sur `merge/**`, avec les mêmes étapes que
`npm run check`, puis construit et essaie la fenêtre de studio sous Linux, Windows et macOS, avec le Chrome du
runner. `publish.yml` ne tourne que sur un tag `v*` : il vérifie le tag, publie sur npm, puis
au registre MCP. npm reconnaît ce fichier par son nom : ne pas le renommer. Les deux tournent sur les
runners de GitHub, sans secret ; les actions sont épinglées par commit.
