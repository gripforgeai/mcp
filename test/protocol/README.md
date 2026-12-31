# test/protocol

Tests that speak MCP, with the real client of the official SDK, in the revisions 2025-11-25 and 2026-07-28.

- `fake-backend.test.mjs`: the [fake backend](../support/fake-backend/README.md) lists the tools of the manifest,
  answers `account_get` and every other example, and gives its errors in the form of the contract.
- `relay.test.mjs`: the program of [packages/mcp](../../packages/mcp/README.md), started as an agent starts it, in
  front of the fake backend: list, calls, refusals, scopes, cuts, delays, and the key that does not get out.
- `local-tools.test.mjs`: the tools of the computer, with a [storage](../support/README.md) that really receives and gives the
  files: parts, failures, files and folders that are refused, and where the key goes.
- `sdk-tools.test.mjs`: the tools of the SDK of games, with a [place that publishes versions](../support/README.md): what is refused
  before an archive is opened, downloads that are cut or shared, versions side by side, commands, and games that stop with the program.
- `game-sync.test.mjs`: `game_sync`, with the Git of the computer and a [repository](../support/README.md) served on the loopback: clone, pull,
  push, what is refused, big files, and the token that stays nowhere. It needs Git, and not Git LFS.
- `game-server.test.mjs`: the hosted server of a game, on a fake one that remembers: a cost announced, a yes, a stop that saves, a restore.
- `studio-window.test.mjs`: `studio_open` with a [fake window](../support/README.md): opened, absent, without a browser, without a graphical session,
  turned off, where the address goes, and the window that closes with the client.
- `zip.test.mjs`: the program of the ZIP, unzipped in an empty folder, without `node_modules`.
- `received-schema.test.mjs`: publishing a tool again from the JSON Schema that was received. The answer is in
  [docs/design](../../docs/design/README.md), whose code must stay the same as here.

**Français.** Tests qui parlent MCP avec le vrai client du SDK officiel, dans les révisions 2025-11-25 et
2026-07-28. `fake-backend.test.mjs` : le [faux backend](../support/fake-backend/README.md) liste les outils du
manifeste, répond à `account_get` et à tous les autres exemples, et rend ses erreurs dans la forme du contrat.
`relay.test.mjs` : le programme de [packages/mcp](../../packages/mcp/README.md), lancé comme un agent le lance, face
au faux backend : liste, appels, refus, portées, coupures, délais, et la clé qui ne sort pas.
`local-tools.test.mjs` : les outils du poste, avec un [stockage](../support/README.md) qui reçoit et rend vraiment les fichiers :
parties, échecs, fichiers et dossiers refusés, et où va la clé.
`sdk-tools.test.mjs` : les outils du SDK de jeux, avec un [endroit qui publie des versions](../support/README.md) : ce qui est
refusé avant d'ouvrir une archive, téléchargements coupés ou partagés, versions côte à côte, commandes, jeux arrêtés avec le programme.
`game-sync.test.mjs` : `game_sync`, avec le Git du poste et un [dépôt](../support/README.md) servi sur la boucle locale : clone, pull, push,
refus, gros fichiers, et le jeton qui ne reste nulle part. Il demande Git, pas Git LFS.
`game-server.test.mjs` : le serveur hébergé d'un jeu, sur un faux qui se souvient : coût annoncé, oui, arrêt qui sauvegarde, remise.
`studio-window.test.mjs` : `studio_open` avec une [fausse fenêtre](../support/README.md) : ouverte, absente, sans session graphique, sans
navigateur, coupée, où va l'adresse, et la fenêtre qui se ferme avec le client.
`zip.test.mjs` : le programme du ZIP, dézippé dans un dossier vide, sans `node_modules`.
`received-schema.test.mjs` : republier un outil depuis le JSON Schema reçu ; la réponse est dans
[docs/design](../../docs/design/README.md), dont le code doit rester le même qu'ici.
