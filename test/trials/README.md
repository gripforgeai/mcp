# Trials

What `npm test` does not run, because it needs a screen and a browser.

`studio-window.mjs` starts the local program, the real [studio window](../../apps/studio-window/README.md) and the Chrome
of the computer, on a page of this computer: the window shows it, the address is in no list of processes, and the window
closes with the client. The CI runs it on Linux, under a virtual screen.

```sh
GRIPFORGE_STUDIO_WINDOW=<complete path of the program> npm run trial:window
```

With the path of a client taken out of its [ZIP](../../tools/README.md), it starts that one instead, which must find the
window unzipped next to it. The CI builds both archives, then runs this:

```sh
node test/trials/studio-window.mjs <folder>/gripforge-mcp/gripforge-mcp.mjs
```

`graphical-session.mjs` asks the program of the window, then the system, whether there is a graphical session, and opens
nothing. The CI runs it on Windows and macOS, in the session of the runner, then in a service that has no desktop.

**Français.** Ce que `npm test` ne lance pas, car il faut un écran et un navigateur. `studio-window.mjs` lance le
programme local, la vraie [fenêtre de studio](../../apps/studio-window/README.md) et le Chrome du poste, sur une page de
ce poste : la fenêtre la montre, l'adresse n'est dans aucune liste de processus, et la fenêtre se ferme avec le client.
La CI le lance sous Linux, avec un écran virtuel. Avec le chemin d'un client sorti de son
ZIP, c'est lui qui est lancé, et il doit trouver la fenêtre dézippée à côté : la CI construit les deux archives, puis fait
cet essai. `graphical-session.mjs` demande au programme de la fenêtre, puis au
système, s'il y a une session graphique, et n'ouvre rien : la CI le lance sous Windows et macOS, dans la session de la
machine, puis dans un service sans bureau.
