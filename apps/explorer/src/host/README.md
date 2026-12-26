# The page

| File        | Role                                                                                                                                         |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `main.js`   | Draws the page and the closed frame, keeps the key in memory, shows the link to an opened studio and to the documentation of a tool.         |
| `relay.js`  | The only code that calls the server. It checks the address, asks `policy.js`, adds the key, and cleans the answer before the frame reads it. |
| `policy.js` | The closed list of what is passed on, and the rule that says whether a tool is played. No network, no DOM.                                   |
| `studio.js` | The address of an opened studio: where the page accepts to lead, and its secrets, hidden from the frame.                                     |
| `texts.js`  | Every text, in English and in French, and the texts of the third-party tool that are replaced.                                               |
| `host.css`  | The sheet of the page.                                                                                                                       |

`build.mjs` adds `data.js`: the address of the server, and for each tool of the contract whether it is played, and its
examples.

A page that draws the frame itself keeps these duties: `sandbox="allow-scripts"` and nothing more; a policy with
`frame-src` limited to its own site; the key never in a message, an address, a storage or the console; requests sent
with `relay.js`; a frame that loads twice is closed.

Messages between the page and the frame: the frame says `gfx:ready`; the page answers `gfx:init` with a private channel
and the options (language, texts, colours, address of the server, examples). On that channel the frame sends `fetch`
(a request to pass on) and `doc` (the name of a tool whose documentation the user asked for); the page sends `response`,
`refused` or `stop`.

**Français.** `main.js` dessine la page et le cadre fermé, garde la clé en mémoire, montre le lien d'un studio ouvert et
celui de la documentation d'un outil. `relay.js` est le seul code qui appelle le serveur : il contrôle l'adresse,
interroge `policy.js`, ajoute la clé et nettoie la réponse avant que le cadre la lise. `policy.js` tient la liste fermée
de ce qui passe et la règle qui dit si un outil se joue. `studio.js` juge l'adresse d'un studio ouvert et cache ses
secrets au cadre. `texts.js` porte tous les textes, en anglais et en français. `build.mjs` ajoute `data.js`. Une page qui
dessine elle-même le cadre garde ces devoirs : `sandbox="allow-scripts"` seul, `frame-src` limité à son site, la clé
jamais dans un message, une adresse, un stockage ou la console, les demandes envoyées par `relay.js`, un cadre qui se
charge deux fois est fermé.
