# Trial of the closed frame

`npm run explorer:trial`, from the root of the repository. It needs the Chrome of the computer, found in `PATH`; it
opens no window. Everything stays on the computer: the fake MCP server, a site that serves the built page, and an
"outside" that must receive nothing.

`isolation.mjs` proves, in that browser:

- the third-party tool runs in its frame and lists the tools the server gave;
- the frame has no origin, no storage and no cookie, and cannot read the page;
- the key is on every request the server received, and nowhere in the frame, not even in the debugger of the tool;
- from inside the frame, nothing reaches the outside: requests, images, scripts, sheets, sockets, inner frames, forms,
  popups, moving the page or the frame itself, peer connections (an open page is tried first, to know the trial can
  see one), the ping of a link; it cannot make a link that hints the browser to connect or to load ahead, by any of
  the ways tried; a call that spends is answered by the page;
- what the policy alone does to a peer connection, written in a page and sent as a header: measured and printed, not
  required, since the frame does not rely on it;
- a studio opens by the address the server gave, of which the frame reads a handle and the page shows the link;
- that studio, sent with the isolation headers of the real one (`Cross-Origin-Opener-Policy: same-origin`,
  `Cross-Origin-Embedder-Policy: credentialless`), has no `opener` in its tab and does not learn where it was opened from;
- the button "Read the asset again" makes the frame read it once, without what the user had left in the form; fifty clicks
  at once make two readings; the message of a studio that saved, sent to the page, asks for nothing;
- the page says that a reading started, or that it waits;
- the answer to a call of a key that was replaced, or forgotten, shows nothing, and no reading leaves with the other key;
- a server that does not answer is given up, the page and the sheet say it, and the next call works;
- the same with the page as it is delivered, with its real time and the one of the third-party tool: the page ends first;
- after a field of `studio_open` was filled, pressing the button moves nothing and makes one call, at the first press: dark and
  light, wide and narrow;
- "Cancel" gives the request up: no studio shows, and the page does not speak of a silent server;
- the documentation of a tool is opened by the page, for a tool the server listed only;
- a frame that tries to leave is closed, and the key forgotten; the same for another address of the site itself;
- `frame.html` opened by itself, or in a frame that is not closed, never loads the third-party tool; in a closed
  frame drawn by a page of another site, it says nothing, where the same frame drawn by the site says it is ready.

`chrome.mjs` drives the browser through its debugging protocol, with no package, and always stops it: when the trial
ends, fails, runs out of time or is stopped. `site.mjs` starts the three servers; the outside also counts connections
without a request and datagrams.

**Français.** `npm run explorer:trial`, depuis la racine du dépôt. Il lui faut le Chrome du poste, trouvé dans `PATH` ;
aucune fenêtre ne s'ouvre. Tout reste sur le poste : le faux serveur MCP, un site qui sert la page construite, et un
« dehors » qui ne doit rien recevoir. `isolation.mjs` prouve dans ce navigateur que l'outil tiers tourne dans son cadre
et liste les outils du serveur ; que le cadre n'a ni origine, ni stockage, ni cookie, et ne lit pas la page ; que la clé
est sur chaque demande reçue par le serveur et nulle part dans le cadre ; que rien ne sort du cadre (demandes, images,
scripts, feuilles, sockets, cadres, formulaires, fenêtres, déplacement de la page ou du cadre, connexions pair à pair,
indices de préconnexion, ping d'un lien) ; qu'un studio s'ouvre par
l'adresse du serveur, dont le cadre lit une poignée et la page montre le lien ; que ce studio, envoyé avec les en-têtes d'isolation du vrai, n'a pas d'`opener` dans son onglet ; que le bouton « Relire l'asset » fait relire l'asset une fois par le cadre, et cinquante clics d'un coup deux fois ; que la réponse d'une clé remplacée ou oubliée ne montre rien ; qu'après avoir rempli un champ de `studio_open`, appuyer sur le bouton ne déplace rien et fait un seul appel, au premier appui, en clair et en sombre, large et étroit ; qu'« Annuler » abandonne la demande ; qu'un serveur muet est abandonné, et que l'appel suivant marche ; qu'avec les vrais délais de la page et de l'outil tiers, la page finit la première ; que la documentation d'un outil est ouverte par la page ; qu'un
cadre qui tente de partir est fermé et la clé oubliée, y compris vers une autre adresse du site ; que `frame.html`
ouvert seul ne charge jamais l'outil tiers, et que dessiné dans un cadre fermé par une page d'un autre site il ne dit
rien. `chrome.mjs` pilote le navigateur par son protocole de débogage,
sans paquet, et l'arrête toujours ; `site.mjs` lance les trois serveurs.
