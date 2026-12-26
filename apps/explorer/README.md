# GripForge MCP explorer

A static page that **shows the GripForge MCP server to a person**, the way an agent sees it: the tools as the server
lists them, the form of each one with the examples of the contract, and the studio that the server opens. It reads and
it opens studios. It does not spend, publish, write or delete: those tools are shown, and left to the agent.

It does not explain the tools. Each one has its documentation page on the site, and the explorer links to it.

The list and the forms are drawn by a third-party tool, [mcp-inspector-web](THIRD-PARTY.md). It is kept apart:

| What                    | How                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| In this repository      | Declared in the `package.json` of this folder only, at an exact version, with its hash in the lock file of this folder. The folder is not a workspace. `build.mjs` checks its files against `vendor.json` before using them.                                                                                                                                                                                                                                                                                                                                                                                                    |
| In the browser          | It runs in a frame with `sandbox="allow-scripts"` and nothing else: no origin, so no cookie, no storage and no session; no form, no popup, no download, no way to move the page.                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Its network             | None. The page of the frame holds everything in one file, named by hash in a policy that starts from `default-src 'none'`. Its `fetch` is replaced by a message to the page. Two things a policy does not close in Chrome are closed by the bridge, before the tool runs. Peer connections: the policy says `webrtc 'block'`, and the bridge takes their names away. The hints of a page (`<link rel="preconnect">`, `prerender`...): the frame cannot make such an element, since its policy refuses every text given as HTML (trusted types) and the bridge refuses to create a link, a frame, an object or a script by name. |
| The key                 | It stays in a variable of the page. The page writes it on the requests itself. The frame never receives it: each answer is read, cleaned value by value and written again, so a key the server would repeat, even with escapes, does not come through. Of an event stream, the frame reads the data of each event, and no name but `message`.                                                                                                                                                                                                                                                                                   |
| What reaches the server | One address, written when the page is built and named in the policy of the page. The handshake, the lists, and the calls of the tools that are played, each one written again by the page from the message it judged, with four headers of the frame (`accept`, `content-type`, `mcp-protocol-version`, `mcp-session-id`) and no other. The page answers anything else itself, and the server never hears of it.                                                                                                                                                                                                                |
| Addresses               | In every answer, whatever the tool, the frame reads an address with its query only when the contract documents each of its parameters. Any other parameter is a doubt (a token, a signature): the frame reads `?hidden`. A fragment, a user name and a token in the path are hidden too. An address is read as one with or without a scheme (`/download/a1?token=…`, `//host/file?sig=…`), as a value or as the name of a property. The address of an opened studio goes whole to the page, which checks where it leads and shows it as a link.                                                                                 |
| Its look                | One sheet, [src/frame/overrides.css](src/frame/overrides.css), sets the colour properties the tool reads. No rule of the tool is copied.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| A frame that goes away  | The policy of the page only allows a frame of its own site, and the page adds a second policy with the exact address of `frame.html` before it draws the frame: the frame cannot load another address, of the site or not. If it loads anything again, the page closes it and forgets the key.                                                                                                                                                                                                                                                                                                                                  |

## What is played

Nothing here names a tool. A tool is played when the contract says that the hosted server runs it, that it is free, and
that it either only reads or gives back the address of a page (`opened` in its result). The same rule gives the list at
build time ([src/host/policy.js](src/host/policy.js)). The server remains the real guard: a key without the right scope
is refused there.

No quote here: a tool that says what a generation costs is shown, and left to the agent. `notPlayed` in
[explorer.json](explorer.json) says so without naming it: `needs` lists needs of the contract, and a tool that answers
one of them is not played. `tools` is there for a tool the contract gives no way to recognise; it is empty. A name the
contract no longer has does nothing: take it out.

## Build

```sh
npm ci                       # in this folder: the third-party tool and what it needs, nothing else
node build.mjs               # writes dist/
```

| Option                     | Default                                                 | Meaning                                                                                        |
| -------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `--server <address>`       | `https://gripforge.ai/mcp`                              | The only server the page may reach. A path such as `/mcp` means the site that serves the page. |
| `--docs <address>`         | `https://gripforge.ai/mcp-docs/`                        | Where each tool has its documentation page: `<address><tool>/`.                                |
| `--studio-origin <origin>` | `https://gripforge.ai` and `https://embed.gripforge.ai` | Where an opened studio may be. May be given several times.                                     |
| `--out <folder>`           | `dist`                                                  | Folder to write. It is emptied first.                                                          |

