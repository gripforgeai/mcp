---
name: gripforge-game
description: "Make a game with GripForge on this computer: install the SDK or another version of it, create the base project, check it, play it in the browser, stop it. Use when the user asks to install the GripForge SDK, or to create, check, run or play a game locally."
---

# Make a game on this computer

Install the SDK, then create the base project of a game, check it and play it on this computer.

The SDK holds what a game needs to be made on this computer: the kits, the templates to read, the compiler that checks, and the player for the browser. This recipe needs the local program: the hosted server alone has none of these tools. No key is needed, and nothing is sent. Today the SDK exists for Linux x64 only: when `supported` is false, say so and stop.

## Steps

1. See what is installed and what can be. If a version is installed, go to step 3, unless the user wants another one.

   ```json
   {
     "tool": "sdk_list",
     "arguments": {}
   }
   ```

2. When the user asks for the SDK, tell them the size and the folder, then install the current version: their request is enough, do not ask which version. While `status` is `downloading`, tell the progress and call again after `poll_after_s` seconds.

   ```json
   {
     "tool": "sdk_download",
     "arguments": {}
   }
   ```

3. Create the base project in a new folder, chosen with the user: it writes `project.gripforge`, commented. A project that is already there is never replaced.

   ```json
   {
     "tool": "sdk_run",
     "arguments": {
       "command": "new",
       "project": "/projects/castle"
     }
   }
   ```

4. Before changing it, read the documentation that comes with this version: list the folder `docs/` in its `path`, given by `sdk_list`, and start with the page about writing a game. A page in English ends with `.en.md`. The templates and the kits of this version are listed here. A template is read, never copied.

   ```json
   {
     "tool": "sdk_run",
     "arguments": {
       "command": "list"
     }
   }
   ```

5. Check after each change. A long answer is cut: a warning names the file that has it whole. When `ok` is false and there is a `report`, each entry of `report.issues` says what is wrong and often how to correct it: correct, then check again.

   ```json
   {
     "tool": "sdk_run",
     "arguments": {
       "command": "check",
       "project": "/projects/castle"
     }
   }
   ```

6. Play it: give `url` of the result to the user. The page reads the project live: after a change, reload it. An address that answers does not prove that the game plays well: ask the user what they see.

   ```json
   {
     "tool": "sdk_run",
     "arguments": {
       "command": "demo",
       "project": "/projects/castle"
     }
   }
   ```

7. Stop it when the user has finished. It also stops with this program.

   ```json
   {
     "tool": "sdk_run",
     "arguments": {
       "command": "stop",
       "project": "/projects/castle"
     }
   }
   ```

## Versions

Versions are installed side by side, each in its own folder. A project keeps the one it was first used with, on this computer; to move it, give `version` once to `sdk_run`, then check it. Nothing is updated by itself: when `sdk_list` shows a newer current version, say so, and let the user decide. To remove a version, the user deletes its folder.

## The assets of the game

To put an asset of GripForge in the folder of the game: `mcp/guides/export`. Making one: `mcp/guides/generate`. Both need a key.

## What it does not do

`check` reads the format, the kits and their settings; a rule of the game that is wrong only shows when playing. The game is served on this computer only: it is not published, and nobody else can open its address.

The server holds the latest version of this text: read it with `doc_get`, `doc_id` `mcp/guides/game`, when a tool answers something this text does not expect. No price is written here: the answers tell what a start costs.
