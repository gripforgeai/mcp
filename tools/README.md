# tools

The checks of this repository, and the commands that write files. Each check is a
script that prints what is wrong and exits with 1.

| Script               | Command                  | What it refuses                                                                                                                                                                                                                                                                                |
| -------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `check-public.mjs`   | `npm run guard:public`   | What is not in the allow list: hosts, repositories, environment variables, root files. Also secrets, e-mail and IP addresses, accounts of people, machine paths, paths that climb several folders, generated files in the wrong place, administration tools in the contract.                   |
| `check-readme.mjs`   | `npm run guard:readme`   | A folder without `README.md` (a generated skill and the entry of the plugin need none), a README without its French part, a missing entry document, a broken link.                                                                                                                             |
| `check-repo.mjs`     | `npm run guard:repo`     | A dependency or an action that is not pinned, a missing lock file, an install script (one of a dependency too, unless `.npmrc` turns them off), a secret or a wide permission in a workflow, a Rust program without exact versions, another way to publish than `publish.yml` started by hand. |
| `check-pack.mjs`     | `npm run guard:pack`     | A package whose files differ from `pack-files.json`, or whose copies (licence, manifest) differ from their originals. Build first.                                                                                                                                                             |
| `check-contract.mjs` | `npm run guard:contract` | A rule of the [contract](../contract/README.md) that is broken, or a copy of the addresses changed by hand. The rules live in [packages/contract](../packages/contract/README.md). Build first.                                                                                                |
| `gen.mjs`            | `npm run guard:gen`      | With `--check`: a generated file that is missing, out of date or no longer produced. Build first. Without it, `npm run gen` writes them: see [gen/](gen/README.md).                                                                                                                            |
| `check-release.mjs`  | `publish.yml`, and `zip` | A version that is not ready, or that npm cannot receive: see below.                                                                                                                                                                                                                            |

`copy-studio-urls.mjs` copies the file of the addresses, which the site writes, to
[contract/studio-urls.json](../contract/studio-urls.json):

```sh
npm run copy:urls -- <file of the addresses, written by the site>
npm run gen
npm run check
```

It refuses a file that does not follow `contract/schema/lists.schema.json`, whose version is fixed, and then writes nothing. An
unknown key is refused with its place: add it to that schema when it may be public. A file over 512 KiB is refused, and one that
is not written as the site writes it (two spaces, one end of line), since that could hide a key given twice.
The copy is the same, byte for byte. `studio-urls-source.json` keeps the fingerprints of the source: its SHA-256, and
`gitBlob`, the name Git gives to that content. In the repository of the site, `git log --find-object=<gitBlob> -- <its path>` finds
the version it comes from. `check-contract.mjs` refuses a copy that does not match them.

`pin-browser.mjs` (`npm run pin:browser`) writes the manifest of the browser that the
[studio window](../apps/studio-window/README.md) may download. It is the only script that uses the network: about 1.2 GB,
or one system with `-- --only linux64`. Only a maintainer runs it.

`bundle.mjs`, the end of `npm run build`, writes `packages/mcp/bin/`: the program in one file, with the code of
the packages that are not on npm, and a copy of `generated/manifest.json`. It stops when a public package is used
without being in the dependencies of `packages/mcp`.

`zip.mjs`, behind `npm run zip`, writes `dist/zip/`, and publishes nothing:

- `gripforge-mcp-<version>.zip`: the same program with **all** its dependencies inside, so that it only needs
  Node.js, the manifest, the pages of [packages/mcp/zip](../packages/mcp/zip/README.md), and the licences;
- `latest.json`: the version, the commit, its date, and the size and SHA-256 of the ZIP.

`npm run zip -- --tag v1.2.3` gives the version of the package, and stops when that version is not ready. Without a tag, the
version is dated: `1.2.3-dev.<date and time of the commit, UTC>.<commit>`. The same commit gives the same bytes: the
dates come from the commit or are fixed, and changes that are not committed are refused.

