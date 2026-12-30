# Test support

`no-network.mjs` is loaded before every test, and inherited by the Node.js processes a test starts:

- a connection, a name lookup or a datagram towards anything but the loopback fails;
- reading a variable that looks like a key, a token or a password fails, except `GRIPFORGE_API_KEY`.
  Such variables are not passed to child processes.

It cannot lock a program that is not Node.js: tests do not start one, except Git and npm, offline.

`contract.mjs` builds a small contract for the tests of [contract/](../contract/README.md) and
of [gen/](../gen/README.md). `guide()` gives a valid recipe, and `naming()` the instructions that name it.

`mcp-client.mjs` connects a real MCP client, to an address or to the program of `packages/mcp`, installed in a
temporary folder as npm would, or to another program. [fake-backend/](fake-backend/README.md) is the server it talks to.

`answers.mjs` holds an answer against the whole form of the contract. `tools/list` describes a job and the warnings in a
short form, so a client that checks the list alone would miss a mistake there. The fake backend uses it on what it serves, and
`connectProgram` on every result that is not an error.

`fake-storage.mjs` is what the signed addresses lead to. It keeps the parts it receives, gives files, and can be
disturbed; its `answers` make the fake backend give these addresses. It goes on with an upload (`upload_start` with
`upload_id`), imports several uploads at once, and leaves them as they are after an analysis.

`fake-sdk.mjs` is the place where the versions of the SDK are published, with tiny versions that really run. It writes an archive
entry by entry, so that a test can publish one that must be refused, and can be disturbed.

`fake-git.mjs` is GripForge for `game_sync`: it gives a token for one game, and serves its repository with the real `git http-backend`,
which refuses a request without the right token. `fakeLfs` is a small `git-lfs` that writes down what it was asked.

`fake-studio-window.mjs` writes a small program that plays the part of `apps/studio-window`: it says the lines it was
given, checked against the schema of the real one, and writes down what it received. It needs a system that runs scripts.

**Français.** `mcp-client.mjs` branche un vrai client MCP, à une adresse ou au programme de `packages/mcp`,
installé dans un dossier temporaire comme le ferait npm, ou à un autre programme ; [fake-backend/](fake-backend/README.md) est le serveur
en face ; `answers.mjs` compare une réponse à la forme complète du contrat, car `tools/list` décrit un travail et les
avertissements en forme courte : le faux backend s'en sert pour ce qu'il sert, et `connectProgram` pour chaque résultat qui n'est
pas une erreur ; `fake-storage.mjs` est ce que visent les adresses signées : il garde les parties reçues, rend des fichiers, et
peut être perturbé ; il reprend un envoi, importe plusieurs envois à la fois, et les laisse en l'état après une analyse. `fake-sdk.mjs` est l'endroit où sont publiées les versions du SDK, avec de toutes petites versions qui tournent vraiment, et des
archives écrites entrée par entrée, pour en publier une qui doit être refusée. `fake-git.mjs` joue GripForge pour `game_sync` : il donne un jeton pour un jeu et sert son dépôt avec le vrai `git http-backend` ; `fakeLfs` est un petit
`git-lfs` qui note ce qu'on lui demande. `fake-studio-window.mjs` écrit un petit programme qui joue le rôle
d'`apps/studio-window` : il dit les lignes données, vérifiées par le schéma du vrai, et note ce qu'il a reçu.
`contract.mjs` construit un petit contrat pour les tests de [contract/](../contract/README.md)
et de [gen/](../gen/README.md). `guide()` donne une recette valide, et `naming()` les consignes qui la nomment.
`no-network.mjs` est chargé avant chaque test et transmis aux processus Node.js qu'un test
lance. Toute connexion hors de la boucle locale échoue. Lire une variable qui ressemble à une clé, un jeton
ou un mot de passe échoue, sauf `GRIPFORGE_API_KEY`. Il ne peut pas brider un programme qui n'est pas
Node.js : les tests n'en lancent pas, sauf Git et npm, hors ligne.
