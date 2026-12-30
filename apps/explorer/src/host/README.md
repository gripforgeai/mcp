# The page

| File        | Role                                                                                                                                                                                                                                                                   |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main.js`   | Draws the page and the closed frame, keeps the key in memory, shows the link to an opened studio, the addresses of the last answer next to their handles, and the link to the documentation of a tool.                                                                 |
| `relay.js`  | The only code that calls the server. It checks the address, asks `policy.js`, writes the request again with the key, and gives the frame an answer cleaned by `clean.js`, with three headers, each in one form only. It keeps the addresses of an answer for the page. |
| `clean.js`  | What the frame may read of an answer: read as JSON, cleaned value by value, written again. No key; a handle (`link:1`) in place of each field the contract declares as an address, and of each text that starts with `http://` or `https://`.                          |
| `policy.js` | The closed list of what is passed on, and the rule that says whether a tool is played. No network, no DOM.                                                                                                                                                             |
| `studio.js` | An address the server gave: where the page accepts to lead. The message to the frame that reads an asset again.                                                                                                                                                        |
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

One relay is one connection: make another one with `createRelay` for each key, with a `signal` that is aborted when the key
changes or is forgotten. Without it, a late answer of the first key reaches the page while the second one is in use. `timeout`
is the time the server has to answer, 45 seconds without it, and 50 at most: the third-party tool gives up at 60; `onNoAnswer` says that it passed, and `texts.noAnswer` is the
error the frame then reads.

`handle(request, { signal })` cancels one request with its own `signal`: on `cancel`, abort the one of the `fetch` that has this
`id` and no answer yet, and ignore any other `id`. The frame sends it when its MCP client gives a `fetch` up. A client of a
protocol before 2026 sends `notifications/cancelled` instead, in a `fetch`: the relay then gives up by itself the request it
names, and still tells the server.

Messages between the page and the frame: the frame says `gfx:ready`; the page answers `gfx:init` with a private channel
and the options (language, texts, colours, address of the server, examples). On that channel the frame sends `fetch`
(a request to pass on), `cancel` (`{ type, id }`: the user cancelled that `fetch` of this frame), `doc` (the name of a tool whose documentation the user asked for) and `reread` (`{ type, state }`: what
became of a reading the page asked for, `started`, `waiting` for the pause, `queued` behind a call under way, or `missed`); the page sends `response`,
`refused`, `reread` (`{ type, tool, args }`: run this tool, which only reads, with these arguments) or `stop`. Nothing else.

The explorer sends `reread` when the user clicks its button. A page that shows the studio itself, in a frame of its own next to
the closed one, can send it when the studio says it saved. That page **must** check both, on each message, before anything
else:

- `event.source` is the window of the frame where it shows that studio (`studioFrame.contentWindow`);
- `event.origin` is exactly the origin of the address the server gave (`new URL(opened.href).origin`), never a part of it, a
  list or `*`.

One without the other is not enough: another window may have the same origin, and that frame may have gone elsewhere. The page
then gives `event.data` to `rereadOf(message, opened, data.reread)` of `studio.js`, where `opened` is what `onOpened` of the
relay gave (`assetId`, `followed`), and sends the result to the closed frame, as it is, when it is not null. The closed frame
leaves two seconds at least between two readings and keeps one at most waiting: a studio that repeats itself does not make it
call the server in a loop.

**Français.** `main.js` dessine la page et le cadre fermé, garde la clé en mémoire, montre le lien d'un studio ouvert et
celui de la documentation d'un outil. `relay.js` est le seul code qui appelle le serveur : il contrôle l'adresse,
interroge `policy.js`, réécrit la demande avec la clé et rend au cadre une réponse nettoyée par `clean.js` (lue,
nettoyée valeur par valeur, réécrite : pas de clé, et une poignée `link:1` à la place de chaque champ que le contrat
déclare comme adresse et de chaque texte qui commence par `http://` ou `https://`), avec trois en-têtes, chacun sous
une seule forme ; il garde les adresses d'une réponse pour la page, qui les liste. Le cadre n'a aucun réseau : ce
qu'il lit ne peut pas sortir, et `clean.js` n'est pas ce qui protège. `policy.js` tient la liste fermée
de ce qui passe et la règle qui dit si un outil se joue. `studio.js` juge où mène une adresse donnée par le serveur, et écrit le
message qui fait relire un asset par le cadre. `texts.js` porte tous les textes, en anglais et en français. `build.mjs` ajoute `data.js`. Un relais vaut pour une connexion : en faire un par
clé avec `createRelay`, avec un `signal` interrompu quand la clé change ou est oubliée ; sans lui, une réponse tardive de la
première clé atteint la page quand la deuxième sert. `timeout` est le temps laissé au serveur, 45 secondes sans lui, et 50 au plus : l'outil tiers abandonne à 60 ; `onNoAnswer`
dit qu'il est passé, et `texts.noAnswer` est l'erreur que lit alors le cadre. `handle(request, { signal })` annule une seule demande : à la réception
de `cancel`, interrompre celle du `fetch` qui a cet `id` et pas encore de réponse, et ignorer tout autre `id`. Un client
d'un protocole antérieur à 2026 envoie plutôt `notifications/cancelled`, dans un `fetch` : le relais abandonne alors de
lui-même la demande nommée, et le dit au serveur. Le cadre envoie
`fetch`, `cancel`, `doc`, et `reread` (ce que
devient une relecture demandée : `started`, `waiting` pendant la pause, `queued` derrière un appel en cours, ou `missed`). La page envoie au cadre
`response`, `refused`, `reread` (lancer cet outil, qui ne fait que lire, avec ces arguments) ou `stop`, et rien d'autre. L'explorateur envoie
`reread` quand l'utilisateur clique sur son bouton. Une page qui montre elle-même le studio, dans un cadre à elle, peut l'envoyer
quand le studio dit avoir enregistré. Elle **doit** contrôler les deux, à chaque message : `event.source` est la fenêtre du
cadre où elle montre ce studio, et `event.origin` est exactement l'origine de l'adresse donnée par le serveur. L'un sans l'autre
ne suffit pas. Elle donne ensuite `event.data` à `rereadOf(message, opened, data.reread)`, et envoie le résultat au cadre fermé,
tel quel, s'il n'est pas null. Le cadre fermé laisse deux secondes au moins entre deux relectures et n'en garde qu'une en
attente. Une page qui
dessine elle-même le cadre garde ces devoirs : `sandbox="allow-scripts"` seul, `frame-src` limité à l'adresse de `frame.html`, la clé
jamais dans un message, une adresse, un stockage ou la console, les demandes envoyées par `relay.js`, un cadre qui se
charge deux fois est fermé. Elle doit être du site qui sert `frame.html` : le pont ne démarre rien pour une page d'une
autre origine, quand le navigateur dit qui a dessiné le cadre.
