# local

The tools that run on this computer. Their declaration is in `contract/tools/`, as for any tool; the types of their arguments and results are generated from it.

| File                | Role                                                                                                 |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| `index.ts`          | The tools by name, for the relay. Checks the arguments against the contract.                         |
| `asset-upload.ts`   | `asset_upload`: `upload_start`, the parts, `upload_finish`.                                          |
| `asset-download.ts` | `asset_download`: `asset_get`, then the files.                                                       |
| `source.ts`         | The file to send: which ones are accepted, and reading it part by part.                              |
| `target.ts`         | The folder that receives: safe names, nothing replaced without being asked, files checked, then put. |
| `transfer.ts`       | Requests to the signed addresses, and trying again.                                                  |
| `tool.ts`           | What the tools share: errors, calls to the hosted server.                                            |

**What is sent.** Only the file given by its absolute path, if its extension is in the list of `source.ts`. A link is
refused. That list is what keeps an agent that was misled from sending a key or a file of settings: do not open it to
text formats. An archive is not opened, and may hold anything.

**What is written.** Only inside the folder given. A name that is a path is refused. The files are received in a hidden
folder next to their place, checked (size, SHA-256), and moved once all of them are there. A program that is killed may
leave that folder, `.gripforge-…`, which can be deleted.

**What is asked for.** `roles` and `textures` go to `asset_get`, which gives an address to these files only: each one counts
as a download. An address that the storage refuses with 403, as it does once it has expired, is asked for again, once
per file, for the files that are left. The clock of the computer decides nothing. A compressed copy that is not there saves
nothing: the other files alone would look like a success.

**Going on after a failure.** A part or a file is tried three times. If a part still does not go through, the upload is kept
in memory until the program stops: the next call with the same file only sends what is missing. The same goes for a
refusal at the end, such as a wrong category. A lost answer of `upload_finish` is not a new import either: the next call
gives `upload.not_pending`.

**Where requests go.** To the configured server, and to the addresses it signs. These never get the key, and must be
encrypted: see `packages/core/README.md`.

**Français.** Les outils qui tournent sur ce poste. Leur déclaration est dans
`contract/tools/`, comme pour tout outil ; les types de leurs arguments et résultats en
sont générés. `index.ts` les donne au relais et vérifie les arguments, `asset-upload.ts` et `asset-download.ts` sont les
deux outils, `source.ts` lit le fichier à envoyer, `target.ts` tient le dossier qui reçoit, `transfer.ts` parle aux adresses
signées et réessaie, `tool.ts` porte ce qu'ils partagent.

- **Ce qui part.** Seulement le fichier donné par son chemin absolu, si son extension est dans la liste de `source.ts`. Un
  lien est refusé. Cette liste empêche un agent trompé d'envoyer une clé ou un fichier de réglages : ne pas l'ouvrir aux
  formats texte. Une archive n'est pas ouverte, et peut contenir n'importe quoi.
- **Ce qui est écrit.** Seulement dans le dossier donné. Un nom qui est un chemin est refusé. Les fichiers sont reçus dans
  un dossier caché à côté de leur place, vérifiés (taille, SHA-256), puis déplacés quand ils sont tous là. Un programme tué
  peut laisser ce dossier, `.gripforge-…`, qui peut être supprimé.
- **Ce qui est demandé.** `roles` et `textures` vont à `asset_get`, qui ne donne une adresse qu'à ces fichiers : chacune compte
  comme un téléchargement. Une adresse que le stockage refuse par un 403, comme il le fait quand elle a expiré, est redemandée,
  une fois par fichier, pour les fichiers qui restent. L'horloge du poste ne décide de rien. Une copie compressée absente
  n'enregistre rien : les autres fichiers seuls auraient l'air d'une réussite.
- **Reprendre après un échec.** Une partie ou un fichier est essayé trois fois. Si une partie ne passe toujours pas, l'envoi
  est gardé en mémoire jusqu'à l'arrêt du programme : l'appel suivant avec le même fichier n'envoie que ce qui manque. De même
  après un refus à la fin, comme une mauvaise catégorie. Une réponse perdue d'`upload_finish` ne fait pas un second import :
  l'appel suivant rend `upload.not_pending`.
- **Où vont les requêtes.** Au serveur configuré, et aux adresses qu'il signe. Celles-ci ne reçoivent jamais la clé et
  doivent être chiffrées : voir `packages/core/README.md`.
