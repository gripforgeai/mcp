# Créer un jeu en local

[Recettes](README.md)

[English version](../en/game.md)

Généré depuis le contrat par `npm run gen` : [ne pas modifier](../README.md). Un agent lit cette page avec `doc_get` : son `doc_id` est `mcp/guides/game`.

Installer le SDK, puis créer le projet de base d'un jeu, le vérifier et le jouer sur ce poste.

Le SDK contient ce qu'il faut pour faire un jeu sur ce poste : les kits, les templates à lire, le compilateur qui vérifie, et le lecteur pour le navigateur. Cette recette demande le programme local : le serveur hébergé seul n'a aucun de ces outils. Aucune clé n'est nécessaire, et rien n'est envoyé. Le SDK n'existe aujourd'hui que pour Linux x64 : quand `supported` est faux, le dire et s'arrêter.

## Étapes

1. Voir ce qui est installé et ce qui peut l'être. Si une version est installée, aller à l'étape 3, sauf si l'utilisateur en veut une autre.

   ```json
   {
     "tool": "sdk_list",
     "arguments": {}
   }
   ```

2. Quand l'utilisateur demande le SDK, lui dire la taille et le dossier, puis installer la version courante : sa demande suffit, ne pas demander quelle version. Tant que `status` vaut `downloading`, dire où cela en est et rappeler après `poll_after_s` secondes.

   ```json
   {
     "tool": "sdk_download",
     "arguments": {}
   }
   ```

3. Créer le projet de base dans un nouveau dossier, choisi avec l'utilisateur : il écrit `project.gripforge`, commenté. Un projet déjà là n'est jamais remplacé.

   ```json
   {
     "tool": "sdk_run",
     "arguments": {
       "command": "new",
       "project": "/projects/castle"
     }
   }
   ```

4. Avant de le modifier, lire la documentation livrée avec cette version : lister le dossier `docs/` de son `path`, donné par `sdk_list`, et commencer par la page qui dit comment écrire un jeu. Une page en anglais finit par `.en.md`. Les templates et les kits de cette version sont listés ici. Un template se lit, il ne se copie pas.

   ```json
   {
     "tool": "sdk_run",
     "arguments": {
       "command": "list"
     }
   }
   ```

5. Vérifier après chaque changement. Une longue réponse est coupée : un avertissement nomme le fichier où elle est entière. Quand `ok` est faux et qu'il y a un `report`, chaque entrée de `report.issues` dit ce qui ne va pas et souvent comment le corriger : corriger, puis revérifier.

   ```json
   {
     "tool": "sdk_run",
     "arguments": {
       "command": "check",
       "project": "/projects/castle"
     }
   }
   ```

6. Le jouer : donner à l'utilisateur l'`url` du résultat. La page lit le projet en direct : après un changement, la recharger. Une adresse qui répond ne prouve pas que le jeu se joue bien : demander à l'utilisateur ce qu'il voit.

   ```json
   {
     "tool": "sdk_run",
     "arguments": {
       "command": "demo",
       "project": "/projects/castle"
     }
   }
   ```

7. L'arrêter quand l'utilisateur a fini. Il s'arrête aussi avec ce programme.

   ```json
   {
     "tool": "sdk_run",
     "arguments": {
       "command": "stop",
       "project": "/projects/castle"
     }
   }
   ```

## Versions

Les versions s'installent côte à côte, chacune dans son dossier. Un projet garde celle avec laquelle il a d'abord servi, sur ce poste ; pour l'en changer, donner `version` une fois à `sdk_run`, puis le vérifier. Rien ne se met à jour tout seul : quand `sdk_list` montre une version courante plus récente, le dire, et laisser l'utilisateur décider. Pour retirer une version, l'utilisateur supprime son dossier.

## Les assets du jeu

Pour mettre un asset de GripForge dans le dossier du jeu : `mcp/guides/export`. En faire un : `mcp/guides/generate`. Les deux demandent une clé.

## Ce qu'elle ne fait pas

`check` lit le format, les kits et leurs réglages ; une règle du jeu fausse ne se voit qu'en jouant. Le jeu n'est servi que sur ce poste : il n'est pas publié, et personne d'autre ne peut ouvrir son adresse.