The defaults are in [explorer.json](explorer.json), with `notPlayed` (see above) and `colors`: values for the
`--mcpi-*` properties, sent to the frame, for a site that wants its own colours without touching the sheet.

`dist/` is a folder of static files. Nothing in this repository deploys it.

## Serve it

- The server must accept requests from the origin of the page (CORS), with the `authorization` header, or be on the
  same site.
- A `<meta>` cannot say who may put a page in a frame. Send `Content-Security-Policy: frame-ancestors 'none'` with
  `index.html`, and `Content-Security-Policy: sandbox allow-scripts; frame-ancestors 'self'` with `frame.html`: the
  frame is then closed even when someone opens its address directly. Send them. Without the second one, a `frame.html`
  opened by itself, or drawn in a frame that is not closed, has the origin of the site that serves it; what holds then
  is the page itself: the third-party tool is written in it as a text, and the bridge makes a script of it only after
  it checked that it runs in a frame without an origin. Outside of one, the tool is never loaded and nothing starts.
- Another page may draw the frame in place of `index.html`. It then takes over the duties of
  [src/host](src/host/README.md): the same attributes, the same relay, the key out of the frame.

## Test

From the root of the repository, after `npm ci` there and here:

```sh
npm run explorer:test        # build, types, and the tests of test/
npm run explorer:trial       # the closed frame in the Chrome of the computer, without a window
```

See [test/](test/README.md). No test calls GripForge: the server is the fake one of the repository.

## Limits

- Tried with Chrome only. The frame relies on standard behaviour (sandbox, policy by hash, `frame-src` with a path,
  a policy added by script, `webrtc 'block'`, trusted types), not checked in Firefox or Safari.
- No policy keeps Chrome from following a link hint, nor from opening a peer connection: in the trial, before this was
  closed, a `prerender` link and a peer connection made in the frame both reached the outside, and the Chrome of the
  trial does not apply `webrtc 'block'` (the trial measures it and prints what it finds). What closes both is the
  script of the bridge: it takes the names of peer connections away and leaves the tool no way to make a link or
  another frame; the trial tries every way it knows. It is a guard written in this folder, not one of the browser:
  read it again when the tool or the browser changes.
- The policy of the frame names `frame.html` by its path: a query after it is still the same file. The frame can ask
  the site that serves the explorer for that one file again, and nothing else.
- The frame reads the path of an address, not its query, unless the contract documents every parameter: a download
  address is shown by the server to the agent, not here.
- Cleaning an answer is a reading of texts, with what that cannot know. A token is recognised by where it is written
  (a query, a fragment, a user name, a parameter of a path) or by its shape in a path (a signed token, or 40 signs
  and more): a short token written as a plain part of a path (`/t/<token>/file`) is read as a name. A token cut by a
  space or a new line keeps its end. A parameter the contract documents is read, unless its value is a token by its
  shape or holds an address with something to hide. The key is taken out as it is written, encoded for an address, or
  behind JSON escapes at any depth; another encoding of it (base 64, another case) is not recognised. The server is
  the one that must not repeat a key, and the frame has no way to send what it reads.
- The third-party tool has no French: the explorer replaces the texts its reduced screen shows, the others stay in
  English.
- A studio opens in a new tab. Showing it in the page is the business of the site that hosts the explorer.
- An example of the contract fills a form without the asset it needs: copy an `asset_id` from a search first.
- Updating the third-party tool is a decision: change the version, run `npm install` here, read its changes, update
  `vendor.json`, and run the trial again.

## Français

Une page statique qui **montre le serveur MCP de GripForge à une personne**, tel qu'un agent le voit : les outils tels
que le serveur les liste, le formulaire de chacun avec les exemples du contrat, et le studio que le serveur ouvre. Elle
lit et elle ouvre des studios. Elle ne dépense pas, ne publie pas, n'écrit pas et ne supprime rien : ces outils sont
montrés, et laissés à l'agent.

Elle n'explique pas les outils. Chacun a sa page de documentation sur le site, et l'explorateur y renvoie.

