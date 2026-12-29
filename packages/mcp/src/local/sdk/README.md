# sdk

The SDK of games on this computer: the tools `sdk_list`, `sdk_download` and `sdk_run`. They never call the hosted server, and
work without a key.

| File         | Role                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------- |
| `index.ts`   | The three tools: which version is meant, and what is answered.                                          |
| `channel.ts` | What is published: `versions.json`, then `latest.json` in the folder of a version. Refuses what is odd. |
| `install.ts` | Room on the disk, download, SHA-256, opening, then one move into place.                                 |
| `draft.ts`   | The file that receives the archive, never opened through a link.                                        |
| `archive.ts` | Opens the `.tar.gz`: files and folders only, inside the folder only.                                    |
| `store.ts`   | The folder of the SDK: installed versions, the version of each project, the lock between programs.      |
| `shorten.ts` | The beginning of an answer that is too long for an agent.                                               |
| `run.ts`     | Starts `bin/sdk` of a version, reads its JSON answer, and stops what it started.                        |

**The command `gripforge sdk`** uses the same code, with `projectVersion`, `use` and `keep` for the version of a game:
see [cli](../../cli/README.md).

**One place for each thing.** What a command does to a project is written in the SDK, never here: `run.ts` passes the answer on
without reading more than `ok`. A new command of the SDK is a value of `command` in the contract, not code here.

**Nothing without being asked.** Only `sdk_download` receives an archive. `sdk_run` with a version that is not there says so.
A newer version changes nothing: each project keeps its own, noted in `.projects` by the path of its folder. A project that is
moved is a new one, and takes the latest release that is installed.

**What is installed is complete.** Everything happens in `.work`: the archive, whose name is the one of the version, then the
folder of this program that it opens into. The whole file is hashed before it is opened. A folder takes its place in one move, with
`gripforge-install.json` inside: without that record, it is not a version. A program that is stopped leaves an archive that is used
again from where it was, and a folder that the next one deletes. The lock is a file with the program that holds it: its
number, when it was started, and where. On the same computer it is only taken over when that program is gone, even after a long
silence: the computer may have slept. From another computer or container, where nobody can look, one minute without a sign is
enough. A system without `/proc` cannot say when a
program was started: a number that is given again would then keep a lock, to look at before a version for macOS. The lock is read again just before a version takes its place: a program that lost it puts nothing there, and waits.

**What is ours is repaired, the rest is told.** A link in the place of `.work`, `.projects`, `.answers` or of what `.work` holds
goes, without what it points to. A file of the user with one of these three names stays, and is told. A folder in the place of a version, without a complete record, is not deleted: `sdk.folder_taken`
gives its path.

**Bounds.** An archive may take 5 times its size and 16 MiB once opened, files and folders counted by blocks of 4 KiB. That room
is checked before the download, with the one of the archive, and opening stops there. `sdk_list` shows the 20 latest versions. An
answer of the SDK of more than 50,000 characters is cut in the same form, and is whole in `.answers`: readable by this user alone, without the key, and only the 20 latest.

**What the SHA-256 proves.** It comes from the same place as the archive: it proves that the archive is whole, not who made it.
What protects is the address: encrypted, on the host of the channel, and no redirect is followed.

**A game being played** stops with this program, also when it is killed at once: `bin/sdk` is started with a channel to this
program, and stops when it closes. With all that it started: they are one group of processes, except on Windows. One limit: when
this program is killed at once, a command that is busy computing only stops at its next pause, since it is the one that must see it.

**The key** is taken out of the environment of the SDK, and the other variables go through. This keeps it from being passed on by
mistake, nothing more: a program of the same account can read it where the client keeps it.

**A download that is long.** One call follows it for 25 seconds, then answers `downloading`: some clients give up after 60. It goes
on between two calls. A call that is cancelled stops it.

**Another system.** `SYSTEMS`, in `channel.ts`, names those that a version is made for. Elsewhere nothing is asked for.

**Français.** Le SDK de jeux sur ce poste : les outils `sdk_list`, `sdk_download` et `sdk_run`. Ils n'appellent jamais le
serveur hébergé et marchent sans clé. `index.ts` : les trois outils ; `channel.ts` : ce qui est publié ; `install.ts` : place
disque, téléchargement, SHA-256, ouverture, mise en place ; `archive.ts` : l'ouverture du `.tar.gz` ; `store.ts` : le dossier du
SDK, la version de chaque projet, le verrou ; `draft.ts` : le
fichier reçu, jamais ouvert à travers un lien ; `shorten.ts` : le début d'une réponse trop longue ; `run.ts` : lance `bin/sdk` et arrête ce qu'il a lancé.

- **Une seule place pour chaque chose.** Ce qu'une commande fait à un projet est écrit dans le SDK, jamais ici.
- **Rien sans demande.** Seul `sdk_download` reçoit une archive. Une version plus récente ne change rien : chaque projet garde la
  sienne, notée dans `.projects` d'après le chemin de son dossier. Un projet déplacé est un nouveau projet.
- **Ce qui est installé est complet.** Tout se passe dans `.work`. Le fichier entier est vérifié avant d'être ouvert, et un
  dossier prend sa place d'un seul mouvement, avec `gripforge-install.json`. Un programme arrêté laisse une archive qui sera
  reprise, et un dossier que le suivant supprime. Sur le même poste, le verrou n'est repris que si son programme n'est
  plus là, même après un long silence ; depuis un autre poste ou un conteneur, après une minute sans signe. Il est relu juste
  avant la mise en place : un programme qui l'a perdu n'installe rien, et attend.
- **Sans `/proc`**, un numéro de programme réutilisé garderait le verrou : à revoir avant une version pour macOS.
- **Ce qui est à nous se répare, le reste se dit.** Un lien à la place de `.work`, `.projects` ou `.answers`, ou dans `.work`,
  est retiré, sans toucher à ce qu'il vise. Un fichier de l'utilisateur à ces trois noms reste, et c'est dit. Un dossier à
  la place d'une version, sans enregistrement complet, n'est pas supprimé : `sdk.folder_taken` donne son chemin.
- **Bornes.** Une archive peut prendre 5 fois sa taille et 16 Mio une fois ouverte ; cette place est vérifiée avant, et
  l'ouverture s'arrête là. `sdk_list` montre les 20 dernières versions. Une réponse de plus de 50 000 caractères est coupée, et
  entière dans `.answers`.
- **Ce que prouve le SHA-256.** Il vient du même endroit que l'archive : il prouve qu'elle est entière, pas qui l'a faite. Ce qui
  protège est l'adresse : chiffrée, sur l'hôte du canal, sans redirection suivie.
- **Un jeu en cours** s'arrête avec ce programme, même tué net, avec tout ce qu'il a lancé (sauf sous
  Windows).
- **La clé** est retirée de l'environnement du SDK, et les autres variables passent. Cela évite de la transmettre par erreur, rien
  de plus : un programme du même compte peut la lire là où le client la garde.
- **Un long téléchargement** est suivi 25 secondes par appel, puis continue entre deux appels. Un appel annulé l'arrête.

La commande `gripforge sdk` emploie le même code, avec `projectVersion`, `use` et `keep` pour la version d'un jeu : voir
[cli](../../cli/README.md).
