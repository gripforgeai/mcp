# src

Source of the program, compiled to `dist/`, then put in one file in `bin/` by
`tools/bundle.mjs`.

- `bin.ts`: the entry point of both commands. Without argument, it listens to an agent; otherwise it goes to `cli/`.
- `program.ts`: puts the program together, from the manifest next to it and the settings.
- [cli/](cli/README.md): the command `gripforge`, for a person or a script.
- `delivered-window.ts`: where the studio window of the same version is expected, and whether it is the right file.
- [proxy/](proxy/README.md): passes the list and the calls on to the hosted server.
- [local/](local/README.md): the tools that run on this computer: sending a file, saving an asset, the SDK of games.
- [studio/](studio/README.md): the window that shows the page given by `studio_open`.

**Français.** Source du programme, compilée dans `dist/`, puis mise en un fichier dans `bin/` par
`tools/bundle.mjs`. `bin.ts` est le point d'entrée des deux commandes : sans argument, il écoute un agent ; sinon il
passe à [cli/](cli/README.md), la commande `gripforge`, pour une personne ou un script. `program.ts` assemble le programme,
depuis le manifeste à côté de lui et les réglages. `delivered-window.ts` dit où la fenêtre de studio de la même version est attendue,
et si c'est le bon fichier. [proxy/](proxy/README.md) transmet la liste et les appels au serveur
hébergé. [local/](local/README.md) porte les outils qui tournent sur ce poste : envoyer un fichier, enregistrer un
asset, le SDK de jeux. [studio/](studio/README.md) ouvre la fenêtre qui montre la page rendue par `studio_open`.
