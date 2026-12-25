# studio

What this package adds to `studio_open`, a tool of the hosted server: the page in a window of this computer.

| File         | Role                                                                                                 |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| `index.ts`   | Completes the answer of the server: `opened`, and one more warning that says why there is no window. |
| `display.ts` | Says whether there is a graphical session. Without one, the relay lists no studio tool.              |
| `program.ts` | Starts the program of `apps/studio-window`, reads its lines, stops it.                               |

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

| Code                     | When                                                                                   |
| ------------------------ | -------------------------------------------------------------------------------------- |
| `studio.window_off`      | `GRIPFORGE_STUDIO_WINDOW` is `off`                                                     |
| `studio.window_missing`  | The program is not there                                                               |
| `studio.display_missing` | No graphical session                                                                   |
| `studio.browser_missing` | No Chrome or Chromium. The advice of the program goes with it, for the user to decide  |
| `studio.window_refused`  | A page that is not embedded, such as the ordinary page of a studio                     |
| `studio.window_failed`   | Anything else, such as a browser that stops, or a page that is not there in 15 seconds |

**The address holds a token.** It goes through the standard input of the program: never in an argument, a variable, a
message or a log. The key is taken out of the variables that the program receives.

**Nothing is installed here.** The program is only asked to `open`, or to look at the computer (`doctor`). A call of a tool must never start a download.

**The delivered window.** `../delivered-window.ts` says where it is and whether it is the right file, before each start. Any
other file is `studio.window_failed`, and no other window is tried. A path of the user is not checked.

**The end.** The window closes with the client, through the standard input of the program; one that has not stopped after
fifteen seconds is killed. It needs up to twelve to close its browser and delete the profile, whose history holds the
address. Closing the window by hand changes nothing: `job_get` follows the work.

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
  contient l'adresse. Fermer la fenêtre à la main ne change rien : `job_get` suit le travail.
