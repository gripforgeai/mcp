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

**Visual effects.** The site has a studio for a visual effect, `studio-vfx`, and a page that creates one, `create-vfx`: both
are in [studios.json](../../studios.json). `studio_open` opens the studio of an effect of the user, without `tab` nor
`settings`: the site does not list what that address accepts yet, so there is nothing to choose, and the page opens as the
site opens it from "My assets". It is a normal page: `job` is null. Not served yet: today the server gives no studio to an
effect. `generation_open` does not open `create-vfx` yet either: its generators are read in the file that the site writes,
and that page is not in it. Until then, `generation_start` with `vfx.generate` makes an effect.

**Show a place.** With the tab `place`, the page is not the studio of the asset: it shows an image, a flat texture or a 3D
model alone, and the user points at a spot, a click for a point, a frame on an image, a ball around a point on a model.
Nothing of the asset changes and nothing is charged. It opens alone, by a short link, with a job: `job_get` then gives the
place in `result.values`, in the form `gripforge.place/1`, with the view the user saw when it could be made. Any other asset
gives `validation.failed`. The page is `studio-place` in [studios.json](../../studios.json); the site does not write its
address yet, so it waits in [studio-urls-awaited.json](../../studio-urls-awaited.json). Not served yet. The whole way is in
the recipe `mcp/guides/place` (`docs/guides/en/place.md`).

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

**Effets visuels.** Le site a un studio pour un effet visuel, `studio-vfx`, et une page qui en crée un, `create-vfx` : les deux
sont dans [studios.json](../../studios.json). `studio_open` ouvre le studio d'un effet de l'utilisateur, sans `tab` ni
`settings` : le site ne liste pas encore ce que cette adresse accepte, il n'y a donc rien à choisir, et la page s'ouvre comme le
site l'ouvre depuis « Mes assets ». C'est une page normale : `job` est null. Pas encore servi : aujourd'hui le serveur ne donne
aucun studio à un effet. `generation_open` n'ouvre pas encore `create-vfx` non plus : ses générateurs sont lus dans le fichier
que le site écrit, et cette page n'y est pas. D'ici là, `generation_start` avec `vfx.generate` fabrique un effet.

**Montrer un endroit.** Avec l'onglet `place`, la page n'est pas le studio de l'asset : elle montre seuls une image, une
texture à plat ou un modèle 3D, et l'utilisateur désigne un endroit, un clic pour un point, un cadre sur une image, une boule
autour d'un point sur un modèle. Rien de l'asset ne change et rien n'est débité. Elle s'ouvre seule, par un lien court, avec
un travail : `job_get` rend ensuite l'endroit dans `result.values`, sous la forme `gripforge.place/1`, avec la vue que
l'utilisateur voyait quand elle a pu être faite. Tout autre asset rend `validation.failed`. La page est `studio-place` dans
[studios.json](../../studios.json) ; le site n'écrit pas encore son adresse, elle attend donc dans
[studio-urls-awaited.json](../../studio-urls-awaited.json). Pas encore servi. Le parcours entier est dans
la recette `mcp/guides/place` (`docs/guides/fr/place.md`).

Dans le paquet local, la page peut s'ouvrir dans une fenêtre : `opened` le dit, et un avertissement `studio.…` dit
pourquoi quand ce n'est pas le cas. Une page où l'utilisateur se connecte ne s'ouvre jamais dans cette fenêtre. Sur un
poste sans session graphique, ce paquet ne liste pas cet outil. Le README de `packages/mcp` montre les deux réponses :
les exemples d'ici sont ceux du serveur.
