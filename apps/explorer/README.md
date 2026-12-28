# GripForge MCP explorer

A static page that **shows the GripForge MCP server to a person**, the way an agent sees it: the tools as the server
lists them, the form of each one with the examples of the contract, and the studio that the server opens. It reads and
it opens studios. It does not spend, publish, write or delete: those tools are shown, and left to the agent.

It does not explain the tools. Each one has its documentation page on the site, and the explorer links to it.

The list and the forms are drawn by a third-party tool, [mcp-inspector-web](THIRD-PARTY.md). It is kept apart.

**What protects.** The frame of the tool has no network, and it never sees the key. What the frame reads cannot leave
it: in the trial, every way out that was tried gave 0 request, 0 connection and 0 datagram. Everything else below adds
to that; nothing here promises that an answer of the server is cleaned of every secret it could hold.

| What                    | How                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| In this repository      | Declared in the `package.json` of this folder only, at an exact version, with its hash in the lock file of this folder. The folder is not a workspace. `build.mjs` checks its files against `vendor.json` before using them.                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| In the browser          | It runs in a frame with `sandbox="allow-scripts"` and nothing else: no origin, so no cookie, no storage and no session; no form, no popup, no download, no way to move the page.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Its network             | None. The page of the frame holds everything in one file, named by hash in a policy that starts from `default-src 'none'`. Its `fetch` is replaced by a message to the page. Two things a policy does not close in Chrome are closed by the bridge, before the tool runs. Peer connections: the policy says `webrtc 'block'`, and the bridge takes their names away. The hints of a page (`<link rel="preconnect">`, `prerender`...): the frame cannot make such an element, since its policy refuses every text given as HTML (trusted types) and the bridge refuses to create a link, a frame, an object or a script by name.                                        |
| The key                 | It stays in a variable of the page. The page writes it on the requests itself. The frame never receives it: each answer is read as JSON, cleaned value by value and written again, so a key the server would repeat, even with escapes, does not come through. Of an event stream, the frame reads the data of each event, and no name but `message`. Of the headers of an answer, it reads three, each in one form only: `content-type` (JSON or an event stream, written by the page), `mcp-protocol-version` (a date) and `mcp-session-id` (letters, digits, `.`, `_` and `-`, 128 at most); a value of another form, or one that holds the key, is left out.       |
| What reaches the server | One address, written when the page is built and named in the policy of the page. The handshake, the lists, and the calls of the tools that are played, each one written again by the page from the message it judged, with six headers of the frame and no other: `accept`, `content-type`, `mcp-protocol-version`, `mcp-session-id`, and `mcp-method` and `mcp-name`, which the page writes from that message. The page answers anything else itself, and the server never hears of it.                                                                                                                                                                               |
| Addresses               | The frame reads a handle (`link:1`) in place of an address, and the page keeps the address. In the result of a tool, an address is known by where it is: the fields the contract declares as one (a text named `url` or `…_url`, or with the format of an address) are replaced whole, whatever they hold. Anywhere else, one rule: a text that starts with `http://` or `https://` is replaced whole, up to the next space, quote or angle bracket. The page lists the addresses of the last answer next to their handles, and shows as a link the ones that lead to an origin it accepts (`--studio-origin`); the address of an opened studio is shown the same way. |
| Its look                | One sheet, [src/frame/overrides.css](src/frame/overrides.css), sets the colour properties the tool reads. No rule of the tool is copied.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| A frame that goes away  | The policy of the page only allows a frame of its own site, and the page adds a second policy with the exact address of `frame.html` before it draws the frame: the frame cannot load another address, of the site or not. If it loads anything again, the page closes it and forgets the key.                                                                                                                                                                                                                                                                                                                                                                         |

## What is played

Nothing here names a tool. A tool is played when the contract says that the hosted server runs it, that it is free, and
that it either only reads, with the scope `read`, or gives back the address of a page (`opened` in its result). A tool that
reads with another scope, such as the team of a space, is left to the agent. The same rule gives the list at
build time ([src/host/policy.js](src/host/policy.js)). The server remains the real guard: a key without the right scope
is refused there.

No quote here: a tool that says what a generation costs is shown, and left to the agent. `notPlayed` in
[explorer.json](explorer.json) says so without naming it: `needs` lists needs of the contract, and a tool that answers
one of them is not played. `tools` is there for a tool the contract gives no way to recognise; it is empty. A name the
contract no longer has does nothing: take it out.

## Reading an asset again

