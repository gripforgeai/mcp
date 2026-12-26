# GripForge MCP explorer

A static page that **shows the GripForge MCP server to a person**, the way an agent sees it: the tools as the server
lists them, the form of each one with the examples of the contract, and the studio that the server opens. It reads and
it opens studios. It does not spend, publish, write or delete: those tools are shown, and left to the agent.

It does not explain the tools. Each one has its documentation page on the site, and the explorer links to it.

The list and the forms are drawn by a third-party tool, [mcp-inspector-web](THIRD-PARTY.md). It is kept apart:

| What                    | How                                                                                                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| In this repository      | Declared in the `package.json` of this folder only, at an exact version, with its hash in the lock file of this folder. The folder is not a workspace. `build.mjs` checks its files against `vendor.json` before using them.    |
| In the browser          | It runs in a frame with `sandbox="allow-scripts"` and nothing else: no origin, so no cookie, no storage and no session; no form, no popup, no download, no way to move the page.                                                |
| Its network             | None. The page of the frame holds everything in one file, named by hash in a policy that starts from `default-src 'none'`. Its `fetch` is replaced by a message to the page.                                                    |
| The key                 | It stays in a variable of the page. The page writes it on the requests itself. The frame never receives it, and an answer that would repeat it is cleaned first.                                                                |
| What reaches the server | One address, written when the page is built and named in the policy of the page. The handshake, the lists, and the calls of the tools that are played. The page answers anything else itself, and the server never hears of it. |
| The address of a studio | The server writes it, with a token. The page checks where it leads and shows it as a link. The frame reads it with `hidden` in place of the token.                                                                              |
| Its look                | One sheet, [src/frame/overrides.css](src/frame/overrides.css), sets the colour properties the tool reads. No rule of the tool is copied.                                                                                        |
| A frame that goes away  | The policy of the page only allows a frame of its own site, so the frame cannot load another address. If it loads anything again, the page closes it and forgets the key.                                                       |

## What is played

Nothing here names a tool. A tool is played when the contract says that the hosted server runs it, that it is free, and
that it either only reads or gives back the address of a page (`opened` in its result). The same rule gives the list at
build time ([src/host/policy.js](src/host/policy.js)). The server remains the real guard: a key without the right scope
is refused there.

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

The defaults are in [explorer.json](explorer.json), with `colors`: values for the `--mcpi-*` properties, sent to the
frame, for a site that wants its own colours without touching the sheet.

`dist/` is a folder of static files. Nothing in this repository deploys it.

## Serve it

- The server must accept requests from the origin of the page (CORS), with the `authorization` header, or be on the
  same site.
- A `<meta>` cannot say who may put a page in a frame. Send `Content-Security-Policy: frame-ancestors 'none'` with
  `index.html`, and `Content-Security-Policy: sandbox allow-scripts; frame-ancestors 'self'` with `frame.html`: the
  frame is then closed even when someone opens its address directly. Without them, `frame.html` still refuses to start
  outside of a closed frame.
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

- Tried with Chrome only. The frame relies on standard behaviour (sandbox, policy by hash, `frame-src`), not checked
  in Firefox or Safari.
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
  empreinte dans une politique qui part de `default-src 'none'`. Son `fetch` devient un message à la page.
- **La clé** : elle reste dans une variable de la page, qui l'écrit elle-même sur les demandes. Le cadre ne la reçoit
  jamais, et une réponse qui la répéterait est nettoyée avant.
- **Ce qui atteint le serveur** : une seule adresse, écrite à la construction et nommée dans la politique de la page.
  La poignée de main, les listes, et les appels des outils qui se jouent. La page répond elle-même à tout le reste.
- **L'adresse d'un studio** : le serveur l'écrit, avec un jeton. La page vérifie où elle mène et la montre en lien. Le
  cadre la lit avec `hidden` à la place du jeton.
- **Son apparence** : une seule feuille, [src/frame/overrides.css](src/frame/overrides.css), pose les couleurs que
  l'outil lit. Aucune règle de l'outil n'est recopiée.
- **Un cadre qui s'en va** : la politique de la page n'admet qu'un cadre de son propre site ; s'il charge autre chose,
  la page le ferme et oublie la clé.

**Ce qui se joue.** Aucun nom d'outil n'est écrit ici. Un outil se joue quand le contrat dit que le serveur hébergé le
lance, qu'il est gratuit, et qu'il lit seulement ou rend l'adresse d'une page (`opened` dans son résultat). Le serveur
reste le vrai garde-fou : une clé sans la bonne portée y est refusée.

**Construire.** `npm ci` dans ce dossier, puis `node build.mjs`, qui écrit `dist/`. Options : `--server` (le seul
serveur que la page peut joindre ; un chemin comme `/mcp` désigne le site qui sert la page), `--docs` (où chaque outil
a sa page : `<adresse><outil>/`), `--studio-origin` (où un studio ouvert peut se trouver, plusieurs fois possible),
`--out`. Les valeurs par défaut sont dans [explorer.json](explorer.json), avec `colors` pour changer les couleurs sans
toucher à la feuille. Rien dans ce dépôt ne déploie `dist/`.

**Servir.** Le serveur doit accepter les demandes de l'origine de la page (CORS, en-tête `authorization`), ou être sur
le même site. Envoyer `Content-Security-Policy: frame-ancestors 'none'` avec `index.html`, et
`Content-Security-Policy: sandbox allow-scripts; frame-ancestors 'self'` avec `frame.html`. Une autre page peut
dessiner le cadre à la place d'`index.html` : elle reprend alors les devoirs de [src/host](src/host/README.md).

**Tester.** Depuis la racine du dépôt, après `npm ci` à la racine et ici : `npm run explorer:test` (construction, types,
tests de [test/](test/README.md)) et `npm run explorer:trial` (le cadre fermé dans le Chrome du poste, sans fenêtre).
Aucun test n'appelle GripForge.

**Limites.** Essayé avec Chrome seulement. L'outil tiers n'a pas de français : l'explorateur remplace les textes que
son écran réduit montre, les autres restent en anglais. Un studio s'ouvre dans un nouvel onglet. Un exemple du contrat
remplit un formulaire sans l'asset qu'il lui faut : copier d'abord un `asset_id` depuis une recherche. Monter la version
de l'outil tiers est une décision : changer la version, relancer `npm install` ici, lire ses changements, mettre à jour
`vendor.json`, et rejouer l'essai.
