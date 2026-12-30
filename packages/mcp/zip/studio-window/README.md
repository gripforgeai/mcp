# GripForge studio window for Linux x64

[Version française](README.fr.md)

A program that opens **one window** on a page of [GripForge](https://gripforge.ai) made to be embedded, such as a studio,
and stops when that window is closed.

The GripForge MCP client starts this program when an agent opens a studio. You do not start it yourself. Without it, the agent
gives you a link to the studio instead.

## What it needs

- Linux on an x86-64 processor, with glibc 2.34 or later.
- A graphical session, X11 or Wayland.
- Google Chrome or Chromium, installed on the computer. A snap is not accepted. No browser is in this archive.

## Where to put it

Unzip the archive **in the folder that already holds `gripforge-mcp`**, from the archive of the client **of the same
version**. The two folders must be side by side:

```
<folder>/gripforge-mcp/gripforge-mcp.mjs
<folder>/gripforge-studio-window/gripforge-studio-window
```

Nothing else is installed. If your tool for archives loses the right to run the program, give it back with
`chmod +x gripforge-studio-window`.

To change version, delete both folders and unzip both new archives. The client knows the SHA-256 of the program that
came with it: it does not start another one, and gives a link instead. The program never updates itself.

## Look at your computer

```sh
<folder>/gripforge-studio-window/gripforge-studio-window doctor
```

It says whether a window can open, with which browser and which graphics card, and what is missing. It opens nothing.

## What is in the folder

| File                         | Role                                                                   |
| ---------------------------- | ---------------------------------------------------------------------- |
| `gripforge-studio-window`    | The program.                                                           |
| `README.md`, `README.fr.md`  | This page, in English and in French.                                   |
| `LICENSE`                    | The licence of the program.                                            |
| `THIRD-PARTY-LICENSES.txt`   | The licences of the dependencies.                                      |
| `RUST-LIBRARY-LICENSES.html` | The licences of the standard library of Rust, which is in the program. |

The source is public: [github.com/gripforgeai/mcp](https://github.com/gripforgeai/mcp).
