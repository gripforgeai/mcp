# local

The tools that run on this computer. Their declaration is in `contract/tools/`, as for any tool; the types of their arguments and results are generated from it.

| File                      | Role                                                                                                 |
| ------------------------- | ---------------------------------------------------------------------------------------------------- |
| `index.ts`                | The tools by name, for the relay. Checks the arguments against the contract.                         |
| `asset-upload.ts`         | `asset_upload`: each file is sent, then one `upload_finish` imports them all.                        |
| `media-upload.ts`         | `media_upload`: an image is sent, then `asset_update` adds it to the page of an asset.               |
| `sending.ts`              | Sending a file: `upload_start`, then every part to the storage. Shared by the two tools above.       |
| `asset-download.ts`       | `asset_download`: `asset_get`, then the files.                                                       |
| `source.ts`               | The file to send: which ones are accepted, and reading it part by part.                              |
| `target.ts`               | The folder that receives: safe names, nothing replaced without being asked, files checked, then put. |
| `transfer.ts`             | Requests to the signed addresses, and trying again.                                                  |
| [`sdk/`](sdk/README.md)   | `sdk_list`, `sdk_download`, `sdk_run`: the SDK of games. Without the hosted server, without a key.   |
| [`game/`](game/README.md) | `game_sync`: a game of GripForge in a folder, with Git.                                              |
| `recipe.ts`               | The recipes whose tools need no key: `doc_get` reads them here, without a key.                       |
| `tool.ts`                 | What the tools share: errors, calls to the hosted server.                                            |

**What is sent.** Only the files given by their absolute path, in `file_path` and in `files`, if their extension is in the
list of `source.ts`. That list is what keeps an agent that was misled from sending a key or a file of settings: do not open
it to text formats. A link is refused, and so is the same file given twice. An archive is not opened, and may hold anything:
an image named by its `path` inside a ZIP is not read here, the ZIP goes whole.

**An image of a page.** `media_upload` only takes an image, and says `use: "media"` to `upload_start`: the upload is not an
import, and `upload_finish` is never called. `asset_update` then puts it on the page. Nothing is kept between two calls: a call
that failed sends the image again, and an upload that the page did not take is forgotten by the server after 24 hours.

**What is written.** Only inside the folder given. A name that is a path is refused. The files are received in a hidden
folder next to their place, checked (size, SHA-256), and moved once all of them are there. A program that is killed may
leave that folder, `.gripforge-…`, which can be deleted.

**What is asked for.** `roles` and `textures` go to `asset_get`, which gives an address to these files only: each one counts
as a download. An address that the storage refuses with 403, as it does once it has expired, is asked for again, once
per file, for the roles that are left. For a download, the clock of the computer decides nothing. A compressed copy that is not there saves
nothing: the other files alone would look like a success.

**Going on after a failure.** A part or a file is tried three times. If a part still does not go through, the uploads are kept
in memory until the program stops: the next call with the same files only sends what is missing, and none of the files
that were already whole. The same goes for a refusal at the end, such as a wrong category. An address that the storage
refuses with 403, as it does once it has expired, is asked for again once with `upload_start` and the `upload_id`: the server
says which parts it misses, and only those are sent. Addresses whose date has passed, read on the clock of this computer, are
asked for again the same way before anything is sent: a wrong clock costs one more request, or one refusal that is then
asked for again, never a file. When the server no longer has the upload, another one starts. A lost answer of `upload_finish` is not a new
import either: the next call gives `upload.not_pending`.

**An analysis, then the import.** With `analyze`, the uploads are kept after the answer: the call that follows, with the same
files, sends no byte again. They live 24 hours on the server.

**Where requests go.** To the configured server, and to the addresses it signs. These never get the key, and must be
encrypted: see `packages/core/README.md`.