`npm run zip -- --studio-window <program>` also packs the studio window, already compiled for Linux x64 from
`apps/studio-window` at the same commit. It must be a release: `cargo build --release --locked`. **The command cannot check
where the program comes from**: compile and pack in the same clone. Cargo is then asked
for the licences, and may download sources. In addition to the above:

- `gripforge-studio-window-<version>-linux-x64.zip`: the program, with the right to run, the pages of
  [packages/mcp/zip/studio-window](../packages/mcp/zip/studio-window/README.md), its licence, those of its crates and the one
  of the standard library of Rust;
- `latest.json` gets the variant `window-linux-x64`;
- the ZIP of the client gets `studio-window.json`, the SHA-256 of that program, by system. This is how the client
  recognises the window that came with it.

A program for another system is refused, and one that holds the path of a home folder, which Rust writes in it: compile
with `RUSTFLAGS="--remap-path-prefix=$HOME=/build"`. A program that needs a later glibc
than the one its README announces is refused too: compile it on an older system.

`check-release.mjs` keeps two lists apart:

- **every version**, for the ZIP as for npm: a version `X.Y.Z`, the same in the tag, the package and `server.json`,
  recorded in `contract/released.json`, no tool still waited for, no page still waited for in
  `contract/studio-urls-awaited.json`, and no page marked `availability: planned` in `contract/studios.json` that a served
  tool sends to: an agent would open it, and no server answers. Take the mark out the day a server opens the page;
- **npm only**: a package that is not `private`, and whose internal packages are bundled.

`publish.yml` asks for both, `npm run zip -- --tag` for the first one only. Both also apply `check-contract.mjs`, which reads
the list of tools in `contract/released.json`: `publish.yml` with `npm run check`, and `zip` by itself.

The MCP SDK carries a copy of other packages, that no lock file mentions. `lib/licences.mjs` finds them by the marks
left in its files, and stops when one is not installed here: `ajv-formats` and `content-type` are in the
development dependencies for their licence only.

`contract-awaited.json` lists the tools that the instructions of the contract name before they are stable. A
name must leave the list as soon as the tool is stable, and a version is published only when the list is
empty.

`public-allow.json` is the allow list. An `exception` accepts an exact number of findings of one rule in one
file, with a reason; it fails when the number changes, so it cannot go stale. Exceptions never repeat the
value they accept, and the scripts never print what they found: both would publish it once more.

The scripts read the files that Git tracks or would add. `--root <folder>` checks another repository.

Any upper case name with an underscore counts as an environment variable, in documents as in code, unless
the source file declares or imports it as a constant. Otherwise, add it to `environment` in the allow list.
The names of the files follow the same rules as their content.

