# studios

- [studio_open](studio_open.tool.json): gives the address that opens an asset in its studio, on the tab and with the
  settings asked for. Available from version 1.0.0, which is not out yet.

One tool, not one per studio: the category of the asset says which one opens. The server writes the address; the agent
gives a tab and names of settings, from closed lists. Two ways, that the server chooses:

- the tabs that the site shows alone open in their own page, by a short link that needs no sign-in: those of a 3D model but
  dressing and retouch in words, the one of an animation, those of a texture, a sky, a HUD and a theme but the request in words, and
  those of a visual effect. A job says when the user has saved, and which version was created. A setting that only the normal page reads, such as
  `paint: phrase`, opens the normal page instead;
- everything else opens in the normal page of the site, where the user is signed in, in
  the space of the key. No job follows it: `job` is null, and the warning `page.login_required` says so. The address carries `via=mcp`: the
  sign-in page then says that an agent gave the link, and it gives no right. Read the asset again with `asset_get`.

The page of each studio in the documentation says which tabs open alone: it comes from the file of the site. Without `tab`, the
first tab of the page counts: a HUD opens on its request, which is not shown alone, so its link has no job.

**A request in words.** The setting `request` is a free text. It is never written in an address: only the session of a page
shown alone could carry it, and no page shown alone takes a request yet. So the normal page opens, the warning
`page.not_filled` names `request`, and the agent gives the text to the user, who enters it. Nothing starts.

The values of the settings, studio by studio, are in the documentation (`docs/reference/en/settings-….md`). A value
that this studio or this tab does not take gives `validation.failed`; so does an asset that has no studio, such as
an image or a sound, and an older `version`, in a tab that only opens the latest one. A studio is one more way to
work, for a user with a screen: without one, the other tools do the job. Free edits happen in the studio, by hand;
no tool copies them.

**Visual effects.** The studio of an effect, `studio-vfx`, has two tabs, `editor` and `source`. Both open alone, with a job;
without `tab`, `editor` opens. The setting `request` opens the normal page instead. The studio saves once:
when the job reads `succeeded`, the new version exists, its settings included; a save that is refused makes nothing and leaves the
studio open. The file is prepared afterwards, and `asset_get` says whether that failed. `create-vfx` is the page of `vfx.generate`: `generation_open` opens it, and it takes no setting, so the
warning `page.not_filled` names what the user must enter. The whole way is in the recipe `mcp/guides/studio`.

**Show a place.** With the tab `place`, the page is not the studio of the asset: it shows an image, a flat texture or a 3D
model alone, and the user points at a spot, a click for a point, a frame on an image, a ball around a point on a model.
Nothing of the asset changes and nothing is charged. It opens alone, by a short link, with a job: `job_get` then gives the
place in `result.values`, in the form `gripforge.place/1`, with the view the user saw when it could be made. Any other asset
gives `validation.failed`. The page is `studio-place` in [studios.json](../../studios.json), and its address comes from the
file of the site like the others. The whole way is in the recipe `mcp/guides/place` (`docs/guides/en/place.md`).

In the local package, the page may open in a window: `opened` says so, and a `studio.…` warning says why when it does
not. A page where the user signs in never opens in that window. That package does not list this tool on a computer
without a graphical session. The README of `packages/mcp` shows both answers: the examples here are those of the server.

**Français.** [studio_open](studio_open.tool.json) : donne l'adresse qui ouvre un asset dans son studio, sur
l'onglet et avec les réglages demandés. Disponible à partir de la version 1.0.0, qui n'est pas encore sortie. Un
seul outil, pas un par studio : la catégorie de l'asset dit lequel s'ouvre. Le serveur écrit l'adresse ; l'agent
donne un onglet et des noms de réglages, pris dans des listes fermées. Deux voies, que le serveur choisit :

