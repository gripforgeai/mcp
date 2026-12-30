# game

`game_sync`: a game of GripForge in a folder of this computer, with the Git that the user has. The hosted
server gives the access. The tool is in preview: it is listed only when that server lists those of a game. Where games are not open
yet, a direct call is refused, and the answer says so.

| File           | Role                                                                                          |
| -------------- | --------------------------------------------------------------------------------------------- |
| `sync.ts`      | The three commands: clone, pull, push. What is refused, and what is only told.                |
| `access.ts`    | The right to read or write one game: asked of the hosted server, checked, never kept.         |
| `conflicts.ts` | Finds what a conflict of Git left in a file, before anything is sent.                         |
| `big-files.ts` | Gets Git LFS ready in the clone, and finds a model that would go into Git without it.         |
| `paths.ts`     | Splits a long list of paths between several commands.                                         |
| `git.ts`       | Runs Git: its settings and its environment, how it is stopped, what it said without a secret. |

**The token.** One for each command, for one game, and for one branch when it writes. It goes to Git by the environment of that
process, as a setting that only holds for the address of the game: not in the address of the repository, not in an argument, which
every user of the computer can read, not in a file. The variables that make Git write what goes through (`GIT_TRACE…`) are taken out, and
the token is taken out of what Git says. The key of the user never goes to Git. The hooks of the clone run during a push, as they
do with Git alone: they are not in what GripForge sends, only this computer can add one.

**Where Git goes.** To the address that the server gives, encrypted, without following a redirect, and by no other protocol. Before `pull` and
`push`, the address of the clone must still be that one: otherwise nothing is sent. The big files too: a `.lfsconfig` in the game
changes nothing.

**Nothing is replaced.** A clone is made beside its place and moved there once complete. `pull` only goes forward (`--ff-only`), and Git refuses
to write over a change that is in no commit. `push` never forces. When both sides changed, the tool stops there: merging is for the
user and the agent, with Git. The commits of the folder are then also kept in a branch `work/<branch>-<commit>`, which the refusal names. A
branch that exists is never moved: the next name is taken (`-2`).

**No conflict is sent.** `push` refuses, before any commit, a file that Git says is in conflict, and a file that holds a whole conflict:
`<<<<<<< name`, `=======`, `>>>>>>> name`, from the first column. It looks at the folder when `message` is given, else at the last commit. A line of
`=` alone, a binary file, and a conflict that GripForge already has, word for word and in any file, are let through. In a Markdown page, an
example alone in its code block is let through too, unless a merge may have written it: one is under way, the file was in conflict before
`git add`, or a merge commit added it. When nobody can tell, it is refused, and the error says to indent the example.

**Big files.** Models, images and sounds are kept by Git LFS. They are downloaded once the folder is in place: if that fails, the game is
there, the answer says what is missing, and `pull` asks for it again. Without Git LFS, `push` is refused, since a model would go into
the history. `push` gets Git LFS ready in the clone before Git reads any file: a game that was empty when it was cloned had nothing to prepare. A
model that `git add` took without it is read again, and a commit that holds one is not sent: the error gives the command that undoes it without touching a file. A model that
GripForge already has in Git stops nothing. These commits are also kept in a branch `work/…`. A `pre-push` hook of the user is never replaced: `push` then sends the big files itself first, and sends no commit when that fails.

**Français.** `game_sync` : un jeu de GripForge dans un dossier du poste, avec le Git de l'utilisateur. Le serveur
hébergé donne l'accès. L'outil est en préversion : il n'est listé que quand ce serveur liste ceux d'un jeu. Là où les jeux ne sont pas
encore ouverts, un appel direct est refusé, et la réponse le dit. `sync.ts` porte les trois commandes, `access.ts` le droit de lire ou d'écrire un jeu, `git.ts` lance Git.

- **Le jeton.** Un par commande, pour un jeu, et pour une branche quand il écrit. Il va à Git par l'environnement de ce processus, comme un
  réglage qui ne vaut que pour l'adresse du jeu : ni dans l'adresse du dépôt, ni dans un argument, que tout utilisateur du poste peut
  lire, ni dans un fichier. Les variables qui font écrire à Git ce qui passe (`GIT_TRACE…`) sont retirées, et le jeton est retiré de ce que
  dit Git. La clé de l'utilisateur ne va jamais à Git. Les hooks du clone tournent pendant un push, comme avec Git seul : GripForge
  n'en envoie pas, seul ce poste peut en ajouter.
- **Où va Git.** À l'adresse que donne le serveur, chiffrée, sans suivre de redirection, par aucun autre protocole. Avant `pull` et `push`,
  l'adresse du clone doit être restée la même : sinon rien ne part. Les gros fichiers aussi : un `.lfsconfig` dans le jeu n'y change rien.
- **Rien n'est remplacé.** Un clone se fait à côté de sa place, puis y est mis une fois complet. `pull` ne fait qu'avancer, et Git refuse
  d'écrire sur un changement qui n'est dans aucun commit. `push` ne force jamais. Si les deux côtés ont changé, l'outil s'arrête :
  fusionner revient à l'utilisateur et à l'agent, avec Git. Les commits du dossier sont alors aussi gardés dans une branche
  `work/<branche>-<commit>`, que le refus nomme. Une branche qui existe ne bouge jamais :
  le nom suivant est pris (`-2`).
- **Aucun conflit n'est envoyé** (`conflicts.ts`). `push` refuse, avant tout commit, un fichier que Git dit en conflit, et un fichier qui contient un
  conflit entier : `<<<<<<< nom`, `=======`, `>>>>>>> nom`, dès la première colonne. Il regarde le dossier quand `message` est donné, sinon le
  dernier commit. Passent : une ligne de `=` seule, un fichier binaire, et un conflit que GripForge a déjà, mot pour mot, dans n'importe quel
  fichier. Dans une page Markdown, un exemple seul dans son bloc de code passe aussi, sauf si une fusion a pu l'écrire : elle est en cours, le
  fichier était en conflit avant `git add`, ou un commit de fusion l'a ajouté. Quand on ne peut pas trancher, c'est refusé, et l'erreur dit de décaler l'exemple.
- **Gros fichiers.** Les modèles, images et sons sont gardés par Git LFS, et téléchargés une fois le dossier en place : en cas d'échec, le jeu
  est là, la réponse dit ce qui manque, et `pull` le redemande. Sans Git LFS, `push` est refusé : un modèle irait dans l'historique. `push` prépare Git LFS dans
  le clone avant que Git lise un fichier : un jeu vide au moment du clone n'avait rien à préparer. Un modèle déjà pris par `git add` sans lui
  est relu, et un commit qui en contient un n'est pas envoyé : l'erreur donne la commande qui le défait sans toucher un fichier. Un modèle que GripForge a déjà
  dans Git n'arrête rien. Ces commits sont aussi gardés dans une branche `work/…`. Un hook `pre-push` de l'utilisateur n'est jamais
  remplacé : `push` envoie alors lui-même les gros fichiers d'abord, et n'envoie aucun commit si cela échoue.
