# The page

| File        | Role                                                                                                                                                                                               |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main.js`   | Draws the page and the closed frame, keeps the key in memory, shows the link to an opened studio and to the documentation of a tool.                                                               |
| `relay.js`  | The only code that calls the server. It checks the address, asks `policy.js`, writes the request again with the key, and gives the frame an answer cleaned by `clean.js`.                          |
| `clean.js`  | What the frame may read of an answer: read as JSON, cleaned value by value, written again. No key, and no query of an address, with a scheme or not, unless the contract documents each parameter. |
| `policy.js` | The closed list of what is passed on, and the rule that says whether a tool is played. No network, no DOM.                                                                                         |
| `studio.js` | The address of an opened studio: where the page accepts to lead.                                                                                                                                   |
| `texts.js`  | Every text, in English and in French, and the texts of the third-party tool that are replaced.                                                                                                     |
| `host.css`  | The sheet of the page.                                                                                                                                                                             |

`build.mjs` adds `data.js`: the address of the server, the address parameters the contract documents, and for each tool
of the contract whether it is played, and its examples.

A page that draws the frame itself keeps these duties: `sandbox="allow-scripts"` and nothing more; a policy with
`frame-src` limited to the address of `frame.html`; the key never in a message, an address, a storage or the console; requests sent
with `relay.js`; a frame that loads twice is closed.

Messages between the page and the frame: the frame says `gfx:ready`; the page answers `gfx:init` with a private channel
and the options (language, texts, colours, address of the server, examples). On that channel the frame sends `fetch`
(a request to pass on) and `doc` (the name of a tool whose documentation the user asked for); the page sends `response`,
`refused` or `stop`.

**Français.** `main.js` dessine la page et le cadre fermé, garde la clé en mémoire, montre le lien d'un studio ouvert et
celui de la documentation d'un outil. `relay.js` est le seul code qui appelle le serveur : il contrôle l'adresse,
interroge `policy.js`, réécrit la demande avec la clé et rend au cadre une réponse nettoyée par `clean.js` (lue,
nettoyée valeur par valeur, réécrite : ni clé, ni requête d'adresse hors des paramètres que le contrat documente). `policy.js` tient la liste fermée
de ce qui passe et la règle qui dit si un outil se joue. `studio.js` juge où mène l'adresse d'un studio ouvert. `texts.js` porte tous les textes, en anglais et en français. `build.mjs` ajoute `data.js`. Une page qui
dessine elle-même le cadre garde ces devoirs : `sandbox="allow-scripts"` seul, `frame-src` limité à l'adresse de `frame.html`, la clé
jamais dans un message, une adresse, un stockage ou la console, les demandes envoyées par `relay.js`, un cadre qui se
charge deux fois est fermé.
