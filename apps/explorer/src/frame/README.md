# In the closed frame

[build.mjs](../../build.mjs) writes these files in `frame.html`, with the third-party tool as a text that runs only
when the bridge makes a script of it. Each script is named by its hash in the policy of that page.

| File            | Role                                                                                                                                                                                                                                                                                                                                                                 |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bridge.js`     | Decides whether anything runs. Outside of a frame without origin, or in one drawn by a page of another site, it stops, and the tool stays a text. In one, it takes away peer connections, replaces `fetch` by a message to the page, refuses the creation of a link, a frame, an object or a script, writes the script of the tool, then mounts it with its options. |
| `sheets.js`     | Adds to the sheet of a tool a "Documentation" button, which asks the page to open it, and a note on a tool that is not played. Runs a tool that only reads when the page asks for it (`reread`), two seconds apart at least, with one reading waiting at most.                                                                                                       |
| `overrides.css` | The colours: the `--mcpi-*` properties the tool reads, and what the explorer hides (sharing, adding to an AI app, the card of the server). It keeps the help of every field in view: the tool hid it when the field lost the focus, the button moved, and the press was lost.                                                                                        |

`sheets.js` reads the screen of the tool by its class names. When the tool is updated, the trial of
[test/trial](../../test/trial/README.md) says whether they still match.

**Français.** [build.mjs](../../build.mjs) écrit ces fichiers dans `frame.html`, avec l'outil tiers en texte, chaque
script nommé par son empreinte dans la politique de cette page. `bridge.js` décide si quoi que ce soit tourne : hors d'un cadre sans
origine, ou dans un cadre dessiné par une page d'un autre site, il s'arrête et l'outil reste un texte ; dans un tel cadre il retire les connexions pair à pair, remplace `fetch`
par un message à la page, refuse la création d'un lien, d'un cadre, d'un objet ou d'un script, écrit le script de
l'outil, puis le monte. `sheets.js` ajoute à la fiche d'un
outil un bouton « Documentation », qui demande à la page de l'ouvrir, et une note sur un outil qui ne se joue pas ; il lance un outil qui ne
fait que lire quand la page le demande (`reread`), à deux secondes d'écart au moins, une seule relecture en attente au plus.
`overrides.css` porte les couleurs et ce que l'explorateur cache, et garde l'aide de chaque champ visible : l'outil la cachait quand le champ
perdait le focus, le bouton bougeait, et l'appui était perdu. `sheets.js` lit l'écran de l'outil par ses noms de
classes : à chaque montée de version, l'essai de [test/trial](../../test/trial/README.md) dit s'ils conviennent encore.
