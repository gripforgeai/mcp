# Source of the studio window

`main.rs` runs one command and prints its result. The rest is a library, so that the tests can use it.

| File                      | Role                                                                               |
| ------------------------- | ---------------------------------------------------------------------------------- |
| `args.rs`                 | The command line. Its messages never repeat what was typed.                        |
| `address.rs`              | The address, which holds a token, and the origins admitted in the window.          |
| `system.rs`               | What is read of the computer: variables, system files. Tests give their own.       |
| `display.rs`              | Is there a graphical session?                                                      |
| `gpu.rs`                  | The graphics cards, and the variables and options that choose one.                 |
| `browser.rs`              | Which browser is used, and why another one is not.                                 |
| `manifest.rs`, `store.rs` | The shared browser: what may be downloaded, and its installation.                  |
| `launch.rs`               | Starts the browser on a private profile, and makes sure that both disappear.       |
| `devtools.rs`             | The protocol that drives it, through two pipes.                                    |
| `window.rs`               | The window: what it refuses, what it tells, when it stops.                         |
| `handover.rs`             | Hands the address over to the default browser, when asked.                         |
| `doctor.rs`, `report.rs`  | The state of the computer; every line that is printed, and the errors.             |
| `adapter.js`, `title.js`  | Run in the page, apart from its scripts: the card it really gets, a neutral title. |
| `status.js`               | There too: what the server answered, asked before the card.                        |
| `links.js`                | There too: refuses the links that would open another application.                  |

To add an error: a `Code` in `report.rs`, then its name in [the schema](../schema/README.md). A test compares them.

**Français.** `main.rs` lance une commande et écrit son résultat ; le reste est une bibliothèque, pour que les
tests s'en servent. Le tableau donne le rôle de chaque fichier. Pour ajouter une erreur : un `Code` dans
`report.rs`, puis son nom dans [le schéma](../schema/README.md) ; un test les compare.