**Français.** Les outils qui tournent sur ce poste. Leur déclaration est dans
`contract/tools/`, comme pour tout outil ; les types de leurs arguments et résultats en
sont générés. `index.ts` les donne au relais et vérifie les arguments, `asset-upload.ts` et `asset-download.ts` sont les
outils des fichiers d'un asset, `media-upload.ts` est `media_upload`, `sending.ts` envoie un fichier (`upload_start`, puis chaque
partie au stockage) pour les deux outils d'envoi, `source.ts` lit le fichier à envoyer, `target.ts` tient le dossier qui reçoit, `transfer.ts` parle aux adresses
signées et réessaie, [`sdk/`](sdk/README.md) porte les trois outils du SDK de jeux, sans serveur hébergé ni clé, [`game/`](game/README.md) porte `game_sync`, un jeu de GripForge dans un dossier, avec Git, `recipe.ts` lit ici, sans clé, les recettes dont les outils n'en demandent pas, `tool.ts` porte ce qu'ils partagent.

- **Ce qui part.** Seulement les fichiers donnés par leur chemin absolu, dans `file_path` et dans `files`, si leur extension
  est dans la liste de `source.ts`. Cette liste empêche un agent trompé d'envoyer une clé ou un fichier de réglages : ne pas
  l'ouvrir aux formats texte. Un lien est refusé, comme le même fichier donné deux fois. Une archive n'est pas ouverte, et peut
  contenir n'importe quoi : une image nommée par son `path` dans un ZIP n'est pas lue ici, le ZIP part entier.
- **Une image de fiche.** `media_upload` ne prend qu'une image, et dit `use: "media"` à `upload_start` : l'envoi n'est pas un
  import, et `upload_finish` n'est jamais appelé. `asset_update` la pose ensuite sur la fiche. Rien n'est gardé entre deux
  appels : un appel en échec renvoie l'image, et un envoi que la fiche n'a pas pris est oublié par le serveur après 24 heures.
- **Ce qui est écrit.** Seulement dans le dossier donné. Un nom qui est un chemin est refusé. Les fichiers sont reçus dans
  un dossier caché à côté de leur place, vérifiés (taille, SHA-256), puis déplacés quand ils sont tous là. Un programme tué
  peut laisser ce dossier, `.gripforge-…`, qui peut être supprimé.
- **Ce qui est demandé.** `roles` et `textures` vont à `asset_get`, qui ne donne une adresse qu'à ces fichiers : chacune compte
  comme un téléchargement. Une adresse que le stockage refuse par un 403, comme il le fait quand elle a expiré, est redemandée,
  une fois par fichier, pour les rôles qui restent. Pour un téléchargement, l'horloge du poste ne décide de rien. Une copie compressée absente
  n'enregistre rien : les autres fichiers seuls auraient l'air d'une réussite.
- **Reprendre après un échec.** Une partie ou un fichier est essayé trois fois. Si une partie ne passe toujours pas, les envois
  sont gardés en mémoire jusqu'à l'arrêt du programme : l'appel suivant avec les mêmes fichiers n'envoie que ce qui manque, et
  aucun des fichiers déjà complets. De même après un refus à la fin, comme une mauvaise catégorie. Une adresse que le stockage
  refuse par un 403, ou dont la date est passée à l'horloge du poste, est redemandée par `upload_start` avec l'`upload_id` : le
  serveur dit quelles parties lui manquent, et elles seules partent. Une horloge fausse coûte une demande de plus, ou un refus
  redemandé ensuite, jamais un fichier. Si le serveur n'a plus l'envoi, un autre commence. Une réponse perdue
  d'`upload_finish` ne fait pas un second import : l'appel suivant rend `upload.not_pending`.
- **Une analyse, puis l'import.** Avec `analyze`, les envois sont gardés après la réponse : l'appel suivant, avec les mêmes
  fichiers, ne renvoie aucun octet. Ils vivent 24 heures sur le serveur.
- **Où vont les requêtes.** Au serveur configuré, et aux adresses qu'il signe. Celles-ci ne reçoivent jamais la clé et
  doivent être chiffrées : voir `packages/core/README.md`.
