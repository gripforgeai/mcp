# tools

The checks of this repository. Each one is a script that prints what is wrong and exits with 1.

| Script              | Command                | What it refuses                                                                                                                                                                                                                                                              |
| ------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `check-public.mjs`  | `npm run guard:public` | What is not in the allow list: hosts, repositories, environment variables, root files. Also secrets, e-mail and IP addresses, accounts of people, machine paths, paths that climb several folders, generated files in the wrong place, administration tools in the contract. |
| `check-readme.mjs`  | `npm run guard:readme` | A folder without `README.md`, a missing entry document, a broken link.                                                                                                                                                                                                       |
| `check-repo.mjs`    | `npm run guard:repo`   | A dependency or an action that is not pinned, a missing lock file, an install script, a secret in a workflow, another way to publish than a `v*` tag.                                                                                                                        |
| `check-pack.mjs`    | `npm run guard:pack`   | A package whose files differ from `pack-files.json`. Build first.                                                                                                                                                                                                            |
| `check-release.mjs` | `publish.yml` only     | A tag that does not match the version of the package and of `server.json`, or a private package.                                                                                                                                                                             |

`public-allow.json` is the allow list. An `exception` accepts an exact number of findings of one rule in one
file, with a reason; it fails when the number changes, so it cannot go stale. Exceptions never repeat the
value they accept, and the scripts never print what they found: both would publish it once more.

The scripts read the files that Git tracks or would add. `--root <folder>` checks another repository.

**Limits.** `check-public.mjs` recognises shapes, not meaning: the name of a supplier or of a private
project in a sentence goes through. It does not read commit messages. Read your diff.

**Français.** Les contrôles du dépôt. Chacun est un script qui dit ce qui ne va pas et sort avec 1.
`public-allow.json` est la liste d'autorisation : tout ce qui n'y est pas est refusé. Une `exception` accepte
un nombre exact de constats d'une règle dans un fichier, avec sa raison ; elle échoue si ce nombre change.
Ni les exceptions ni les scripts ne répètent la valeur trouvée : ce serait la publier une fois de plus.
`check-public.mjs` reconnaît des formes, pas le sens : le nom d'un fournisseur ou d'un projet privé dans
une phrase passe. Il ne lit pas les messages de commit. Relire son diff.
