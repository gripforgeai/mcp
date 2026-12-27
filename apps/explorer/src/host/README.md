# The page

| File        | Role                                                                                                                                                                                                                                                                   |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main.js`   | Draws the page and the closed frame, keeps the key in memory, shows the link to an opened studio, the addresses of the last answer next to their handles, and the link to the documentation of a tool.                                                                 |
| `relay.js`  | The only code that calls the server. It checks the address, asks `policy.js`, writes the request again with the key, and gives the frame an answer cleaned by `clean.js`, with three headers, each in one form only. It keeps the addresses of an answer for the page. |
| `clean.js`  | What the frame may read of an answer: read as JSON, cleaned value by value, written again. No key; a handle (`link:1`) in place of each field the contract declares as an address, and of each text that starts with `http://` or `https://`.                          |
| `policy.js` | The closed list of what is passed on, and the rule that says whether a tool is played. No network, no DOM.                                                                                                                                                             |
| `studio.js` | An address the server gave: where the page accepts to lead. A studio that saved: the message to the frame, or none.                                                                                                                                                    |
| `texts.js`  | Every text, in English and in French, and the texts of the third-party tool that are replaced.                                                                                                                                                                         |
| `host.css`  | The sheet of the page.                                                                                                                                                                                                                                                 |

`build.mjs` adds `data.js`: the address of the server, and for each tool of the contract whether it is played, its
examples, and where its result holds an address; and `reread`, the tool that reads an asset again, or null.

The frame has no network: what it reads cannot leave. `clean.js` is not what protects; outside of the declared fields
it knows an address by its `http(s)://` start only.

A page that draws the frame itself keeps these duties: `sandbox="allow-scripts"` and nothing more; a policy with
`frame-src` limited to the address of `frame.html`; the key never in a message, an address, a storage or the console; requests sent
with `relay.js`; a frame that loads twice is closed. It must be of the site that serves `frame.html`: the bridge starts
nothing for a page of another origin, when the browser says who drew the frame.

Messages between the page and the frame: the frame says `gfx:ready`; the page answers `gfx:init` with a private channel
and the options (language, texts, colours, address of the server, examples). On that channel the frame sends `fetch`
(a request to pass on) and `doc` (the name of a tool whose documentation the user asked for); the page sends `response`,
`refused`, `reread` (`{ type, tool, args }`: run this tool, which only reads, with these arguments) or `stop`. Nothing else.

A page that shows the studio itself, in a frame of its own, reads the messages of the studio: it checks that they come from
the window and the origin of that studio, gives them to `rereadOf(message, opened, data.reread)` of `studio.js`, where
`opened` is what `onOpened` of the relay gave, and sends the result to the closed frame, as it is, when it is not null.

**Français.** `main.js` dessine la page et le cadre fermé, garde la clé en mémoire, montre le lien d'un studio ouvert et
celui de la documentation d'un outil. `relay.js` est le seul code qui appelle le serveur : il contrôle l'adresse,
interroge `policy.js`, réécrit la demande avec la clé et rend au cadre une réponse nettoyée par `clean.js` (lue,
nettoyée valeur par valeur, réécrite : pas de clé, et une poignée `link:1` à la place de chaque champ que le contrat
déclare comme adresse et de chaque texte qui commence par `http://` ou `https://`), avec trois en-têtes, chacun sous
une seule forme ; il garde les adresses d'une réponse pour la page, qui les liste. Le cadre n'a aucun réseau : ce
qu'il lit ne peut pas sortir, et `clean.js` n'est pas ce qui protège. `policy.js` tient la liste fermée
de ce qui passe et la règle qui dit si un outil se joue. `studio.js` juge où mène une adresse donnée par le serveur, et écrit le
message au cadre quand un studio a enregistré. `texts.js` porte tous les textes, en anglais et en français. `build.mjs` ajoute `data.js`. La page envoie au cadre
`response`, `refused`, `reread` (lancer cet outil, qui ne fait que lire, avec ces arguments) ou `stop`, et rien d'autre. Une page
qui montre elle-même le studio dans un cadre contrôle que ses messages viennent de sa fenêtre et de son origine, les donne à
`rereadOf(message, opened, data.reread)`, et envoie le résultat au cadre fermé, tel quel, s'il n'est pas null. Une page qui
dessine elle-même le cadre garde ces devoirs : `sandbox="allow-scripts"` seul, `frame-src` limité à l'adresse de `frame.html`, la clé
jamais dans un message, une adresse, un stockage ou la console, les demandes envoyées par `relay.js`, un cadre qui se
charge deux fois est fermé. Elle doit être du site qui sert `frame.html` : le pont ne démarre rien pour une page d'une
autre origine, quand le navigateur dit qui a dessiné le cadre.
