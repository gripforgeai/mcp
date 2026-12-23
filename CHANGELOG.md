# Changelog

Versions follow semantic versioning. Dates are written year-month-day.

## Unreleased

The client is being rebuilt from an empty repository. Nothing is usable yet.

- Removed: the code of the 0.1.x versions. It stays in the Git history and on npm.
- Added: empty packages, checks of the public repository, tests, continuous integration.
- Added: the format of the contract of the tools, its checks, and the declaration of a first planned tool.
- Added: files generated from the contract: manifest, types, reference in English and in French, `server.json`.
- Added: tests with a real MCP client, and a note on publishing received tools again.
- Added: the declaration of the 16 other hosted tools, planned: assets, uploads, generations, studios, jobs,
  documentation. None can be called yet. A finished job can carry values as well as assets.
- Added: the local program, which lists the tools of the hosted server and passes the calls on. Without a key it
  still lists the tools, and says how to get one. The tools themselves are not served yet.
- Added: the key goes to the configured server only, never over plain `http://` nor after a redirect to another one.
- Added: two planned tools of the local program. `asset_upload` sends a file of the computer, by parts, and goes on after a
  failure. `asset_download` saves the files of an asset in a folder, checked, without replacing anything unless asked.
- Added: the program that opens a studio page in its own window, on a graphical session, with Chrome or Chromium. It
  is not distributed yet.
- Added: the local program opens the page of `studio_open` in that window when it is on the computer. Otherwise the agent
  gets the link and the reason. `GRIPFORGE_STUDIO_WINDOW` gives its place, or turns it off. `GRIPFORGE_STUDIO_GPU` asks for
  a graphics card, such as `nvidia`. Without a graphical session, the studio tools are not listed.
- Added: `npm run zip` builds an archive of the local program that only needs Node.js: nothing to install.
- Changed: a version is published by a `v*` tag only. A push to a branch no longer publishes.
- Changed: Node.js 22.13 or later will be required.

## 0.1.168

Last version built from the previous code.