A studio opens in its own tab, which cannot reach this page: `rel="noopener noreferrer"`, `referrerpolicy="no-referrer"`,
like every link here. So the page does not know when the user saved. Under the link, the button "Read the asset again" asks
the frame to run the tool named by `reread` in [explorer.json](explorer.json), on the asset the frame asked to open. One
click asks once, and nothing is asked without a click. The build keeps that tool only if it is played, only reads, and
needs nothing but an asset; without one, the button is not there.

The frame runs the tool on its sheet, and the request goes through the page like any other. It leaves two seconds at least
between two readings, and one at most waits, the last one asked: whatever the page sends, the server is not called in a loop.
It tells the page what became of the click, and the page says it: the reading started, waits for its turn, or could not be
done.

A page that shows the studio itself, in a frame next to the closed one, can ask when the studio says it saved: see
[src/host](src/host/README.md).

## Another key, or no answer

One connection has one key. Another key, or "Forget the key", ends the first connection: its requests are given up, and what
the server would still answer is not shown, neither by the page nor by the frame.

The server has 45 seconds to answer in full (`timeout` in [explorer.json](explorer.json), in milliseconds). Past that, the
request is given up, the page and the sheet of the tool say so, and the button works again. The server may still have done
what was asked: here, it only reads, or opens a studio. "Cancel", in the sheet, gives the request up before that, and a late answer is not shown.

The third-party tool gives a request up by itself after 60 seconds, and has no option for it. `timeout` stays 10 seconds under that at
least: otherwise the tool ends first, and nobody reads what the page says. A test reads the time of the tool in its script.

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

The defaults are in [explorer.json](explorer.json), with `notPlayed`, `reread` and `timeout` (see above) and `colors`: values for the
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
- Another page may draw the frame in place of `index.html`, from the same site: the bridge starts nothing when the
  browser says that a page of another origin drew it (`location.ancestorOrigins`, which Chrome and Safari give and
  Firefox does not). It then takes over the duties of [src/host](src/host/README.md): the same attributes, the same
  relay, the key out of the frame.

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
- Outside of the fields the contract declares, an address is known by its `http://` or `https://` start only. An
  address written without it in a free text (`/download/a1?token=…`, `cdn.example/file?sig=…`), or a token written
  alone, is read by the frame as the server wrote it. The frame cannot send it anywhere.
- A declared field is only found where the contract places it, in three cases less than one would expect. All three
  fall back on the rule of the `http://` or `https://` start, so only an address written without it gets through, and
  the frame still cannot send it anywhere:
  - an answer that is a list of messages (a JSON-RPC batch) instead of one message: the place of the fields is counted
    from one message, so none is found in a list. The server of GripForge answers one message per call;
  - the text of a result (`content[].text`) that is not exactly JSON: a sentence before it, JSON cut short, or JSON
    inside JSON deeper than six levels. It is then read as a plain text;
  - an object where the contract declares an address: its values are replaced, each by a handle, but the names of its
    properties are not.
- A handle stands for a whole address: the frame shows `link:1`, not where it leads. The page shows it, for an origin
  it accepts; an address that leads elsewhere, or that has no scheme, is kept and not shown.
- The key is taken out as it is written, encoded for an address, or behind JSON escapes at any depth; another encoding
  of it (base 64, another case) is not recognised. The server is the one that must not repeat a key.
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

La liste et les formulaires sont dessinés par un outil tiers, [mcp-inspector-web](THIRD-PARTY.md). Il est tenu à part.