**Limits.** `check-public.mjs` recognises shapes, not meaning: the name of a supplier or of a private
project in a sentence goes through. It reads neither commit messages nor the author and committer of a commit,
which are public too: see [AGENTS.md](../AGENTS.md#this-repository-is-public). It also misses:

- a variable named with a single word (`QUEUE`), unless it is read directly from `env` or taken out of it
  with braces; a name built at run time; a name the same file declares as a constant;
- a host whose ending is not in its list, and in code a host of two labels ending in `.dev` or `.app`;
- in code, a secret without quotes, unless it has a known prefix or follows `Bearer`;
- in code, the mention of an account outside a comment;
- the path of a machine outside the usual root folders, and a hidden file or folder under `~/`, accepted
  because documentation needs it (`~/.config/…`).

Read your diff.

**Français.** Les contrôles du dépôt, et les commandes qui écrivent des fichiers. Chaque contrôle est un
script qui dit ce qui ne va pas et sort avec 1. `gen.mjs` écrit les fichiers générés, voir
[gen/](gen/README.md) ; avec `--check`, il refuse un fichier absent, périmé ou qui n'est plus produit.
`bundle.mjs`, à la fin de `npm run build`, écrit `packages/mcp/bin/` : le programme en un fichier, avec le code
des paquets absents de npm, et une copie de `generated/manifest.json` ; il s'arrête si un paquet public est utilisé
sans être dans les dépendances de `packages/mcp`.
`copy-studio-urls.mjs` (`npm run copy:urls -- <fichier>`) recopie dans
[contract/studio-urls.json](../contract/studio-urls.json) le fichier des adresses que le site écrit, donné en argument ; lancer
ensuite `npm run gen`, puis `npm run check`. Il refuse un fichier qui ne suit pas `contract/schema/lists.schema.json`, version
comprise, et n'écrit alors rien. Une clé inconnue est refusée avec sa place : l'ajouter à ce schéma quand elle peut être
publique. Il refuse aussi plus de 512 Kio, et un fichier qui n'est pas écrit comme le site l'écrit (deux espaces, une fin de
ligne), ce qui cacherait une clé en double. La copie est identique à l'octet près. `studio-urls-source.json` garde les empreintes de la
source : son SHA-256, et `gitBlob`, le nom que Git donne à ce contenu ; dans le dépôt du site,
`git log --find-object=<gitBlob> -- <son chemin>` retrouve la version d'où elle vient. `check-contract.mjs` refuse une copie qui n'y
correspond pas.
`pin-browser.mjs` (`npm run pin:browser`) écrit le manifeste du navigateur que la
[fenêtre de studio](../apps/studio-window/README.md) peut télécharger ; c'est le seul script qui utilise le réseau
(environ 1,2 Go), et seul un mainteneur le lance.
`zip.mjs`, derrière `npm run zip`, écrit `dist/zip/` et ne publie rien : `gripforge-mcp-<version>.zip`, le même
programme avec **toutes** ses dépendances, qui ne demande que Node.js, avec le manifeste, les pages de
[packages/mcp/zip](../packages/mcp/zip/README.md) et les licences ; et `latest.json`, qui porte la version, le commit,
sa date, la taille et le SHA-256 du ZIP. `npm run zip -- --tag v1.2.3` donne la version du paquet, et s'arrête si cette
version n'est pas prête. Sans tag, la version est datée : `1.2.3-dev.<date et heure du commit, UTC>.<commit>`. Le même commit
donne les mêmes octets : les dates viennent du commit ou sont fixes, et un changement non commité est refusé.
`npm run zip -- --studio-window <programme>` met aussi en archive la fenêtre de studio, déjà compilée pour Linux x64 depuis
`apps/studio-window` au même commit, avec `cargo build --release --locked`. **La commande ne peut pas
vérifier d'où vient le programme** : compiler et mettre en archive dans le même clone. Les licences sont alors demandées à
Cargo, qui peut télécharger des sources. S'y ajoutent `gripforge-studio-window-<version>-linux-x64.zip` (le programme avec son droit
d'exécution, les pages de [packages/mcp/zip/studio-window](../packages/mcp/zip/studio-window/README.fr.md), sa licence, celles
de ses paquets et celle de la bibliothèque standard de Rust), la variante `window-linux-x64` dans `latest.json`, et
`studio-window.json` dans le ZIP du client : le SHA-256 de ce programme, par système, pour que le client reconnaisse la
fenêtre livrée avec lui. Un programme pour un autre système est refusé, comme celui qui contient le chemin d'un dossier
personnel, que Rust y écrit : compiler avec `RUSTFLAGS="--remap-path-prefix=$HOME=/build"`. Un programme qui demande
une glibc plus récente que celle annoncée par son README est refusé aussi : le compiler sur un système plus ancien.
Le SDK MCP contient une copie d'autres paquets, absents du fichier de verrouillage. `lib/licences.mjs` les trouve aux
marques laissées dans ses fichiers, et s'arrête si l'un n'est pas installé ici : `ajv-formats` et `content-type` sont
dans les dépendances de développement pour leur licence seulement.
`contract-awaited.json` liste les outils que les instructions du contrat nomment avant qu'ils soient stables :
un nom sort de la liste dès que l'outil est stable, et une version ne se publie que liste vide. Il en va de même des pages
de `contract/studio-urls-awaited.json`, que le site n'écrit pas encore : `check-release.mjs` refuse une version tant qu'il en reste.
Il refuse aussi une version tant qu'une page de `contract/studios.json` porte `availability: planned` alors qu'un outil servi y
mène : la marque part le jour où un serveur ouvre la page.
`public-allow.json` est la liste d'autorisation : tout ce qui n'y est pas est refusé. Une `exception` accepte
un nombre exact de constats d'une règle dans un fichier, avec sa raison ; elle échoue si ce nombre change.
Ni les exceptions ni les scripts ne répètent la valeur trouvée : ce serait la publier une fois de plus.
Tout nom en majuscules avec un tiret bas compte comme une variable d'environnement, sauf si le fichier de code
le déclare ou l'importe comme constante. Le nom des fichiers suit les mêmes règles que leur contenu.

