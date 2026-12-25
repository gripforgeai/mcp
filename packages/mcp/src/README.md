# src

Source of the program, compiled to `dist/`, then put in one file in `bin/` by
`tools/bundle.mjs`.

- `bin.ts`: the entry point. Reads the manifest next to it and the settings, then listens to the agent.
- `delivered-window.ts`: where the studio window of the same version is expected, and whether it is the right file.
  Nothing calls it yet.
- [proxy/](proxy/README.md): passes the list and the calls on to the hosted server.
- [local/](local/README.md): the tools that run on this computer: sending a file, saving an asset.
- [studio/](studio/README.md): the window that shows the page given by `studio_open`.

**Français.** Source du programme, compilée dans `dist/`, puis mise en un fichier dans `bin/` par
`tools/bundle.mjs`. `bin.ts` est le point d'entrée : il lit le manifeste à côté de lui
et les réglages, puis écoute l'agent. `delivered-window.ts` dit où la fenêtre de studio de la même version est attendue,
et si c'est le bon fichier ; rien ne l'appelle encore. [proxy/](proxy/README.md) transmet la liste et les appels au serveur
hébergé. [local/](local/README.md) porte les outils qui tournent sur ce poste : envoyer un fichier, enregistrer un
asset. [studio/](studio/README.md) ouvre la fenêtre qui montre la page rendue par `studio_open`.