**Ce qui protège.** Le cadre de l'outil n'a aucun réseau, et il ne voit jamais la clé. Ce que le cadre lit ne peut pas
en sortir : dans l'essai, chaque sortie tentée a donné 0 requête, 0 connexion et 0 datagramme. Tout le reste
ci-dessous s'y ajoute ; rien ici ne promet qu'une réponse du serveur est nettoyée de tout secret qu'elle pourrait
porter.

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
  jamais : chaque réponse est lue comme du JSON, nettoyée valeur par valeur puis réécrite, si bien qu'une clé que le
  serveur répéterait, même échappée, ne passe pas. D'une réponse en flux, le cadre lit les données de chaque événement,
  et aucun nom d'événement autre que `message`. Des en-têtes d'une réponse, il en lit trois, chacun sous une seule
  forme : `content-type` (JSON ou flux d'événements, écrit par la page), `mcp-protocol-version` (une date) et
  `mcp-session-id` (lettres, chiffres, `.`, `_` et `-`, 128 au plus) ; une valeur d'une autre forme, ou qui porte
  la clé, est écartée.
- **Ce qui atteint le serveur** : une seule adresse, écrite à la construction et nommée dans la politique de la page.
  La poignée de main, les listes, et les appels des outils qui se jouent, chacun réécrit par la page à partir du
  message qu'elle a jugé, avec six en-têtes du cadre et aucun autre : `accept`, `content-type`, `mcp-protocol-version`,
  `mcp-session-id`, et `mcp-method` et `mcp-name`, que la page écrit à partir de ce message. La page répond elle-même à tout le reste.
- **Les adresses** : le cadre lit une poignée (`link:1`) à la place d'une adresse, et la page garde l'adresse. Dans
  le résultat d'un outil, une adresse se reconnaît à sa place : les champs que le contrat déclare comme tels (un texte
  nommé `url` ou `…_url`, ou au format d'une adresse) sont remplacés entiers, quoi qu'ils portent. Partout ailleurs,
  une seule règle : un texte qui commence par `http://` ou `https://` est remplacé entier, jusqu'au prochain espace, guillemet ou chevron.
  La page liste les adresses de la dernière réponse à côté de leurs poignées, et montre en lien celles qui mènent à
  une origine qu'elle accepte (`--studio-origin`) ; l'adresse d'un studio ouvert est montrée de la même façon.
- **Son apparence** : une seule feuille, [src/frame/overrides.css](src/frame/overrides.css), pose les couleurs que
  l'outil lit. Aucune règle de l'outil n'est recopiée.
- **Un cadre qui s'en va** : la politique de la page n'admet qu'un cadre de son propre site, et la page en ajoute une
  seconde, avec l'adresse exacte de `frame.html`, avant de dessiner le cadre : il ne peut charger aucune autre
  adresse, du site ou non. S'il charge quoi que ce soit de nouveau, la page le ferme et oublie la clé.

**Ce qui se joue.** Aucun nom d'outil n'est écrit ici. Un outil se joue quand le contrat dit que le serveur hébergé le
lance, qu'il est gratuit, et qu'il lit seulement, avec la portée `read`, ou rend l'adresse d'une page (`opened` dans son
résultat). Un outil qui lit avec une autre portée, comme l'équipe d'un espace, est laissé à l'agent. Le serveur
reste le vrai garde-fou : une clé sans la bonne portée y est refusée. Pas de devis ici : un outil qui dit ce que coûte
une génération est montré et laissé à l'agent. Le réglage `notPlayed` d'[explorer.json](explorer.json) le dit sans le
nommer : `needs` liste des besoins du contrat, et un outil qui répond à l'un d'eux ne se joue pas ; `tools`, vide, sert
pour un outil que le contrat ne permet pas de reconnaître. Un nom que le contrat n'a plus ne fait rien : le retirer.

**Relire un asset.** Un studio s'ouvre dans son onglet, qui ne peut pas joindre cette page : `rel="noopener noreferrer"` et
`referrerpolicy="no-referrer"`, comme tous les liens d'ici. La page ne sait donc pas quand l'utilisateur a enregistré. Sous le
lien, le bouton « Relire l'asset » demande au cadre de lancer l'outil nommé par `reread` dans [explorer.json](explorer.json),
sur l'asset que le cadre a demandé d'ouvrir. Un clic demande une fois, et rien n'est demandé sans clic. La construction ne garde
cet outil que s'il se joue, ne fait que lire, et n'a besoin que d'un asset ; sans lui, pas de bouton. Le cadre laisse deux
secondes au moins entre deux relectures, et une seule attend au plus, la dernière demandée : quoi que la page envoie, le
serveur n'est pas appelé en boucle. Il dit à la page ce que devient le clic, et la page le dit : relecture lancée, en attente
de son tour, ou pas faite. Une page qui montre elle-même le studio, dans un cadre à côté du cadre fermé, peut demander
la relecture quand le studio dit avoir enregistré : voir [src/host](src/host/README.md).

**Une autre clé, ou pas de réponse.** Une connexion a une clé. Une autre clé, ou « Oublier la clé », met fin à la première : ses
demandes sont abandonnées, et ce que le serveur répondrait encore ne se montre ni dans la page ni dans le cadre. Le serveur a
45 secondes pour répondre en entier (`timeout` dans [explorer.json](explorer.json), en millisecondes). Ensuite, la demande
est abandonnée, la page et la fiche de l'outil le disent, et le bouton remarche. Le serveur peut avoir fait ce qui était
demandé : ici, il ne fait que lire, ou ouvrir un studio. « Annuler », dans la fiche, abandonne la demande avant, et une réponse tardive ne se
montre pas. L'outil tiers abandonne de lui-même une demande après 60 secondes, sans option pour le changer : `timeout` reste au moins 10 secondes en
dessous, sinon l'outil finit le premier et personne ne lit ce que dit la page. Un test lit le délai de l'outil dans son script.

**Construire.** `npm ci` dans ce dossier, puis `node build.mjs`, qui écrit `dist/`. Options : `--server` (le seul
serveur que la page peut joindre ; un chemin comme `/mcp` désigne le site qui sert la page), `--docs` (où chaque outil
a sa page : `<adresse><outil>/`), `--studio-origin` (où un studio ouvert peut se trouver, plusieurs fois possible),
`--out`. Les valeurs par défaut sont dans [explorer.json](explorer.json), avec `notPlayed`, `reread`, `timeout` et `colors`, pour changer
les couleurs sans toucher à la feuille. Rien dans ce dépôt ne déploie `dist/`.

**Servir.** Le serveur doit accepter les demandes de l'origine de la page (CORS, en-tête `authorization`), ou être sur
le même site. Envoyer `Content-Security-Policy: frame-ancestors 'none'` avec `index.html`, et
`Content-Security-Policy: sandbox allow-scripts; frame-ancestors 'self'` avec `frame.html` : à envoyer. Sans le
second, un `frame.html` ouvert seul, ou dessiné dans un cadre qui n'est pas fermé, a l'origine du site qui le sert ; ce
qui tient alors est la page elle-même : l'outil tiers y est écrit comme un texte, et le pont n'en fait un script
qu'après avoir contrôlé qu'il tourne dans un cadre sans origine. Hors d'un tel cadre, l'outil n'est jamais chargé et
rien ne démarre. Une autre page du même site peut dessiner le cadre à la place d'`index.html` : le pont ne démarre
rien quand le navigateur dit qu'une page d'une autre origine l'a dessiné (`location.ancestorOrigins`, que Chrome et
Safari donnent, pas Firefox). Elle reprend alors les devoirs de [src/host](src/host/README.md).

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
ce chemin reste le même fichier, que le cadre peut redemander au site qui sert l'explorateur, et rien d'autre. Hors
des champs que le contrat déclare, une adresse ne se reconnaît qu'à son début `http://` ou `https://` : une adresse
écrite sans lui dans un texte libre (`/download/a1?token=…`, `cdn.example/fichier?sig=…`), ou un jeton écrit seul,
est lu par le cadre tel que le serveur l'a écrit ; le cadre ne peut l'envoyer nulle part. Un champ déclaré n'est
trouvé que là où le contrat le place, ce qui manque dans trois cas ; tous retombent sur la règle du début `http://` ou
`https://`, donc seule une adresse écrite sans lui passe, et le cadre ne peut toujours l'envoyer nulle part : une
réponse qui est une liste de messages (un lot JSON-RPC) au lieu d'un message, où aucun champ n'est trouvé (le serveur
de GripForge répond un message par appel) ; le texte d'un résultat (`content[].text`) qui n'est pas exactement du JSON
(une phrase avant, du JSON coupé, ou du JSON dans du JSON au-delà de six niveaux), lu alors comme un texte simple ; un
objet là où le contrat déclare une adresse, dont les valeurs sont remplacées, chacune par une poignée, mais pas les
noms de ses propriétés. Une poignée vaut pour une
adresse entière : le cadre montre `link:1`, pas où elle mène ; la page le montre, pour une origine qu'elle accepte,
et garde sans la montrer une adresse qui mène ailleurs ou qui n'a pas de schéma. La clé est retirée telle qu'écrite,
encodée pour une adresse, ou derrière des échappements JSON à toute profondeur ; un autre encodage (base 64, autre
casse) n'est pas reconnu : c'est au serveur de ne pas répéter une clé. L'outil tiers n'a pas de français : l'explorateur remplace les textes que
son écran réduit montre, les autres restent en anglais. Un studio s'ouvre dans un nouvel onglet. Un exemple du contrat
remplit un formulaire sans l'asset qu'il lui faut : copier d'abord un `asset_id` depuis une recherche. Monter la version
de l'outil tiers est une décision : changer la version, relancer `npm install` ici, lire ses changements, mettre à jour
`vendor.json`, et rejouer l'essai.