- les onglets que le site montre seuls s'ouvrent dans leur page, par un lien court sans connexion : ceux d'un modèle 3D sauf
  l'habillage et la retouche en mots, celui d'une animation, ceux d'une texture, d'un ciel, d'un HUD et d'un thème sauf la demande en
  mots, et ceux d'un effet visuel. Un travail dit quand l'utilisateur a enregistré, et quelle version a été créée. Un réglage que seule la page normale
  lit, comme `paint: phrase`, ouvre la page normale à la place ;
- tout le reste s'ouvre dans la page normale du site, où l'utilisateur est connecté, dans
  l'espace de la clé. Aucun travail ne la suit : `job` est null, et l'avertissement `page.login_required` le dit. L'adresse porte
  `via=mcp` : la page de connexion dit alors qu'un agent a donné le lien, et cela n'ouvre aucun droit. Relire l'asset avec `asset_get`.

La page de chaque studio dans la documentation dit quels onglets s'ouvrent seuls : elle vient du fichier du site. Sans `tab`,
le premier onglet de la page compte : un HUD s'ouvre sur sa demande, qui ne se montre pas seule, son lien n'a donc pas de
travail.

**Une demande en mots.** Le réglage `request` est un texte libre. Il n'est jamais écrit dans une adresse : seule la session
d'une page montrée seule pourrait le porter, et aucune page montrée seule ne prend encore de demande. La page
normale s'ouvre donc, l'avertissement `page.not_filled` nomme `request`, et l'agent donne le texte à l'utilisateur, qui le
saisit. Rien n'est lancé.

Les valeurs des réglages, studio par studio, sont dans la documentation (`docs/reference/fr/settings-….md`). Une
valeur que ce studio ou cet onglet ne prend pas rend `validation.failed` ; un asset sans studio, comme une image ou
un son, et une `version` plus ancienne aussi, dans un onglet qui n'ouvre que la plus récente. Un studio est une
voie de plus, pour un utilisateur qui a un écran : sans écran, les autres outils suffisent. Les retouches gratuites
se font dans le studio, à la main ; aucun outil ne les recopie.

**Effets visuels.** Le studio d'un effet, `studio-vfx`, a deux onglets, `editor` et `source`. Les deux s'ouvrent seuls, avec un
travail ; sans `tab`, `editor` s'ouvre. Le réglage `request` ouvre la page normale à la place. Le studio
enregistre en une fois : quand le travail passe à `succeeded`, la nouvelle version existe, réglages compris ; un enregistrement
refusé ne crée rien et laisse le studio ouvert. Le fichier est préparé ensuite, et `asset_get` dit si cela a échoué. `create-vfx` est la page de `vfx.generate` : `generation_open` l'ouvre, et elle ne prend
aucun réglage, l'avertissement `page.not_filled` nomme donc ce que l'utilisateur doit saisir. Le parcours entier est dans la
recette `mcp/guides/studio`.

**Montrer un endroit.** Avec l'onglet `place`, la page n'est pas le studio de l'asset : elle montre seuls une image, une
texture à plat ou un modèle 3D, et l'utilisateur désigne un endroit, un clic pour un point, un cadre sur une image, une boule
autour d'un point sur un modèle. Rien de l'asset ne change et rien n'est débité. Elle s'ouvre seule, par un lien court, avec
un travail : `job_get` rend ensuite l'endroit dans `result.values`, sous la forme `gripforge.place/1`, avec la vue que
l'utilisateur voyait quand elle a pu être faite. Tout autre asset rend `validation.failed`. La page est `studio-place` dans
[studios.json](../../studios.json), et son adresse vient du fichier du site comme les autres. Le parcours entier est dans la
recette `mcp/guides/place` (`docs/guides/fr/place.md`).

Dans le paquet local, la page peut s'ouvrir dans une fenêtre : `opened` le dit, et un avertissement `studio.…` dit
pourquoi quand ce n'est pas le cas. Une page où l'utilisateur se connecte ne s'ouvre jamais dans cette fenêtre. Sur un
poste sans session graphique, ce paquet ne liste pas cet outil. Le README de `packages/mcp` montre les deux réponses :
les exemples d'ici sont ceux du serveur.
