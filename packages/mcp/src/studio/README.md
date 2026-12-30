# studio

What this package adds to `studio_open`, a tool of the hosted server: the page in a window of this computer.

| File           | Role                                                                                                 |
| -------------- | ---------------------------------------------------------------------------------------------------- |
| `index.ts`     | Completes the answer of the server: `opened`, and one more warning that says why there is no window. |
| `display.ts`   | Says whether there is a graphical session. Without one, the relay lists no studio tool.              |
| `program.ts`   | Starts the program of `apps/studio-window`, reads its lines, stops it.                               |
| `closed.ts`    | Ends the works whose window is gone, in the answers of `job_get` and `job_list`.                     |
| `downloads.ts` | Where the window saves files, when the user says nothing.                                            |
| `output.ts`    | Changes an answer in both of its forms.                                                              |

**Without a graphical session**, the tools named `studio_…` are neither listed nor called, and no window is opened. The
rule is the one of the program, written a second time in `display.ts` because that program may not be there: change both.
On Windows and macOS that program is asked once, at the start, with `doctor`, which opens nothing. When it is turned off, is
not there or says nothing in five seconds, the system is asked: `launchctl managername` is `Aqua` in a graphical session,
and `tasklist` gives the number of the session, 0 for services and remote shells. When nobody can tell, the tools stay, and
`studio.display_missing` remains. `test/trials/graphical-session.mjs` compares both answers on real systems, in the CI.

**The card.** `GRIPFORGE_STUDIO_GPU` is passed on as `--gpu`, and nothing is when it is not set. A refusal of the program
is `studio.window_failed`, with the name of the setting.

**The answer.** `job`, `url`, `expires_at` and the warnings of the server are never changed. `opened` becomes `window`
when the page is there, or when the window is and the page is slow. Otherwise it is `link`, with a warning whose code is in
`contract/errors.json`:

| Code                     | When                                                                                     |
| ------------------------ | ---------------------------------------------------------------------------------------- |
| `studio.window_off`      | `GRIPFORGE_STUDIO_WINDOW` is `off`                                                       |
| `studio.window_missing`  | The program is not there                                                                 |
| `studio.display_missing` | No graphical session                                                                     |
| `studio.browser_missing` | No Chrome or Chromium. The advice of the program goes with it, for the user to decide    |
| `studio.window_refused`  | A page that is not embedded, such as the ordinary page of a studio                       |
| `studio.window_failed`   | Anything else, such as a browser that stops, or a window that is not there in 35 seconds |

**A tab that a window shows.** When the agent chose no tab and the answer is a page of the site, without a job, the first
embedded tab of that studio in `contract/studio-urls.json` is asked for. If that gives no job, the first answer stays.

**Another server.** The window shows `https://embed.gripforge.ai`, and a page of this computer when the configured server is
there too. Any other origin comes from `GRIPFORGE_STUDIO_ORIGIN`, never from an answer or a page. This package does not read
`GRIPFORGE_STUDIO_HEADERS`: the program finds it in its variables, and sends those headers to that origin only.

**The address holds a token.** It goes through the standard input of the program: never in an argument, a variable, a
message or a log. The key is taken out of the variables that the program receives.

**Nothing is installed here.** The program is only asked to `open`, or to look at the computer (`doctor`). A call of a tool must never start a download.

**The delivered window.** `../delivered-window.ts` says where it is and whether it is the right file, before each start. Any
other file is `studio.window_failed`, and no other window is tried. A path of the user is not checked.

**The end.** The window closes with the client, through the standard input of the program; one that has not stopped after
fifteen seconds is killed. It needs up to twelve to close its browser and delete the profile, whose history holds the
address. A window closed by its own button tells the server. One closed by the system tells nobody: ten seconds later, what
the server still says is `waiting_user` is given as `cancelled`. Those seconds are for what was being saved, and any other state
comes from the server as it is. On its side, that work ends with its link.

**Français.** Ce que ce paquet ajoute à `studio_open`, un outil du serveur hébergé : la page dans une fenêtre de ce poste.
`index.ts` complète la réponse du serveur, `program.ts` lance
le programme d'`apps/studio-window`, lit ses lignes et l'arrête.

- **Sans session graphique.** Les outils nommés `studio_…` ne sont ni listés ni appelés, et aucune fenêtre n'est ouverte. La règle
  est celle du programme, écrite une seconde fois dans `display.ts` parce que ce programme peut être absent : changer les
  deux. Sous Windows et macOS, `doctor`, qui n'ouvre rien, lui est demandé une fois, au démarrage. Quand il est coupé,
  absent, ou ne dit rien en cinq secondes, le système répond : `launchctl managername` vaut `Aqua` dans une session graphique,
  et `tasklist` donne le numéro de la session, 0 pour les services et les connexions à distance. Quand personne ne peut le
  dire, les outils restent, et `studio.display_missing` aussi. `test/trials/graphical-session.mjs` compare les deux réponses
  sur de vrais systèmes, dans la CI.
- **Carte.** `GRIPFORGE_STUDIO_GPU` est transmis par `--gpu`, et rien ne l'est sans elle. Un refus du programme donne
  `studio.window_failed`, avec le nom du réglage.
- **Réponse.** `job`, `url`, `expires_at` et les avertissements du serveur ne changent jamais. `opened` devient `window`
  quand la page est là, ou quand la fenêtre est là et que la page tarde. Sinon il vaut `link`, avec un avertissement de
  plus qui dit pourquoi, d'un code du tableau ci-dessus : fenêtre coupée, programme absent, pas de session graphique, pas
  de navigateur, page qui n'est pas intégrée, ou toute autre cause.
- **Adresse.** Elle porte un jeton : elle passe par l'entrée standard du programme, jamais par un argument, une variable,
  un message ou un journal. La clé est retirée des variables que reçoit le programme.
- **Installation.** Rien n'est installé ici : il n'est demandé au programme que d'ouvrir, ou de regarder le poste (`doctor`). Un appel d'outil ne lance jamais un
  téléchargement ; l'agent reçoit la consigne, l'utilisateur décide.
- **Fenêtre livrée.** `../delivered-window.ts` dit où elle est et si c'est le bon fichier, avant chaque lancement. Un autre
  fichier donne `studio.window_failed`, et aucune autre fenêtre n'est essayée. Un chemin de l'utilisateur n'est pas vérifié.
- **Fin.** La fenêtre se ferme avec le client, par l'entrée standard du programme ; s'il n'est pas arrêté après quinze
  secondes, il est tué. Il lui en faut jusqu'à douze pour fermer son navigateur et effacer le profil, dont l'historique
  contient l'adresse. Une fenêtre fermée par son bouton le dit au serveur. Fermée par le système, elle ne le dit à personne : dix
  secondes plus tard, ce que le serveur dit encore `waiting_user` est rendu `cancelled` par `job_get` et `job_list`. Ces secondes
  sont pour ce qui s'enregistrait, et tout autre état vient du serveur tel quel. De son côté, ce travail finit avec son lien.
- **Onglet.** Quand l'agent n'en a pas choisi et que la réponse est une page du site, sans travail, le premier onglet intégré de
  ce studio est demandé. S'il ne donne pas de travail, la première réponse reste.
- **Autre serveur.** Toute origine autre que `https://embed.gripforge.ai` ou ce poste vient de `GRIPFORGE_STUDIO_ORIGIN`, jamais
  d'une réponse ni d'une page. Ce paquet ne lit pas `GRIPFORGE_STUDIO_HEADERS` : le programme le trouve dans ses variables, et
  n'envoie ces en-têtes qu'à cette origine.
