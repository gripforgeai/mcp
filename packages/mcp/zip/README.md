# GripForge MCP client

[Version française](README.fr.md)

The program that connects an AI agent to [GripForge](https://gripforge.ai) over the Model Context Protocol
(MCP). Everything it needs is in this folder: you only need Node.js 22.13 or later. Nothing is installed.

> **Not useful yet.** The program starts and lists its tools, but the server that answers them is not out yet.
> What it lists with a key depends on the server.

## Use it

Unzip the archive where it can stay: it gives a folder named `gripforge-mcp`. Then give your agent the full path
of `gripforge-mcp.mjs`. With Claude Code:

```sh
claude mcp add gripforge -e GRIPFORGE_API_KEY=<your key> -- node <folder>/gripforge-mcp/gripforge-mcp.mjs
```

With a client that reads a JSON file:

```json
{
  "mcpServers": {
    "gripforge": {
      "command": "node",
      "args": ["<folder>/gripforge-mcp/gripforge-mcp.mjs"],
      "env": { "GRIPFORGE_API_KEY": "<your key>" }
    }
  }
}
```

To change version, delete the folder and unzip the new archive in the same place. The program never updates itself.

## Settings

- `GRIPFORGE_API_KEY`: your key. Without it, the tools are listed, and each call says what to do.
- `GRIPFORGE_API_URL`: another server than `https://gripforge.ai/mcp`. Your key is sent there: only set an address
  you trust.
- `GRIPFORGE_STUDIO_WINDOW`: a studio can open in a window of its own, if the
  [program of the window](https://github.com/gripforgeai/mcp/tree/main/apps/studio-window), which is not in this folder, is on
  your computer. `off`: only a link is given. Otherwise, the complete path of that program, when it is not in its usual place. On a computer
  without a graphical session, the studio tools are not listed.
- `GRIPFORGE_STUDIO_GPU`: `nvidia` asks for the NVIDIA card for that window, on Linux. Never taken without being asked. Not tried
  on a real screen yet.

## What is in the folder

| File                        | Role                                                   |
| --------------------------- | ------------------------------------------------------ |
| `gripforge-mcp.mjs`         | The program, with the code of its dependencies.        |
| `manifest.json`             | The tools it knows. Keep it next to the program.       |
| `studio-window.json`        | Only with a studio window: the SHA-256 of its program. |
| `README.md`, `README.fr.md` | This page, in English and in French.                   |
| `LICENSE`                   | The licence of the program.                            |
| `THIRD-PARTY-LICENSES.txt`  | The licences of the dependencies.                      |

The source is public: [github.com/gripforgeai/mcp](https://github.com/gripforgeai/mcp).
