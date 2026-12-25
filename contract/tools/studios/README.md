# studios

- [studio_open](studio_open.tool.json): gives the address that opens an asset in its studio, on the tab and with the
  settings asked for. Available from version 1.0.0, which is not out yet.

One tool, not one per studio: the category of the asset says which one opens. The server writes the address; the agent
gives a tab and names of settings, from closed lists. Two ways, that the server chooses:

- the mesh, texture, face and export tabs of a 3D model open alone in their page, by a short link that needs no
  sign-in. A job says when the user has saved, and which version was created. A setting that only the normal page
  reads, such as `paint: phrase`, opens the normal page instead;
- everything else opens in the normal page of the site, where the user is signed in, in the space of the key. No job
  follows it: `job` is null, and the warning `page.login_required` says so. Read the asset again with `asset_get`.

The values of the settings, studio by studio, are in the documentation (`docs/reference/en/settings-….md`). A value
that this studio or this tab does not take gives `validation.failed`; so does an asset that has no studio, such as
an image or a sound, and an older `version`, in a tab that only opens the latest one. A studio is one more way to
work, for a user with a screen: without one, the other tools do the job. Free edits happen in the studio, by hand;
no tool copies them.

In the local package, the page may open in a window: `opened` says so, and a `studio.…` warning says why when it does
not. A page where the user signs in never opens in that window. That package does not list this tool on a computer
without a graphical session. The README of `packages/mcp` shows both answers: the examples here are those of the server.

**Français.** [studio_open](studio_open.tool.json) : donne l'adresse qui ouvre un asset dans son studio, sur
l'onglet et avec les réglages demandés. Disponible à partir de la version 1.0.0, qui n'est pas encore sortie. Un
seul outil, pas un par studio : la catégorie de l'asset dit lequel s'ouvre. Le serveur écrit l'adresse ; l'agent
donne un onglet et des noms de réglages, pris dans des listes fermées. Deux voies, que le serveur choisit :

- les onglets mesh, texture, face et export d'un modèle 3D s'ouvrent seuls dans leur page, par un lien court sans
  connexion. Un travail dit quand l'utilisateur a enregistré, et quelle version a été créée. Un réglage que seule
  la page normale lit, comme `paint: phrase`, ouvre la page normale à la place ;
- tout le reste s'ouvre dans la page normale du site, où l'utilisateur est connecté, dans l'espace de la clé. Aucun
  travail ne la suit : `job` est null, et l'avertissement `page.login_required` le dit. Relire l'asset avec `asset_get`.

Les valeurs des réglages, studio par studio, sont dans la documentation (`docs/reference/fr/settings-….md`). Une
valeur que ce studio ou cet onglet ne prend pas rend `validation.failed` ; un asset sans studio, comme une image ou
un son, et une `version` plus ancienne aussi, dans un onglet qui n'ouvre que la plus récente. Un studio est une
voie de plus, pour un utilisateur qui a un écran : sans écran, les autres outils suffisent. Les retouches gratuites
se font dans le studio, à la main ; aucun outil ne les recopie.

Dans le paquet local, la page peut s'ouvrir dans une fenêtre : `opened` le dit, et un avertissement `studio.…` dit
pourquoi quand ce n'est pas le cas. Une page où l'utilisateur se connecte ne s'ouvre jamais dans cette fenêtre. Sur un
poste sans session graphique, ce paquet ne liste pas cet outil. Le README de `packages/mcp` montre les deux réponses :
les exemples d'ici sont ceux du serveur.
