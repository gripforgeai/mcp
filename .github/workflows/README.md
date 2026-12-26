# Workflows

- `ci.yml`: runs on every pull request and on `main` and `merge/**`. Same steps as `npm run check`,
  then the [studio window](../../apps/studio-window/README.md) on Linux, Windows and macOS, with the Chrome of the runner; on Linux, also started by the local program.
  The job `explorer` installs [apps/explorer](../../apps/explorer/README.md) from its own lock file, builds it, and proves its closed frame in the Chrome of the runner. It deploys nothing.
- `publish.yml`: started by hand by a maintainer, on a `v*` tag that is on `main`; it refuses a branch. It
  checks the version, publishes to npm, then to the MCP registry. npm trusts this file by its name: do not
  rename it.

Setting a tag starts no workflow.

Both run on GitHub-hosted runners and use no secret. Actions are pinned by commit.

**Français.** `ci.yml` tourne sur chaque PR, sur `main` et sur `merge/**`, avec les mêmes étapes que
`npm run check`, puis construit et essaie la fenêtre de studio sous Linux, Windows et macOS, avec le Chrome du
runner ; le job `explorer` installe [apps/explorer](../../apps/explorer/README.md) depuis son propre verrou, le
construit et prouve son cadre fermé dans le Chrome du runner, sans rien déployer. `publish.yml` est lancé à la main par un mainteneur, sur un tag `v*` présent dans `main` ; il
refuse une branche. Il vérifie la version, publie sur npm, puis au registre MCP. npm reconnaît ce fichier par
son nom : ne pas le renommer. Poser un tag ne lance aucun workflow. Les deux tournent sur les
runners de GitHub, sans secret ; les actions sont épinglées par commit.
