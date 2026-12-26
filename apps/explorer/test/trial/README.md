# Trial of the closed frame

`npm run explorer:trial`, from the root of the repository. It needs the Chrome of the computer, found in `PATH`; it
opens no window. Everything stays on the computer: the fake MCP server, a site that serves the built page, and an
"outside" that must receive nothing.

`isolation.mjs` proves, in that browser:

- the third-party tool runs in its frame and lists the tools the server gave;
- the frame has no origin, no storage and no cookie, and cannot read the page;
- the key is on every request the server received, and nowhere in the frame, not even in the debugger of the tool;
- from inside the frame, nothing reaches the outside: requests, images, scripts, sheets, sockets, inner frames, forms,
  popups, moving the page or the frame itself; a call that spends is answered by the page;
- a studio opens by the address the server gave, which the frame reads without its token;
- the documentation of a tool is opened by the page, for a tool the server listed only;
- a frame that tries to leave is closed, and the key forgotten.

`chrome.mjs` drives the browser through its debugging protocol, with no package. `site.mjs` starts the three servers.

**Français.** `npm run explorer:trial`, depuis la racine du dépôt. Il lui faut le Chrome du poste, trouvé dans `PATH` ;
aucune fenêtre ne s'ouvre. Tout reste sur le poste : le faux serveur MCP, un site qui sert la page construite, et un
« dehors » qui ne doit rien recevoir. `isolation.mjs` prouve dans ce navigateur que l'outil tiers tourne dans son cadre
et liste les outils du serveur ; que le cadre n'a ni origine, ni stockage, ni cookie, et ne lit pas la page ; que la clé
est sur chaque demande reçue par le serveur et nulle part dans le cadre ; que rien ne sort du cadre (demandes, images,
scripts, feuilles, sockets, cadres, formulaires, fenêtres, déplacement de la page ou du cadre) ; qu'un studio s'ouvre par
l'adresse du serveur, lue sans son jeton par le cadre ; que la documentation d'un outil est ouverte par la page ; qu'un
cadre qui tente de partir est fermé et la clé oubliée. `chrome.mjs` pilote le navigateur par son protocole de débogage,
sans paquet ; `site.mjs` lance les trois serveurs.
