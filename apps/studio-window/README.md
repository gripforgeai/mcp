# gripforge-studio-window

Opens **one window** on a GripForge page made to be embedded (`embed.gripforge.ai`), such as a studio, and stops when
it is closed. A program starts it and reads what it writes: one JSON object per line.

The [local program](../../packages/mcp/README.md#studio-window) starts it when it is on the computer. For
Linux x64, `npm run zip -- --studio-window <program>` puts it in an archive to unzip next to the one of the client: see
[tools/](../../tools/README.md). On another system, build it with `cargo build --release --locked`.

## Commands

```sh
gripforge-studio-window doctor
gripforge-studio-window browser install --accept-download
gripforge-studio-window open --url-stdin --close-with-stdin --json
```

| Command           | What it does                                                                                                                                          |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `doctor`          | Says whether a window can open, which browser would be used and why, and which graphics card. `--probe` also opens a window for a moment to check it. |
| `browser install` | Downloads the shared browser. Refused without `--accept-download`: the error gives the size, the origin and the terms to show to the user.            |
| `browser path`    | Prints where it is.                                                                                                                                   |
| `browser remove`  | Deletes it, unless a window uses it.                                                                                                                  |
| `open`            | Opens the window. `--help` lists its options.                                                                                                         |

Every command takes `--json`. The lines are described by [a schema](schema/README.md).

## Open a window

1. Write the address on the first line of the standard input (`--url-stdin`), or in a file that only you can read
   (`--url-file`, not on Windows). **Never as an argument**: it holds a token, and the arguments of a program can be
   read by the other users of the computer.
2. Read the lines: `opened`, then `loaded`, then `closed`. In between, `refused` tells what the window did not do.
   `error` is a last line too: it has a stable `code` and says `how_to_fix` it.
3. To close the window, close the standard input (with `--close-with-stdin`) or ask the program to stop.

| Exit code | Meaning                                                           |
| --------- | ----------------------------------------------------------------- |
| 0         | The window was closed, or the command succeeded                   |
| 2         | Wrong command line, or address that is not admitted               |
| 10        | **No graphical session**: nothing was tried                       |
| 11        | No Chrome or Chromium                                             |
| 12        | A browser is there and cannot be used, did not start, or stopped  |
| 13        | The user has not agreed to the download                           |
| 14, 15    | The download failed; the shared browser is in use or not writable |
| 16        | The graphics card asked for is not available                      |
| 17        | The page could not be reached, stopped, or left its origin        |

A graphical session counts only when its server answers: an X11 or a Wayland one on Linux, also when `DISPLAY` names a
server reached by the network, such as the one of a remote shell. With code 10, use the tools that need no window, or
give the link to the user.

## The browser

Always a Chromium, on every system. The web view of the system is never used. In this order:

1. the browser shared by the GripForge programs, if it was downloaded;
2. Google Chrome, or Chromium, installed on the computer. A snap is not accepted;
3. nothing: `open` stops with `browser.missing`. With `--fallback default-browser`, it hands the address over to the
   default browser instead, says `handed_over`, and knows nothing of what follows.

That browser is given an address of this computer, good for one visit, which leads to the real one. On Linux, the
other users can read it in the list of processes, so only a program of the same user is answered. On macOS it is not an
argument at all, and Windows does not show arguments to other standard users.

The shared browser is _Chrome for Testing_, received from its maker and never copied elsewhere.
[browsers.json](browsers.json) gives its version, its sizes and its SHA-256: another file is refused and deleted. **The
SHA-256 are not recorded yet**, since nobody has downloaded the archives to compute them, so `browser install` stops
with `download.not_pinned`. A maintainer records them with `npm run pin:browser`, which downloads each archive once.
This browser does not update itself: the version of the manifest must follow.

It goes to `gripforge/browsers/chrome-for-testing/<version>/<system>/` in the data folder of the user (`XDG_DATA_HOME`
on Linux, `LOCALAPPDATA` on Windows, `Library/Application Support` on macOS), or in `GRIPFORGE_BROWSERS_DIR`. Another
program may use it: read `browser.json` there, which is written last, and hold a shared lock on `.in-use` while the
browser runs.

On Linux, the sandbox of the browser needs user namespaces. Some distributions, such as Ubuntu since 23.10, only
grant them to the programs they know: Google Chrome installed with its package is one, the shared browser is not.
`doctor` says so, and the installed Chrome is then used. There, `browser install` downloads nothing: it stops with
`download.unusable` before asking for an agreement, and `browser.missing` advises to install Chrome instead. An
AppArmor profile that names the future file lifts this. The sandbox is never turned off.

## Graphics card

On a Linux computer with two cards whose NVIDIA driver runs, `--gpu nvidia` has the window computed by the NVIDIA card
(PRIME render offload). This is set on the process of the browser only: nothing is written in the system. **It is an
option that is offered, never a default**: `auto` does not use it, even where it would work. `doctor` says whether the
option is available on this computer, under `nvidia_option`: show it to the user, who decides. It never is without
a graphical session, nor for a screen reached by the network, such as the one of `ssh -X`: the card only computes for a
screen of this computer. **Not tried on a real screen yet**: available means that the card, its driver and the X11 server are
there, not that a window drawn by the card was seen.

| `--gpu`      | Effect                                                                         |
| ------------ | ------------------------------------------------------------------------------ |
| `auto`       | The default. Nothing is changed, and the reason says when `nvidia` is possible |
| `nvidia`     | The NVIDIA card, or an error                                                   |
| `integrated` | The other card                                                                 |
| `default`    | Nothing is changed                                                             |

The NVIDIA card goes through X11, also in a Wayland session that has an X11 server. It is meant to give the page
WebGPU, which Chromium does not turn on by itself there: for that, `--enable-unsafe-webgpu` lifts checks of the
browser, on admitted pages only. The browser may show a bar about it. What was obtained is in `loaded`, under `adapter`: what the page
itself sees.

On Windows and macOS, the choice belongs to the settings of the system: `nvidia` and `integrated` are refused.

## What the window refuses

- A page or a frame of another origin than `https://embed.gripforge.ai`, redirects included, before any request
  leaves. `--allow-local-origin http://localhost:3000` admits a server of this computer, to develop a page: `localhost`, any
  name that ends with `.localhost`, or an address such as `127.0.0.1`. `--allow-origin https://embed.example.com` admits
  another server, that the user chose: only over HTTPS, except on this computer.
- Any second window or tab, and the developer tools.
- Any link to another application, such as `mailto:`.
- Any file, unless `--download-dir` says where to save. Only those of an admitted origin are then accepted, under a cleaned
  name; none replaces another, and none is opened. A message in the window says where the file is, or why it was not saved.

**A protected server.** `GRIPFORGE_STUDIO_HEADERS` holds the headers that the server of `--allow-origin` asks for, one
`Name: value` per line. Each request to that origin carries them, those of its workers included, and no other request does: neither
after a redirect elsewhere nor to another name of the same domain. They are never an argument, a line or a message, and the
browser does not find them in its variables. The headers that a browser writes itself, such as `Cookie` or `Host`, are refused. A
WebSocket does not carry them.

The address appears in no message and no list of processes. The title is the one of the page, or `GripForge`; while a
slow page has sent nothing to show, the title is its address without the part after `?`. The browser takes an instant
to shorten it, during which the title may hold the token. The profile of the browser is new each time, private,
and deleted with the window. After a power cut or a forced stop, it stays on the disk, and its history may hold the
address: the next `open`, `doctor` or `browser remove` deletes it. The browser stops when this program ends, however
it ends; and this program stops when the one that started it is gone. On Windows, that last part needs
`--close-with-stdin`.

**Limits.** The page may still load scripts, images and data from other origins: that is up to its own rules. The page
should take its token out of its address once it has used it.

## What was tried

- **Linux, Windows and macOS**, on hosted runners without a graphics card for the page: a real Chrome opens on a local
  test page, refuses the navigations, frames and `mailto:` links that lead elsewhere, also from an admitted frame of another
  site, does not leave the token in its title, saves an admitted file, runs the workers of the page and of its frames, sends the
  headers of access to their server only, closes when asked, and leaves no profile. This runs at each change. On Linux it is under a virtual X11 screen.
- **Linux and macOS**, there too: a second window is refused. **macOS**: the default browser receives the address.
- **Linux**, by hand under a virtual screen: keyboard shortcuts open no window and no developer tools, `Ctrl+W` ends the
  program, and the browser stops when this program is killed.
- **Not tried**: a window drawn by an NVIDIA card, WebGPU on Linux, a Wayland session, the real download of the shared
  browser, a real GripForge page. On Windows, a second window. On Windows and macOS, closing by hand.

**Français.** Ouvre **une fenêtre** sur une page GripForge faite pour être intégrée (`embed.gripforge.ai`), comme un
studio, et s'arrête quand on la ferme. Un programme le lance et lit ce qu'il écrit : un objet JSON par ligne, décrit
par [un schéma](schema/README.md). Le [programme local](../../packages/mcp/README.md#studio-window) le lance
quand il est sur le poste. Pour Linux x64, `npm run zip -- --studio-window <programme>` le met
dans une archive à dézipper à côté de celle du client : voir [tools/](../../tools/README.md). Sur un autre système, le
construire avec `cargo build --release --locked`.

- **Commandes.** `doctor` dit si une fenêtre peut s'ouvrir, avec quel navigateur et quelle carte graphique, et
  pourquoi ; `--probe` ouvre en plus une fenêtre un instant pour le vérifier. `browser install` télécharge le
  navigateur partagé, et refuse sans `--accept-download` : l'erreur donne la taille, l'origine et les conditions à
  montrer à l'utilisateur. `browser path` dit où il est, `browser remove` l'efface. `open` ouvre la fenêtre.
- **Adresse.** Sur la première ligne de l'entrée standard, ou dans un fichier que vous seul pouvez lire (pas sous
  Windows). Jamais en argument : elle porte un jeton, et les autres utilisateurs du poste peuvent lire les arguments.
- **Lignes.** `opened`, `loaded`, puis `closed` ; `refused` dit ce que la fenêtre n'a pas fait ; `error` porte un code
  stable. Le tableau plus haut donne les codes de sortie. **Code 10 : pas de session graphique**, rien n'a été
  essayé ; prendre les outils sans fenêtre, ou donner le lien à l'utilisateur. Sous Linux, une session ne compte que si
  son serveur X11 ou Wayland répond, même quand `DISPLAY` nomme un serveur joint par le réseau.
- **Navigateur.** Toujours un Chromium, jamais la vue web du système : d'abord celui que partagent les programmes
  GripForge, sinon Google Chrome ou Chromium installé (pas un snap), sinon l'erreur `browser.missing`. Avec
  `--fallback default-browser`, l'adresse passe au navigateur par défaut, sans suivi : il reçoit une adresse de ce
  poste, bonne pour une visite. Sous Linux, les autres utilisateurs peuvent la lire dans la liste des processus : seul
  un programme du même utilisateur obtient une réponse. Sous macOS, elle n'est pas un argument ; Windows ne montre pas
  les arguments aux autres utilisateurs ordinaires.
- **Navigateur partagé.** _Chrome for Testing_, reçu de son éditeur, jamais recopié ailleurs. `browsers.json` donne
  sa version, ses tailles et son SHA-256. **Les SHA-256 ne sont pas encore enregistrés** : `browser install` s'arrête
  donc avec `download.not_pinned`, jusqu'à ce qu'un mainteneur lance `npm run pin:browser`, qui télécharge chaque
  archive une fois. Il va dans le dossier de données de l'utilisateur, ou dans `GRIPFORGE_BROWSERS_DIR` ; un autre
  programme peut s'en servir en lisant `browser.json` et en gardant un verrou partagé sur `.in-use`.
- **Bac à sable.** Jamais coupé. Certaines distributions Linux, comme Ubuntu depuis la 23.10, ne le permettent qu'aux
  programmes qu'elles connaissent : le Chrome installé par son paquet, pas le navigateur partagé. `doctor` le dit.
  Dans ce cas, `browser install` ne télécharge rien et s'arrête avec `download.unusable`, avant de demander un accord,
  et `browser.missing` conseille d'installer Chrome. Un profil AppArmor qui nomme le futur fichier lève ce refus.
- **Carte graphique.** Sur un poste Linux à deux cartes dont le pilote NVIDIA tourne, `--gpu nvidia` fait calculer la
  fenêtre par la carte NVIDIA (déport PRIME), par X11. **C'est une option proposée, jamais un réglage par défaut** :
  `auto` ne la prend pas, même là où elle marcherait. `doctor` dit, sous `nvidia_option`, si elle est disponible sur ce
  poste : le montrer à l'utilisateur, qui décide. Elle ne l'est ni sans session graphique, ni pour un écran joint par le réseau, comme avec `ssh -X` : la carte ne
  calcule que pour un écran de ce poste. **Pas encore essayé sur un
  vrai écran** : disponible veut dire que la carte, son pilote et le serveur X11 sont là, pas qu'une fenêtre dessinée
  par la carte a été vue. Seul le processus du navigateur est réglé, rien n'est écrit dans le système. `--gpu` accepte `auto`, `nvidia`, `integrated` et
  `default`. Le mode NVIDIA est fait pour donner WebGPU à la page : il lève pour cela des contrôles de Chromium, pour les seules pages admises, et le navigateur
  peut l'afficher dans une barre. `adapter`, dans `loaded`, donne ce que la page voit vraiment. Sous Windows et macOS,
  ce choix se fait dans les réglages du système.
- **Refus.** Toute page ou cadre d'une autre origine, redirections comprises ; toute deuxième fenêtre ; tout lien vers
  une autre application, comme `mailto:` ; les outils de développement ; tout fichier, sauf avec `--download-dir` et
  depuis une origine admise. Le titre est celui de la page, ou `GripForge` ; tant qu'une page lente n'a rien envoyé à
  montrer, c'est son adresse sans ce qui suit le `?`. Le navigateur met un instant à la raccourcir : pendant ce temps, le titre
  peut porter le jeton. `--allow-local-origin` admet un serveur de ce poste, pour développer une page : `localhost`, un nom qui
  finit par `.localhost`, ou une adresse comme `127.0.0.1`. `--allow-origin` admet un autre serveur, choisi par
  l'utilisateur : en HTTPS seulement, sauf sur ce poste. Le profil
  est neuf à chaque fois, et effacé avec la fenêtre. Après une coupure ou un arrêt forcé, il reste sur le disque, et
  son historique peut contenir l'adresse : le prochain `open`, `doctor` ou `browser remove` l'efface.
- **Fichiers.** Avec `--download-dir`, le nom est nettoyé, rien n'est remplacé ni ouvert, et un message dans la fenêtre dit où est
  le fichier, ou pourquoi il n'est pas enregistré.
- **Serveur protégé.** `GRIPFORGE_STUDIO_HEADERS` contient les en-têtes que demande le serveur de `--allow-origin`, un
  `Nom: valeur` par ligne. Chaque requête vers cette origine les porte, celles de ses workers comprises, et aucune autre : ni après
  une redirection ailleurs, ni vers un autre nom du même domaine. Ils ne sont jamais un argument, une ligne ou un message, et le
  navigateur ne les trouve pas dans ses variables. Ceux qu'un navigateur écrit lui-même, comme `Cookie` ou `Host`, sont
  refusés. Un WebSocket ne les porte pas.
- **Fin.** Le navigateur s'arrête avec ce programme, quelle que soit la façon ; ce programme s'arrête quand celui qui
  l'a lancé disparaît (sous Windows, seulement avec `--close-with-stdin`).
- **Limites.** La page peut encore charger scripts, images et données d'autres origines : cela dépend de ses propres
  règles. La page devrait retirer le jeton de son adresse après s'en être servie.
- **Essais.** Sous Linux, Windows et macOS, à chaque changement, sur des machines sans carte graphique pour la page :
  un vrai Chrome s'ouvre sur une page d'essai locale, refuse ce qui mène ailleurs, liens `mailto:` compris, même depuis un cadre admis d'un autre
  site, ne laisse pas le jeton dans son titre, enregistre
  un fichier admis, se ferme à la demande et ne laisse aucun profil. Deuxième fenêtre refusée : essayé sous Linux et
  macOS. Adresse passée au navigateur par défaut : essayé sous macOS. À la main, sous Linux avec un écran virtuel :
  raccourcis clavier sans effet, `Ctrl+W` termine le programme, arrêt du navigateur quand ce programme est tué. **Pas
  essayé** : une fenêtre dessinée par une carte NVIDIA, WebGPU sous Linux, une session Wayland, le vrai téléchargement
  du navigateur partagé, une vraie page GripForge ; sous Windows, une deuxième fenêtre ; sous Windows et macOS, la
  fermeture à la main.
