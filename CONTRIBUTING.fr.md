# Contribuer

[English version](CONTRIBUTING.md)

Le dépôt est en reconstruction : son état est dans [README.fr.md](README.fr.md). Les agents IA suivent
aussi [AGENTS.md](AGENTS.md).

## Installer

Node.js 22.18 ou plus récent, et npm. Rien d'autre, sauf pour [apps/studio-window](apps/studio-window/README.md), qui
demande Rust : `rustup` installe seul la bonne version.

```sh
npm ci
npm run check
```

| Commande         | Ce qu'elle fait                                                                                                                                                                            |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run format` | Met en forme tous les fichiers.                                                                                                                                                            |
| `npm run lint`   | Cherche les erreurs dans le code.                                                                                                                                                          |
| `npm run build`  | Compile les paquets, et écrit le programme de `packages/mcp`.                                                                                                                              |
| `npm run zip`    | Écrit le ZIP qui ne demande que Node.js, et son `latest.json`, dans `dist/zip/`. Commiter d'abord. Ne publie rien. Une option ajoute la fenêtre de studio, voir [tools/](tools/README.md). |
| `npm run gen`    | Compile, puis écrit ce qui vient du contrat : [generated/](generated/README.md), la référence, les recettes, le plugin, `server.json`.                                                     |
| `npm run guard`  | Lance les contrôles du dépôt, voir [tools/](tools/README.md).                                                                                                                              |
| `npm test`       | Compile, puis lance les tests, voir [test/](test/README.md).                                                                                                                               |
| `npm run check`  | Les contrôles ci-dessus, comme la CI. N'écrit rien.                                                                                                                                        |

`npm run check` ne construit pas la fenêtre de studio. Depuis son dossier : `cargo fmt --check`, `cargo clippy
--locked --all-targets -- -D warnings`, `cargo test --locked`.

`npm run check` ne teste pas non plus l'[explorateur](apps/explorer/README.md) : lancer `npm ci` dans `apps/explorer`,
puis `npm run explorer:test` et `npm run explorer:trial` depuis la racine.

## Proposer un changement

1. Pendant la reconstruction, partir de `merge/clean_mcp` avec une branche `feat/<sujet>` et ouvrir une
   PR **en brouillon** vers `merge/clean_mcp`.
2. S'en tenir à une fonctionnalité, avec ses tests et sa documentation, en anglais et en français.
3. Ajouter une ligne à [CHANGELOG.md](CHANGELOG.md) quand un utilisateur verrait la différence.
4. Pour ajouter un outil, suivre la [recette d'AGENTS.md](AGENTS.md#add-a-tool).
5. Après un changement dans `contract/` ou de version, lancer `npm run gen` et commiter ce qu'il écrit. Quand le site change
   ce que ses adresses acceptent, commencer par `npm run copy:urls -- <son fichier>` : ne jamais modifier
   `contract/studio-urls.json`, voir [tools/](tools/README.md).
6. Lancer `npm run check`. Dans la PR, dire ce qui change, ce qui a été testé et ce qui ne l'a pas été.

Pousser directement sur `main`, forcer un push ou sauter un hook n'est pas accepté.

## Ce dépôt est public

Aucune information interne, aucune donnée personnelle, aucun secret, dans les fichiers comme dans les
messages de commit et les PR. Un commit porte une adresse e-mail : régler d'abord `git config user.email`
sur son adresse `noreply` de GitHub. Les contrôles sont des listes d'autorisation : si l'un d'eux refuse une
adresse ou un fichier légitime, l'ajouter à [tools/public-allow.json](tools/public-allow.json) et
expliquer pourquoi dans la PR.

Un secret trouvé dans le dépôt ne se signale pas dans une issue : elle l'indiquerait à tout le monde.
Contacter GripForge par [gripforge.ai](https://gripforge.ai).

## Publier

Seul un mainteneur pose un tag de version et publie. Ni un push ni un tag ne publie quoi que ce soit.

1. Une PR prépare la version : son numéro dans les paquets, ses outils stables dans
   [contract/released.json](contract/README.md), puis `npm run gen`, qui recopie le numéro dans `server.json`.
2. Une fois la PR dans `main`, un mainteneur pose le tag, `v1.2.3`, sur `main`. `npm run zip -- --tag v1.2.3`
   construit alors le ZIP de cette version. La commande s'arrête si le tag, le paquet et `server.json` ne portent pas
   la même version, si le contrat n'est pas valide ou ne l'enregistre pas, si un outil est encore attendu, ou si un outil mène à une page qu'aucun serveur n'ouvre encore (`availability: planned` dans
   [contract/studios.json](contract/README.md)).
3. npm et le registre MCP sont une décision à part : un mainteneur lance à la main le
   [workflow de publication](.github/workflows/README.md), sur ce tag. Il applique les mêmes contrôles, plus ce que
   npm demande. Le paquet est marqué `private` pour l'instant : npm le refuserait. Le ZIP n'en dépend pas.
