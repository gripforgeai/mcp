# src

Source of the program, compiled to `dist/`, then put in one file in `bin/` by
`tools/bundle.mjs`.

- `bin.ts`: the entry point. Reads the manifest next to it and the settings, then listens to the agent.
- [proxy/](proxy/README.md): passes the list and the calls on to the hosted server.

**Français.** Source du programme, compilée dans `dist/`, puis mise en un fichier dans `bin/` par
`tools/bundle.mjs`. `bin.ts` est le point d'entrée : il lit le manifeste à côté de lui
et les réglages, puis écoute l'agent. [proxy/](proxy/README.md) transmet la liste et les appels au serveur
hébergé.
