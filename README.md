# GripForge MCP client

[Version française](README.fr.md)

> **This repository is being rebuilt.** The [local program](packages/mcp/README.md) of the next major version
> is here and can be tried from the source, but neither the package nor the server that answers its tools is out
> yet: there is nothing useful to install from this branch.

This is the public home of `@gripforgeai/mcp`, the client that connects an AI agent to
[GripForge](https://gripforge.ai) over the Model Context Protocol (MCP).

## What to expect today

- **The version on npm (0.1.x)** was built from the previous code. That code was removed from this
  branch; it stays readable in the Git history. The npm package itself is unchanged.
- **The next version** will be a new major version. Its tools are described in the
  [reference](docs/reference/en/README.md) of the tools: _Available_ means
  available from that version, and one marked _Planned_ comes later.
- `server.json` is generated for the next version, and is sent nowhere until it is published.
- `smithery.yaml`, `glama.json` and `Dockerfile` still describe the previous version.
  The `Dockerfile` does not build on this branch, since it copies the previous code.

## Install version 1.0.0

- [gripforge-mcp-1.0.0.zip](https://media.gripforge.ai/mcp/v1.0.0/gripforge-mcp-1.0.0.zip): the local program. It only needs Node.js 22.13 or later.
  [How to use it](packages/mcp/zip/README.md).
- [gripforge-studio-window-1.0.0-linux-x64.zip](https://media.gripforge.ai/mcp/v1.0.0/gripforge-studio-window-1.0.0-linux-x64.zip): the
  studio window, for Linux x64 only. You can do without it: the agent then gives you a link to the studio.
  [Where to put it](packages/mcp/zip/studio-window/README.md).

[latest.json](https://media.gripforge.ai/mcp/latest.json) gives the current version, with the size and the SHA-256 of each archive.

## What is in this repository

| Folder                            | Content                                                        |
| --------------------------------- | -------------------------------------------------------------- |
| [contract/](contract/README.md)   | What the tools are. Data only, the single source.              |
| [generated/](generated/README.md) | What programs read: written from the contract.                 |
| [docs/](docs/README.md)           | The reference of the tools and the recipes, from the contract. |
| [plugin/](plugin/README.md)       | A plugin with one skill per recipe. Not published yet.         |
| [packages/](packages/README.md)   | The npm packages. Only `packages/mcp` is meant for npm.        |
| [apps/](apps/README.md)           | Programs that are not npm packages: studio window, explorer.   |
| [tools/](tools/README.md)         | The checks that keep this public repository clean.             |
| [test/](test/README.md)           | The tests. They run without network and without any API key.   |

## Work on it

You need Node.js 22.18 or later.

```sh
npm ci
npm run check
```

`npm run check` runs everything the CI runs. Read [CONTRIBUTING.md](CONTRIBUTING.md) before you open
a pull request, and [AGENTS.md](AGENTS.md) if you are, or if you use, an AI agent.
Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE)