Ce que chaque contrôle refuse :

- `check-public.mjs` (`npm run guard:public`) : ce qui n'est pas dans la liste d'autorisation (hôtes, dépôts, variables
  d'environnement, fichiers à la racine) ; un secret, une adresse électronique ou IP, le compte d'une personne, un chemin de
  machine, un chemin qui remonte plusieurs dossiers, un fichier généré mal placé, un outil d'administration au contrat ;
- `check-readme.mjs` (`npm run guard:readme`) : un dossier sans `README.md`, un README sans sa partie française, un document
  d'entrée absent, un lien cassé ;
- `check-repo.mjs` (`npm run guard:repo`) : une dépendance ou une action sans version exacte, un fichier de verrouillage
  absent, un script d'installation, un secret ou une permission large dans un workflow, une autre
  publication que `publish.yml` lancé à la main ;
- `check-pack.mjs` (`npm run guard:pack`) : un paquet dont les fichiers diffèrent de `pack-files.json`, ou dont les copies
  (licence, manifeste) diffèrent de leurs originaux ;
- `check-contract.mjs` (`npm run guard:contract`) : une règle du [contrat](../contract/README.md) qui n'est pas suivie, ou
  une copie des adresses modifiée à la main ;
- `check-release.mjs` (`publish.yml`, et `npm run zip -- --tag` pour la première liste) :
  - pour toute version, ZIP ou npm : une version qui n'est pas `X.Y.Z`, ou qui diffère entre le tag, le paquet et
    `server.json`, un contrat qui ne l'enregistre pas, un outil ou une page encore attendus, une page qu'aucun serveur
    n'ouvre alors qu'un outil servi y mène ;
  - pour npm seulement : un paquet `private`, un paquet interne qui n'est pas embarqué.

  Les deux appliquent aussi `check-contract.mjs`, qui lit la liste d'outils de `contract/released.json` : `publish.yml` par
  `npm run check`, et `zip` de lui-même.

Les contrôles du contrat, des fichiers générés et du paquet demandent une compilation d'abord. Les scripts lisent les
fichiers que Git suit ou ajouterait ; `--root <dossier>` vérifie un autre dépôt.

**Limites.** `check-public.mjs` reconnaît des formes, pas le sens : le nom d'un fournisseur ou d'un projet
privé dans une phrase passe. Il ne lit ni les messages de commit, ni l'auteur et le committer d'un commit,
publics eux aussi : voir [AGENTS.md](../AGENTS.md#this-repository-is-public). Il ne voit pas non plus :

- une variable d'un seul mot (`QUEUE`), sauf lue directement dans `env` ou extraite par accolades ; un nom
  construit à l'exécution ; un nom que le même fichier déclare comme constante ;
- un hôte dont la terminaison n'est pas dans sa liste et, dans le code, un hôte de deux mots en `.dev` ou
  `.app` ;
- dans le code, un secret sans guillemets, sauf préfixe connu ou `Bearer` ;
- dans le code, la mention d'un compte hors d'un commentaire ;
- un chemin de machine hors des dossiers racine habituels, et un fichier ou dossier caché sous `~/`, accepté
  parce que la documentation en a besoin (`~/.config/…`).

Relire son diff.
