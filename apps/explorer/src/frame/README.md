# In the closed frame

[build.mjs](../../build.mjs) writes these files in `frame.html`, before and around the third-party tool. Each one is
named by its hash in the policy of that page.

| File            | Role                                                                                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bridge.js`     | Runs first. Refuses to start outside of a frame without origin, replaces `fetch` by a message to the page, then mounts the tool with its options. |
| `sheets.js`     | Adds to the sheet of a tool a "Documentation" button, which asks the page to open it, and a note on a tool that is not played.                    |
| `overrides.css` | The colours: the `--mcpi-*` properties the tool reads, and what the explorer hides (sharing, adding to an AI app, the card of the server).        |

`sheets.js` reads the screen of the tool by its class names. When the tool is updated, the trial of
[test/trial](../../test/trial/README.md) says whether they still match.

**Français.** [build.mjs](../../build.mjs) écrit ces fichiers dans `frame.html`, avant et autour de l'outil tiers, chacun
nommé par son empreinte dans la politique de cette page. `bridge.js` passe en premier : il refuse de démarrer hors d'un
cadre sans origine, remplace `fetch` par un message à la page, puis monte l'outil. `sheets.js` ajoute à la fiche d'un
outil un bouton « Documentation », qui demande à la page de l'ouvrir, et une note sur un outil qui ne se joue pas.
`overrides.css` porte les couleurs et ce que l'explorateur cache. `sheets.js` lit l'écran de l'outil par ses noms de
classes : à chaque montée de version, l'essai de [test/trial](../../test/trial/README.md) dit s'ils conviennent encore.
