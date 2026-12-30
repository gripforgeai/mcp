# GripForge MCP client

[Version française](README.fr.md)

The program that connects an AI agent to [GripForge](https://gripforge.ai) over the Model Context Protocol
(MCP). Everything it needs is in this folder: you only need Node.js 22.13 or later. Nothing is installed.

With your API key, the program passes the calls of the agent on to `https://gripforge.ai/mcp`: find, make and process assets, and
open a studio. It also sends the files that the agent names and saves assets on your computer. What it lists depends on the
server and on the rights of your key.

## Use it

Unzip the archive where it can stay: it gives a folder named `gripforge-mcp`. Then set `GRIPFORGE_API_KEY`, and connect Claude
Code, or `codex`, `gemini`, `cursor`:

```sh
node <folder>/gripforge-mcp/gripforge-mcp.mjs connect claude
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

The same program is a command for you: `node <folder>/gripforge-mcp/gripforge-mcp.mjs help` lists what it can do. It is named
`gripforge` there and in its [documentation](https://github.com/gripforgeai/mcp/tree/main/docs/commands).

## Settings

- `GRIPFORGE_API_KEY`: your key. Without it, the tools are listed, and each call says what to do.
- `GRIPFORGE_API_URL`: another server than `https://gripforge.ai/mcp`. Your key is sent there: only set an address
  you trust.
- `GRIPFORGE_STUDIO_WINDOW`: a studio can open in a window of its own, if the
  [program of the window](https://github.com/gripforgeai/mcp/tree/main/apps/studio-window) is on your computer. For
  Linux x64 it is in another archive of the same version, to unzip next to this folder. It is checked before each start, and
  another file gives a link instead. `off`: only a link is given. Otherwise, the complete path of the program that you
  choose, which is then not checked. On a computer without a graphical session, the studio tools are not listed.
- `GRIPFORGE_STUDIO_GPU`: `nvidia` asks for the NVIDIA card for that window, on Linux. Never taken without being asked. Not tried
  on a real screen yet.
- `GRIPFORGE_STUDIO_DOWNLOADS`: where that window saves the files you ask for, the complete path of a folder or `off`. Without it,
  `GripForge` in your downloads.
- `GRIPFORGE_STUDIO_ORIGIN`, `GRIPFORGE_STUDIO_HEADERS`: another server whose embedded pages that window may also show, and the
  headers it asks for, one `Name: value` per line. Only set a server you trust.
- `GRIPFORGE_SDK_DIR`: the complete path of the folder where the SDK of games is installed, instead of the usual one. The tools
  `sdk_…` need no key; Linux x64 only today.
- `GRIPFORGE_SDK_URL`: another place to read the versions of the SDK from. What it gives is run on your computer: only set an
  address you trust.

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
