# @gripforgeai/mcp

The program that connects an AI agent to [GripForge](https://gripforge.ai) over the Model Context Protocol
(MCP). The agent starts it on your computer and talks to it through its standard input and output; the program
passes the calls on to the server of GripForge. It also sends files or saves an asset when the agent asks for it:
see [your files](#your-files). It installs the SDK of games and runs it: see [games on this computer](#games-on-this-computer). It can show a studio in a window: see [studio window](#studio-window).

> **Not published, and not useful yet.** The version on npm (0.1.x) is the previous client: this page does not
> describe it. This program works and knows the tools of version 1.0.0, but the server that answers them
> is not out yet. What it lists with a key depends on the server.

## Try it from the source

You need Node.js 22.18 or later.

```sh
npm ci
npm run build
```

Then set `GRIPFORGE_API_KEY`, and connect Claude Code, or `codex`, `gemini`, `cursor`:

```sh
node <repository>/packages/mcp/bin/gripforge-mcp.js connect claude
```

Another agent starts `node <repository>/packages/mcp/bin/gripforge-mcp.js`, without argument. With a client that reads a JSON file:

```json
{
  "mcpServers": {
    "gripforge": {
      "command": "node",
      "args": ["<repository>/packages/mcp/bin/gripforge-mcp.js"],
      "env": { "GRIPFORGE_API_KEY": "<your key>" }
    }
  }
}
```

Once this version is published, `npx -y @gripforgeai/mcp` will replace that command.

## The command `gripforge`

The same program, for you or for a script: `gripforge connect claude`, `gripforge sdk install`,
`gripforge call account_get`, `gripforge doctor`. [All its commands](../../docs/commands/README.md).

## Settings

Environment variables, and nothing else: no settings file is read, and a key is never taken from the command line.

| Variable                     | Role                                                                                                                                                                                                                                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GRIPFORGE_API_KEY`          | Your key. Without it, the tools are listed, and each call answers `auth.missing` with what to do.                                                                                                                                                       |
| `GRIPFORGE_API_URL`          | Another server than `https://gripforge.ai/mcp`. The address must start with `https://`, except on your own computer, and hold no user name, `?` or `#`. Without a path, `/mcp` is added. Your key is sent there: only set an address you trust.         |
| `GRIPFORGE_STUDIO_WINDOW`    | `off`: a studio is only given as a link. Otherwise, the complete path of the [studio window](#studio-window), when it is not in its usual place.                                                                                                        |
| `GRIPFORGE_STUDIO_GPU`       | The graphics card that computes the studio window: `nvidia`, `integrated`, `default` or `auto`. Without it, nothing is asked: see [two graphics cards](#studio-window).                                                                                 |
| `GRIPFORGE_STUDIO_DOWNLOADS` | Where the studio window saves the files you ask for: the complete path of a folder, or `off`. Without it, `GripForge` in your downloads.                                                                                                                |
| `GRIPFORGE_STUDIO_ORIGIN`    | The embedded pages of another server than GripForge, such as `https://embed.example.com`, that the window may also show. HTTPS only, except on your own computer. Only set a server you trust.                                                          |
| `GRIPFORGE_STUDIO_HEADERS`   | Headers that this other server asks for, one `Name: value` per line. They are sent to it only.                                                                                                                                                          |
| `GRIPFORGE_SDK_DIR`          | The complete path of the folder where the versions of the [SDK](#games-on-this-computer) are installed, instead of the usual one.                                                                                                                       |
| `GRIPFORGE_SDK_URL`          | Another place than `https://media.gripforge.ai/sdk/` to read the versions of the SDK from, for tests and development. It must start with `https://`, except on your own computer. What it gives is run on your computer: only set an address you trust. |

## Your key

It is sent in the `Authorization` header, to the server above and to nothing else: a redirect to another server
is not followed. It is never written in a message of the program, and it is replaced by `[key]` if the server
quotes it.

## Your files

Two tools work on your computer.

- `asset_upload` sends **the files that the agent names**, one or several for the same asset, and only a model, a texture, an image, a sound or a `.zip`
  archive: a file with another extension is never sent, nor is what a link leads to. An archive is sent without being
  opened: know what is inside.
- `asset_download` writes **in the folder that the agent names**, never outside it. A file of the same name is
  replaced only when the agent says so, and it is told to ask you first. It can take some files only, or a model with
  compressed textures.

The bytes go straight to the storage, at the temporary addresses that GripForge gives. Your key is not sent there.

## Games on this computer

Three tools make a game on your computer with the GripForge SDK: the kits, the templates, the compiler and the player for the
browser. They need no key and send nothing. Ask your agent to "install the GripForge SDK", then to create a game.

- `sdk_list` says which versions exist, their size, which ones are installed and where.
- `sdk_download` installs one: the current one, or the one you name. It is only received when you ask for it, about 95 MB, four
  times more once installed. The archive is checked (size, SHA-256) before it is opened, and a download that is cut goes on from
  where it was.
- `sdk_run` creates the base project of a game, checks it, and serves it on your computer only, for you to play in your browser.
  No window is opened, so it also works on a server. The game stops when you ask, or with the program. If the program is killed
  at once while the SDK is busy computing, the SDK only stops at its next pause.

The SDK runs with the rights of your account, like any program that you install. Your key is not given to it, but a program of the
same account can read it where your client keeps it; the other environment variables are passed on. A long answer is cut for the
agent, and kept whole in `.answers`, in the folder of the SDK: for your account only, the 20 latest.

**Your engine.** A game is coded with GripForge and its gamekits. Godot, Unreal and Unity are coming soon. Until then, you can use
your assets in your own engine: models and animations are saved as GLB, textures, skies and images as image files. Check that your
engine imports GLB: nothing is converted to another format.

**Linux x64 only today.** On another system, the tools say so and download nothing.

Versions are installed side by side, in `gripforge/sdk/`: in `$XDG_DATA_HOME` or `~/.local/share` on Linux, in
`Library/Application Support` on macOS, in `%LOCALAPPDATA%` on Windows. A project keeps its version until you ask for another:
nothing is updated by itself. To remove a version, delete its folder.

With `GRIPFORGE_SDK_URL`, the channel may also publish branches. One is only installed when you name it.

## Studio window

`studio_open` gives the page of a studio, for work by hand. If the [program of the window](../../apps/studio-window/README.md)
is on your computer, the page opens in a window of its own. It is looked for in `GRIPFORGE_STUDIO_WINDOW`, then in
`gripforge-studio-window/`, next to the folder of the program: this is the one of the [archive](zip/studio-window/README.md) for
Linux x64. It is started only if its SHA-256 is the one that came with the program. Then here:

| System  | Usual place                                                                                       |
| ------- | ------------------------------------------------------------------------------------------------- |
| Linux   | `gripforge/bin/gripforge-studio-window`, in `$XDG_DATA_HOME` or in `~/.local/share`               |
| macOS   | `gripforge/bin/gripforge-studio-window`, in the `Library/Application Support` of your home folder |
| Windows | `gripforge\bin\gripforge-studio-window.exe`, in `%LOCALAPPDATA%`                                  |

The archive is not published yet: build the program from its folder. The one of `GRIPFORGE_STUDIO_WINDOW` and the one of the
usual place are yours: they are not checked.

- **Without a graphical session**, such as on a server, the studio tools are not listed, and no window is opened: a studio is
  one more way to work, and the other tools do not change. The program looks once, when it starts, and says it on its
  standard error. On Linux, an X11 or a Wayland server must answer. On Windows and macOS, the program of the window
  says it; when that program is not there, or when `GRIPFORGE_STUDIO_WINDOW` is `off`, a command of the system does
  (`tasklist` or `launchctl`). Each has five seconds at most. A remote shell never counts as a session. When nobody can tell,
  the tools stay listed, and give the link.
- **With one, but without a window**, `studio_open` is listed, and the agent gets the link to give you, with a warning that
  says why: the program or the browser is not there, the window is off, or it failed.
- **Only the pages that open without signing in** go to the window. For the others, the agent gets the link
  (`studio.window_refused`), to open in a browser where you are signed in. `generation_open` always gives a link.
- **Nothing is ever downloaded by a call.** Without Chrome or Chromium, the agent gets what to install, and is told to
  ask you.
- **The window is only a screen.** What you save goes to GripForge, and the agent reads it there. Closing the window, by its
  own button or by the one of the system, ends the work: what you had saved is kept, and otherwise the agent reads
  `cancelled`. The window also closes when the agent stops, so save first.
- **The files you ask for**, such as an export, go to the folder `GripForge` of your downloads, and the window says where.
  Nothing is replaced, and nothing is opened. `GRIPFORGE_STUDIO_DOWNLOADS` gives another folder, or turns this off.
- **Some studios start on a tab for the site**, such as the HUD studio. The window then shows the first of their tabs that opens
  without signing in, unless the agent chose one.
- **The link** opens your asset for a short time. The program gives it to the window only, out of sight of the other users of
  the computer. Your key is not given to the window.
- **There is a screen, but `studio_open` is not listed**: some clients pass on few variables. Add `DISPLAY`, or
  `WAYLAND_DISPLAY` and `XDG_RUNTIME_DIR`, to `env` in the settings of the client; also `XAUTHORITY`, if your session sets it.
- **Two graphics cards**: the window uses the default one. On Linux, `GRIPFORGE_STUDIO_GPU=nvidia` asks for the NVIDIA card
  (PRIME). It is an option for you to choose: it is never taken without being asked, `auto` included.
  `gripforge-studio-window doctor` says whether it is available on your computer. When it is not, or when the value is
  not one of the four, the agent gets the link and a warning that names this setting. **Not tried on a real screen yet**: the
  request reaches the browser, but nobody has seen a window drawn by that card.

`opened` says where the page is. When a window shows it:

```json
{ "opened": "window", "warnings": [] }
```

When there is none, here because it is turned off:

```json
{
  "opened": "link",
  "warnings": [
    {
      "code": "studio.window_off",
      "message": "The studio window is turned off on this computer.",
      "how_to_fix": "Give \"url\" to the user."
    }
  ]
}
```

The rest of the answer, `job`, `url` and `expires_at`, is the one of the server.

## When something goes wrong

An error has a stable `code`, a `message`, and `how_to_fix`, which the agent can follow.

- **GripForge does not answer** (`service.no_answer`): the connection is given up after 10 seconds, a call after 45. A call is never sent twice by the program, because the first one may have worked.
- **A file does not go through** (`transfer.failed`): each part is tried three times. While the program runs,
  calling again with the same file only sends what is missing.
- **The list cannot be read**: the program shows the one it carries, and says so on its standard error.
- **The program stops at once**: `GRIPFORGE_API_URL` is not usable. The reason is on its standard error.

## For contributors

`npm run build` writes `bin/`, the only folder npm would receive: the program in one file, and the
[manifest](../../generated/README.md). The [core](../core/README.md) and [contract](../contract/README.md)
packages are not on npm, so their code is put in that file; the official MCP SDK stays an ordinary dependency.
`npm run zip` writes another output, in `dist/zip/`: a [ZIP](zip/README.md) with every dependency inside.
`tools/pack-files.json` lists what may be published. The package is marked `private`, so that it cannot be.

## Français

Le programme qui relie un agent IA à [GripForge](https://gripforge.ai) par le protocole MCP. L'agent le lance
sur votre ordinateur et lui parle par l'entrée et la sortie standard ; le programme transmet les appels au
serveur de GripForge. Il envoie aussi des fichiers ou enregistre un asset quand l'agent le demande, et peut montrer un studio dans une
fenêtre : voir plus bas.

> **Ni publié, ni utile pour l'instant.** La version sur npm (0.1.x) est l'ancien client : cette page ne la
> décrit pas. Ce programme marche et connaît les outils de la version 1.0.0, mais le serveur qui y répond n'est
> pas encore sorti. Ce qu'il liste avec une clé dépend du serveur.

**L'essayer depuis les sources.** Il faut Node.js 22.18 ou plus récent. Lancer `npm ci` puis `npm run build`, régler
`GRIPFORGE_API_KEY`, et relier Claude Code avec `node <dépôt>/packages/mcp/bin/gripforge-mcp.js connect claude` ; `codex`, `gemini` et
`cursor` se relient de même. Un autre agent lance ce programme sans argument : voir l'exemple plus haut.
Une fois cette version publiée, `npx -y @gripforgeai/mcp` remplacera cette commande.

**La commande `gripforge`.** Le même programme, pour vous ou pour un script : `gripforge connect claude`,
`gripforge sdk install`, `gripforge call account_get`, `gripforge doctor`. [Toutes ses commandes](../../docs/commands/README.md).

**Réglages.** Des variables d’environnement, et rien d’autre : aucun fichier de réglages lu, et une clé n'est jamais prise
dans la ligne de commande.

- `GRIPFORGE_API_KEY` : votre clé. Sans elle, les outils sont listés, et chaque appel répond `auth.missing` avec
  ce qu'il faut faire.
- `GRIPFORGE_API_URL` : un autre serveur que `https://gripforge.ai/mcp`. L'adresse commence par `https://`, sauf
  sur votre propre ordinateur, et ne contient ni nom d'utilisateur, ni `?`, ni `#`. Sans chemin, `/mcp` est
  ajouté. Votre clé y est envoyée : n'y mettre qu'une adresse de confiance.
- `GRIPFORGE_STUDIO_WINDOW` : `off` pour ne recevoir qu'un lien ; sinon, le chemin complet de la fenêtre de studio, quand
  elle n'est pas à sa place habituelle.
- `GRIPFORGE_STUDIO_GPU` : la carte graphique qui calcule la fenêtre de studio, `nvidia`, `integrated`, `default` ou
  `auto`. Sans elle, rien n'est demandé : voir « Deux cartes graphiques » plus bas.
- `GRIPFORGE_STUDIO_DOWNLOADS` : où la fenêtre de studio enregistre les fichiers que vous demandez, le chemin complet d'un
  dossier ou `off`. Sans elle, `GripForge` dans vos téléchargements.
- `GRIPFORGE_STUDIO_ORIGIN` : les pages intégrées d'un autre serveur que GripForge, comme `https://embed.example.com`, que la
  fenêtre peut aussi montrer. En HTTPS seulement, sauf sur votre propre ordinateur. N'y mettre qu'un serveur de confiance.
- `GRIPFORGE_STUDIO_HEADERS` : les en-têtes que demande cet autre serveur, un `Nom: valeur` par ligne. Ils ne sont envoyés
  qu'à lui.
- `GRIPFORGE_SDK_DIR` : le chemin complet du dossier où s'installent les versions du SDK, à la place du dossier habituel.
- `GRIPFORGE_SDK_URL` : un autre endroit que `https://media.gripforge.ai/sdk/` où lire les versions du SDK, pour les tests et le
  développement. L'adresse commence par `https://`, sauf sur votre propre ordinateur. Ce qu'elle donne est lancé sur votre
  ordinateur : n'y mettre qu'une adresse de confiance.

**Votre clé.** Elle part dans l'en-tête `Authorization`, vers ce serveur et rien d'autre : une redirection vers
un autre serveur n'est pas suivie. Elle n'est jamais écrite dans un message du programme, et elle est remplacée
par `[key]` si le serveur la cite.

**Vos fichiers.** Deux outils travaillent sur votre ordinateur.

- `asset_upload` envoie **les fichiers que l'agent nomme**, un ou plusieurs pour le même asset, et seulement un modèle, une texture, une image, un son ou une
  archive `.zip` : un fichier d'une autre extension ne part jamais, ni ce que vise un lien. Une archive part sans être
  ouverte : sachez ce qu'elle contient.
- `asset_download` écrit **dans le dossier que l'agent nomme**, jamais en dehors. Un fichier du même nom n'est remplacé
  que si l'agent le demande, et il lui est dit d'obtenir d'abord votre accord. Il peut ne prendre que certains fichiers, ou un
  modèle aux textures compressées.

Les octets vont droit au stockage, aux adresses temporaires que donne GripForge. Votre clé n'y est pas envoyée.

**Des jeux sur ce poste.** Trois outils font un jeu sur votre ordinateur avec le SDK GripForge : les kits, les templates, le
compilateur et le lecteur pour le navigateur. Ils ne demandent pas de clé et n'envoient rien. Demander à l'agent « installe le SDK
GripForge », puis de créer un jeu.

- `sdk_list` dit quelles versions existent, leur taille, lesquelles sont installées et où.
- `sdk_download` en installe une : la courante, ou celle que vous nommez. Elle n'est reçue que si vous le demandez, environ
  95 Mo, quatre fois plus une fois installée. L'archive est vérifiée (taille, SHA-256) avant d'être ouverte, et un téléchargement
  coupé reprend où il en était.
- `sdk_run` crée le projet de base d'un jeu, le vérifie, et le sert sur votre ordinateur seulement, pour le jouer dans votre
  navigateur. Aucune fenêtre n'est ouverte : cela marche aussi sur un serveur. Le jeu s'arrête quand vous le demandez, ou avec le
  programme.

Le SDK tourne avec les droits de votre compte, comme tout programme que vous installez. Votre clé ne lui est pas donnée, mais un
programme du même compte peut la lire là où votre client la garde ; les autres variables d'environnement passent. Une longue
réponse est coupée pour l'agent, et gardée entière dans `.answers`, dans le dossier du SDK : pour votre compte seulement, les 20 dernières.

**Votre moteur.** Un jeu se code avec GripForge et ses gamekits. Godot, Unreal et Unity arrivent très prochainement. En attendant,
vos assets peuvent servir dans votre moteur : les modèles et les animations s'enregistrent en GLB, les textures, les ciels et les
images en fichiers d'image. Vérifiez que votre moteur importe le GLB : rien n'est converti dans un autre format.

**Linux x64 seulement aujourd'hui.** Sur un autre système, les outils le disent et ne téléchargent rien.

Les versions s'installent côte à côte, dans `gripforge/sdk/` : dans `$XDG_DATA_HOME` ou `~/.local/share` sous Linux, dans
`Library/Application Support` sous macOS, dans `%LOCALAPPDATA%` sous Windows. Un projet garde sa version jusqu'à ce que vous en
demandiez une autre : rien ne se met à jour tout seul. Pour retirer une version, supprimer son dossier. Avec
`GRIPFORGE_SDK_URL`, le canal peut aussi publier des branches : une branche n'est installée que si vous la nommez.

**Fenêtre de studio.** `studio_open` donne la page d'un studio, pour un travail à la main. Si le
[programme de la fenêtre](../../apps/studio-window/README.md) est sur votre ordinateur, la page s'ouvre dans sa propre
fenêtre. Il est cherché dans `GRIPFORGE_STUDIO_WINDOW`, puis dans `gripforge-studio-window/`, à côté du dossier du
programme : c'est celui de l'[archive](zip/studio-window/README.fr.md) pour Linux x64, lancé seulement si son SHA-256 est
celui livré avec le programme. Puis à sa place habituelle, dans le tableau plus haut. L'archive n'est pas encore publiée : le
construire depuis son dossier. Celui de `GRIPFORGE_STUDIO_WINDOW` et celui de la place habituelle sont à vous : ils ne
sont pas vérifiés.

- **Sans session graphique**, comme sur un serveur, les outils de studio ne sont pas listés et aucune fenêtre n'est ouverte : un studio
  est une voie de plus, et les autres outils ne changent pas. Le programme regarde une fois, à son démarrage, et le dit sur
  sa sortie d'erreur. Sous Linux, un serveur X11 ou Wayland doit répondre. Sous Windows et macOS, le programme de la
  fenêtre le dit ; quand il est absent, ou quand `GRIPFORGE_STUDIO_WINDOW` vaut `off`, une commande du système le dit
  (`tasklist` ou `launchctl`). Chacun a cinq secondes au plus. Une connexion à distance en ligne de commande ne compte jamais
  comme une session. Quand personne ne peut le dire, les outils restent listés, et rendent le lien.
- **Avec une session, mais sans fenêtre**, `studio_open` est listé, et l'agent reçoit le lien à vous donner, avec un
  avertissement qui dit pourquoi : programme ou navigateur absent, fenêtre coupée, ou échec.
- **Seules les pages qui s'ouvrent sans connexion** vont dans la fenêtre. Pour les autres, l'agent reçoit le lien
  (`studio.window_refused`), à ouvrir dans un navigateur où vous êtes connecté. `generation_open` rend toujours un lien.
- **Un appel ne télécharge jamais rien.** Sans Chrome ni Chromium, l'agent reçoit ce qu'il faut installer, avec la
  consigne de vous demander.
- **La fenêtre n'est qu'un écran.** Ce que vous enregistrez va chez GripForge, où l'agent le lit. Fermer la fenêtre, par son
  bouton ou par celui du système, termine le travail : ce qui est enregistré est gardé, et sinon l'agent lit `cancelled`. Elle se
  ferme aussi quand l'agent s'arrête : enregistrer avant.
- **Les fichiers que vous demandez**, comme un export, vont dans le dossier `GripForge` de vos téléchargements, et la fenêtre
  dit où. Rien n'est remplacé, rien n'est ouvert. `GRIPFORGE_STUDIO_DOWNLOADS` donne un autre dossier, ou coupe cela.
- **Certains studios commencent par un onglet du site**, comme celui des HUD. La fenêtre montre alors le premier de leurs onglets
  qui s'ouvre sans connexion, sauf si l'agent en a choisi un.
- **Le lien** ouvre votre asset pour peu de temps. Le programme ne le donne qu'à la fenêtre, hors de vue des autres
  utilisateurs de l'ordinateur. Votre clé n'est pas donnée à la fenêtre.
- **Il y a un écran, mais `studio_open` n'est pas listé** : certains clients transmettent peu de variables. Ajouter `DISPLAY`, ou
  `WAYLAND_DISPLAY` et `XDG_RUNTIME_DIR`, à `env` dans les réglages du client ; et aussi `XAUTHORITY`, si votre session la
  définit.
- **Deux cartes graphiques** : la fenêtre prend celle par défaut. Sous Linux, `GRIPFORGE_STUDIO_GPU=nvidia` demande la carte
  NVIDIA (PRIME). C'est une option à choisir : elle n'est jamais prise sans être demandée, `auto` compris.
  `gripforge-studio-window doctor` dit si elle est disponible sur votre ordinateur. Quand elle ne l'est pas, ou quand la
  valeur n'est pas l'une des quatre, l'agent reçoit le lien et un avertissement qui nomme ce réglage. **Pas encore
  essayé sur un vrai écran** : la demande arrive au navigateur, mais personne n'a vu de fenêtre dessinée par cette carte.

`opened` dit où est la page : `window` quand une fenêtre la montre, sinon `link`, avec un avertissement qui dit pourquoi.
Les deux réponses sont montrées plus haut. Le reste, `job`, `url` et `expires_at`, est la réponse du serveur.

**En cas de problème.** Une erreur a un `code` stable, un `message`, et `how_to_fix`, que l'agent peut suivre.

- **GripForge ne répond pas** (`service.no_answer`) : la connexion est abandonnée après 10 secondes, un appel
  après 45. Le programme n'envoie jamais un appel deux fois, car le premier a pu aboutir.
- **Un fichier ne passe pas** (`transfer.failed`) : chaque partie est essayée trois fois. Tant que le programme tourne,
  rappeler avec le même fichier n'envoie que ce qui manque.
- **La liste ne peut pas être lue** : le programme montre celle qu'il embarque, et le dit sur sa sortie d'erreur.
- **Le programme s'arrête aussitôt** : `GRIPFORGE_API_URL` n'est pas utilisable. La raison est sur sa sortie
  d'erreur.

**Pour contribuer.** `npm run build` écrit `bin/`, le seul dossier que npm recevrait : le programme en un fichier,
et le [manifeste](../../generated/README.md). Les paquets [core](../core/README.md) et
[contract](../contract/README.md) ne sont pas sur npm : leur code est mis dans ce fichier. Le SDK MCP officiel
reste une dépendance ordinaire. `npm run zip` écrit une autre sortie, dans `dist/zip/` : un [ZIP](zip/README.fr.md)
avec toutes les dépendances. `tools/pack-files.json` liste ce qui peut être publié. Le paquet est marqué `private`
pour ne pas pouvoir l'être.
