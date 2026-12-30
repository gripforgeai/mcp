# Contributing

[Version française](CONTRIBUTING.fr.md)

The repository is being rebuilt: see [README.md](README.md) for its state. AI agents also follow
[AGENTS.md](AGENTS.md).

## Set up

Node.js 22.18 or later, and npm. Nothing else, except for [apps/studio-window](apps/studio-window/README.md), which
needs Rust: `rustup` installs the right version by itself.

```sh
npm ci
npm run check
```

| Command          | What it does                                                                                                                                                                        |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run format` | Formats every file.                                                                                                                                                                 |
| `npm run lint`   | Looks for mistakes in the code.                                                                                                                                                     |
| `npm run build`  | Compiles the packages, and writes the program of `packages/mcp`.                                                                                                                    |
| `npm run zip`    | Writes the ZIP that only needs Node.js, and its `latest.json`, in `dist/zip/`. Commit first. It publishes nothing. An option adds the studio window, see [tools/](tools/README.md). |
| `npm run gen`    | Compiles, then writes what comes from the contract: [generated/](generated/README.md), the reference, the recipes, the plugin, `server.json`.                                       |
| `npm run guard`  | Runs the checks of this repository, see [tools/](tools/README.md).                                                                                                                  |
| `npm test`       | Compiles, then runs the tests, see [test/](test/README.md).                                                                                                                         |
| `npm run check`  | The checks above, as the CI runs them. It writes nothing.                                                                                                                           |

`npm run check` does not build the studio window. From its folder: `cargo fmt --check`, `cargo clippy --locked
--all-targets -- -D warnings`, `cargo test --locked`.

`npm run check` does not test the [explorer](apps/explorer/README.md) either: run `npm ci` in `apps/explorer`, then
`npm run explorer:test` and `npm run explorer:trial` from the root.

## Propose a change

1. During the rebuild, start a `feat/<topic>` branch from `merge/clean_mcp` and open a **draft** pull
   request towards `merge/clean_mcp`.
2. Keep to one feature, with its tests and its documentation, in English and in French.
3. Add a line to [CHANGELOG.md](CHANGELOG.md) when a user would notice the change.
4. To add a tool, follow the [recipe of AGENTS.md](AGENTS.md#add-a-tool).
5. After a change in `contract/` or in the version, run `npm run gen` and commit what it writes. When the site changes what
   its addresses accept, start with `npm run copy:urls -- <its file>`: never edit `contract/studio-urls.json`, see
   [tools/](tools/README.md).
6. Run `npm run check`. In the pull request, say what changes, what you tested and what you did not.

Pushing to `main` directly, force-pushing and skipping a hook are not accepted.

## This repository is public

No internal information, no personal data, no secret, in files as in commit messages and pull requests.
Commits carry your e-mail address: set `git config user.email` to your GitHub `noreply` address first.
The checks use allow lists: when one refuses a legitimate address or file, add it to
[tools/public-allow.json](tools/public-allow.json) and explain why in the pull request.

If you find a leaked secret, do not open an issue about it: it would point everyone to it. Contact
GripForge through [gripforge.ai](https://gripforge.ai).

## Publish

Only a maintainer sets a version tag and publishes. Neither a push nor a tag publishes anything.

1. A pull request prepares the version: its number in the packages, its stable tools in
   [contract/released.json](contract/README.md), then `npm run gen`, which copies the number into `server.json`.
2. Once it is on `main`, a maintainer sets the tag, `v1.2.3`, on `main`. `npm run zip -- --tag v1.2.3` then builds the
   ZIP of that version. It stops unless the tag, the package and `server.json` carry the same version, the contract
   is valid and records it, no tool is still waited for, and no tool sends to a page that no server opens yet
   (`availability: planned` in [contract/studios.json](contract/README.md)).
3. npm and the MCP registry are a separate decision: a maintainer starts the
   [publishing workflow](.github/workflows/README.md) by hand, on that tag. It applies the same checks, and what npm
   needs. The package is marked `private` for now, so npm would refuse it; the ZIP does not depend on that.