La liste et les formulaires sont dessinés par un outil tiers, [mcp-inspector-web](THIRD-PARTY.md). Il est tenu à part :

- **Dans le dépôt** : déclaré dans le seul `package.json` de ce dossier, à une version exacte, avec son empreinte dans
  le fichier de verrou de ce dossier, qui n'est pas un workspace. `build.mjs` contrôle ses fichiers contre
  `vendor.json` avant de s'en servir.
- **Dans le navigateur** : il tourne dans un cadre `sandbox="allow-scripts"`, sans rien d'autre. Pas d'origine, donc
  ni cookie, ni stockage, ni session ; ni formulaire, ni fenêtre, ni téléchargement, ni moyen de déplacer la page.
- **Son réseau** : aucun. La page du cadre tient en un fichier, dont chaque script et chaque feuille est nommé par son
  empreinte dans une politique qui part de `default-src 'none'`. Son `fetch` devient un message à la page. Deux choses
  qu'une politique ne ferme pas dans Chrome sont fermées par le pont, avant que l'outil tourne : les connexions pair à
  pair (la politique dit `webrtc 'block'`, le pont retire leurs noms) et les indices de lien (le cadre ne peut
  fabriquer ni lien, ni cadre, ni objet, ni script : la politique refuse tout texte donné comme HTML, et le pont
  refuse leur création par nom).
- **La clé** : elle reste dans une variable de la page, qui l'écrit elle-même sur les demandes. Le cadre ne la reçoit
  jamais : chaque réponse est lue, nettoyée valeur par valeur puis réécrite, si bien qu'une clé que le serveur
  répéterait, même échappée, ne passe pas. D'une réponse en flux, le cadre lit les données de chaque événement, et
  aucun nom d'événement autre que `message`.
- **Ce qui atteint le serveur** : une seule adresse, écrite à la construction et nommée dans la politique de la page.
  La poignée de main, les listes, et les appels des outils qui se jouent, chacun réécrit par la page à partir du
  message qu'elle a jugé, avec quatre en-têtes du cadre (`accept`, `content-type`, `mcp-protocol-version`,
  `mcp-session-id`) et aucun autre. La page répond elle-même à tout le reste.
- **Les adresses** : dans toute réponse, quel que soit l'outil, le cadre lit une adresse avec sa requête seulement si
  le contrat documente chacun de ses paramètres. Tout autre paramètre est un doute (jeton, signature) : le cadre lit
  `?hidden`. Un fragment, un nom d'utilisateur et un jeton dans le chemin sont cachés aussi. Une adresse est lue comme telle avec ou sans schéma (`/download/a1?token=…`, `//hôte/fichier?sig=…`), en valeur comme en nom de propriété. L'adresse d'un studio
  ouvert va entière à la page, qui vérifie où elle mène et la montre en lien.
- **Son apparence** : une seule feuille, [src/frame/overrides.css](src/frame/overrides.css), pose les couleurs que
  l'outil lit. Aucune règle de l'outil n'est recopiée.
- **Un cadre qui s'en va** : la politique de la page n'admet qu'un cadre de son propre site, et la page en ajoute une
  seconde, avec l'adresse exacte de `frame.html`, avant de dessiner le cadre : il ne peut charger aucune autre
  adresse, du site ou non. S'il charge quoi que ce soit de nouveau, la page le ferme et oublie la clé.

**Ce qui se joue.** Aucun nom d'outil n'est écrit ici. Un outil se joue quand le contrat dit que le serveur hébergé le
lance, qu'il est gratuit, et qu'il lit seulement ou rend l'adresse d'une page (`opened` dans son résultat). Le serveur
reste le vrai garde-fou : une clé sans la bonne portée y est refusée. Pas de devis ici : un outil qui dit ce que coûte
une génération est montré et laissé à l'agent. Le réglage `notPlayed` d'[explorer.json](explorer.json) le dit sans le
nommer : `needs` liste des besoins du contrat, et un outil qui répond à l'un d'eux ne se joue pas ; `tools`, vide, sert
pour un outil que le contrat ne permet pas de reconnaître. Un nom que le contrat n'a plus ne fait rien : le retirer.

