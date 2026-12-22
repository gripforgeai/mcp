# GripForge MCP client

[Version française](README.fr.md)

> **This repository is being rebuilt.** The code here does not do anything yet: it is the foundation
> (packages, checks, documentation rules, format of the tools, generated files) of the next major version.
> There is nothing to install from this branch.

This is the public home of `@gripforgeai/mcp`, the client that connects an AI agent to
[GripForge](https://gripforge.ai) over the Model Context Protocol (MCP).

## What to expect today

- **The version on npm (0.1.x)** was built from the previous code. That code was removed from this
  branch; it stays readable in the Git history. The npm package itself is unchanged.
- **The next version** will be a new major version. Its tools are described in the
  [reference](docs/reference/en/README.md) as they are designed: one marked _Planned_ cannot be called yet.
- `server.json` is generated for the next version, and is sent nowhere until it is published.
- `smithery.yaml`, `glama.json` and `Dockerfile` still describe the previous version.
  The `Dockerfile` does not build on this branch, since it copies the previous code.

## What is in this repository

| Folder                            | Content                                                      |
| --------------------------------- | ------------------------------------------------------------ |
| [contract/](contract/README.md)   | What the tools are. Data only, the single source.            |
| [generated/](generated/README.md) | What programs read: written from the contract.               |
| [docs/](docs/README.md)           | The reference of the tools, written from the contract.       |
| [packages/](packages/README.md)   | The npm packages. Only `packages/mcp` is meant for npm.      |
| [tools/](tools/README.md)         | The checks that keep this public repository clean.           |
| [test/](test/README.md)           | The tests. They run without network and without any API key. |

## Work on it

You need Node.js 22.13 or later.

```sh
npm ci
npm run check
```

`npm run check` runs everything the CI runs. Read [CONTRIBUTING.md](CONTRIBUTING.md) before you open
a pull request, and [AGENTS.md](AGENTS.md) if you are, or if you use, an AI agent.
Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE)
