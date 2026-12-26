# Tests of the explorer

`npm run explorer:test`, from the root of the repository, builds the page and runs these files under the network lock
of the repository. The server is the fake backend of the repository (`test/support/fake-backend`): no test calls
GripForge.

| File              | What it proves                                                                                                                                                                                  |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `build.test.mjs`  | The third-party tool is declared here only, pinned, with its hash; the frame is drawn closed; each policy is the one expected; the page stores the key nowhere; the licence goes with the page. |
| `policy.test.mjs` | The closed list of requests, and that no tool of the contract that spends, publishes or writes is played.                                                                                       |
| `relay.test.mjs`  | The journey with a real MCP client in place of the frame: list, read, open a studio. The key and the token never reach the frame, and one address only is reached.                              |
| `studio.test.mjs` | Where the page accepts to lead, and how a secret is hidden.                                                                                                                                     |

[trial/](trial/README.md) plays the same journey in a real browser. `root.mjs` gives the tests what they take from the
rest of the repository.

**Français.** `npm run explorer:test`, depuis la racine du dépôt, construit la page et lance ces fichiers sous le
verrou réseau du dépôt. Le serveur est le faux serveur du dépôt (`test/support/fake-backend`) : aucun test
n'appelle GripForge. `build.test.mjs` prouve que l'outil tiers n'est déclaré qu'ici, épinglé, avec son empreinte, que le
cadre est dessiné fermé, que chaque politique est celle attendue, que la page ne range la clé nulle part.
`policy.test.mjs` prouve la liste fermée des demandes, et qu'aucun outil du contrat qui dépense, publie ou écrit ne se
joue. `relay.test.mjs` joue le parcours avec un vrai client MCP à la place du cadre : lister, lire, ouvrir un studio.
`studio.test.mjs` contrôle où la page accepte de mener et comment un secret est caché. [trial/](trial/README.md) joue le
même parcours dans un vrai navigateur.