**Construire.** `npm ci` dans ce dossier, puis `node build.mjs`, qui écrit `dist/`. Options : `--server` (le seul
serveur que la page peut joindre ; un chemin comme `/mcp` désigne le site qui sert la page), `--docs` (où chaque outil
a sa page : `<adresse><outil>/`), `--studio-origin` (où un studio ouvert peut se trouver, plusieurs fois possible),
`--out`. Les valeurs par défaut sont dans [explorer.json](explorer.json), avec `notPlayed` et `colors`, pour changer
les couleurs sans toucher à la feuille. Rien dans ce dépôt ne déploie `dist/`.

**Servir.** Le serveur doit accepter les demandes de l'origine de la page (CORS, en-tête `authorization`), ou être sur
le même site. Envoyer `Content-Security-Policy: frame-ancestors 'none'` avec `index.html`, et
`Content-Security-Policy: sandbox allow-scripts; frame-ancestors 'self'` avec `frame.html` : à envoyer. Sans le
second, un `frame.html` ouvert seul, ou dessiné dans un cadre qui n'est pas fermé, a l'origine du site qui le sert ; ce
qui tient alors est la page elle-même : l'outil tiers y est écrit comme un texte, et le pont n'en fait un script
qu'après avoir contrôlé qu'il tourne dans un cadre sans origine. Hors d'un tel cadre, l'outil n'est jamais chargé et
rien ne démarre. Une autre page peut
dessiner le cadre à la place d'`index.html` : elle reprend alors les devoirs de [src/host](src/host/README.md).

**Tester.** Depuis la racine du dépôt, après `npm ci` à la racine et ici : `npm run explorer:test` (construction, types,
tests de [test/](test/README.md)) et `npm run explorer:trial` (le cadre fermé dans le Chrome du poste, sans fenêtre).
Aucun test n'appelle GripForge.

**Limites.** Essayé avec Chrome seulement. Aucune politique n'empêche Chrome de suivre un indice de lien ni d'ouvrir une
connexion pair à pair : dans l'essai, avant fermeture, un lien `prerender` et une connexion pair à pair faits dans le
cadre atteignaient le dehors, et le Chrome de l'essai n'applique pas `webrtc 'block'` (l'essai le mesure et l'écrit).
Ce qui ferme les deux est le script du pont : il retire les noms des connexions pair à pair et ne laisse à l'outil
aucun moyen de fabriquer un lien ou un autre cadre (texte en HTML refusé par la politique, création par nom refusée par
le pont) ; l'essai tente tous les moyens qu'il connaît. C'est une garde écrite ici, pas celle du
navigateur : à relire quand l'outil ou le navigateur change. La politique du cadre nomme `frame.html` par son chemin : une requête après
ce chemin reste le même fichier, que le cadre peut redemander au site qui sert l'explorateur, et rien d'autre. Le cadre
lit le chemin d'une adresse, pas sa requête, sauf si le contrat en documente chaque paramètre. Nettoyer une réponse, c'est lire des textes, avec ce que cela ne peut pas savoir : un jeton se reconnaît à sa place (requête, fragment, nom d'utilisateur, paramètre d'un chemin) ou à sa forme dans un chemin (jeton signé, ou 40 signes et plus) ; un jeton court écrit comme une simple partie de chemin (`/t/<jeton>/fichier`) est lu comme un nom, et un jeton coupé par un espace ou un saut de ligne garde sa fin. Un paramètre que le contrat documente est lu, sauf si sa valeur a la forme d'un jeton ou porte une adresse qui a quelque chose à cacher. La clé est retirée telle qu'écrite, encodée pour une adresse, ou derrière des échappements JSON à toute profondeur ; un autre encodage (base 64, autre casse) n'est pas reconnu. C'est au serveur de ne pas répéter une clé, et le cadre n'a aucun moyen d'envoyer ce qu'il lit. L'outil tiers n'a pas de français : l'explorateur remplace les textes que
son écran réduit montre, les autres restent en anglais. Un studio s'ouvre dans un nouvel onglet. Un exemple du contrat
remplit un formulaire sans l'asset qu'il lui faut : copier d'abord un `asset_id` depuis une recherche. Monter la version
de l'outil tiers est une décision : changer la version, relancer `npm install` ici, lire ses changements, mettre à jour
`vendor.json`, et rejouer l'essai.
