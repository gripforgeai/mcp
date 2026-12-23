# Trials

What `npm test` does not run, because it needs a screen and a browser.

`studio-window.mjs` starts the local program, the real [studio window](../../apps/studio-window/README.md) and the Chrome
of the computer, on a page of this computer: the window shows it, the address is in no list of processes, and the window
closes with the client. The CI runs it on Linux, under a virtual screen.

```sh
GRIPFORGE_STUDIO_WINDOW=<complete path of the program> npm run trial:window
```

**Français.** Ce que `npm test` ne lance pas, car il faut un écran et un navigateur. `studio-window.mjs` lance le
programme local, la vraie [fenêtre de studio](../../apps/studio-window/README.md) et le Chrome du poste, sur une page de
ce poste : la fenêtre la montre, l'adresse n'est dans aucune liste de processus, et la fenêtre se ferme avec le client.
La CI le lance sous Linux, avec un écran virtuel.
