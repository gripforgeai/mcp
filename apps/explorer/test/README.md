# Tests of the explorer

`npm run explorer:test`, from the root of the repository, builds the page and runs these files under the network lock
of the repository. The server is the fake backend of the repository (`test/support/fake-backend`): no test calls
GripForge.

| File              | What it proves                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `build.test.mjs`  | The third-party tool is declared here only, pinned, with its hash; the frame is drawn closed; the bridge writes the script of the tool only in a closed frame drawn by its own site; each policy is the one expected; the page stores the key nowhere; no page it opens can reach back to it; the frame does not read again in a loop; the page gives a request up at least 10 seconds before the tool does; the licence goes with the page. |
| `policy.test.mjs` | The closed list of requests, that no tool of the contract that spends, publishes or writes is played, and that a tool that quotes is left to the agent.                                                                                                                                                                                                                                                                                      |
| `relay.test.mjs`  | The journey with a real MCP client in place of the frame: list, read, open a studio. The key and the token never reach the frame, one address only is reached, the request is written again by the page, four headers pass, and three come back, each in one form only. An ended connection hears nothing more; a silent server is given up.                                                                                                 |
| `clean.test.mjs`  | What the frame reads of an answer: no key, even written with escapes, no address of a field the contract declares, whatever its form, and no address that starts with `http(s)://`.                                                                                                                                                                                                                                                          |
| `studio.test.mjs` | Where the page accepts to lead, and the messages that make the frame read an asset again.                                                                                                                                                                                                                                                                                                                                                    |
| `chrome.test.mjs` | The browser of the trial is always stopped, with its profile: when it does not answer, and when the trial ends, fails or is stopped. No browser is needed.                                                                                                                                                                                                                                                                                   |

[trial/](trial/README.md) plays the same journey in a real browser. `root.mjs` gives the tests what they take from the
rest of the repository. `temporary.mjs` gives them a folder to write in: under `TMPDIR` when it is set. The client the
tests import is declared in the `devDependencies` of this folder.

**Français.** `npm run explorer:test`, depuis la racine du dépôt, construit la page et lance ces fichiers sous le
verrou réseau du dépôt. Le serveur est le faux serveur du dépôt (`test/support/fake-backend`) : aucun test
n'appelle GripForge. `build.test.mjs` prouve que l'outil tiers n'est déclaré qu'ici, épinglé, avec son empreinte, que le
cadre est dessiné fermé, que chaque politique est celle attendue, que la page ne range la clé nulle part, qu'aucune page ouverte ne peut la joindre, que le cadre ne relit pas en boucle, que la page abandonne une demande au moins 10 secondes avant l'outil.
`policy.test.mjs` prouve la liste fermée des demandes, et qu'aucun outil du contrat qui dépense, publie ou écrit ne se
joue. `relay.test.mjs` joue le parcours avec un vrai client MCP à la place du cadre : lister, lire, ouvrir un studio.
`studio.test.mjs` contrôle où la page accepte de mener, et les messages qui font relire un asset par le cadre. `clean.test.mjs` prouve ce que le cadre lit d'une réponse : ni
clé, même échappée, ni adresse d'un champ que le contrat déclare, quelle que soit sa forme, ni adresse qui commence
par `http(s)://`. `chrome.test.mjs` prouve que le navigateur de
l'essai est toujours arrêté, sans navigateur. `temporary.mjs` donne aux tests un dossier où écrire, sous `TMPDIR`. [trial/](trial/README.md) joue le
même parcours dans un vrai navigateur.
