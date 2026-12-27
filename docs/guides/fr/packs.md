# Ranger des assets en projets et en packs

[Recettes](README.md)

[English version](../en/packs.md)

Généré depuis le contrat par `npm run gen` : [ne pas modifier](../README.md). Un agent lit cette page avec `doc_get` : son `doc_id` est `mcp/guides/packs`.

Lister les projets, y ranger des assets, puis créer ou modifier un pack depuis des assets d'un même projet.

> **Prévu.** Pas encore disponible : `pack_save`, `project_list`, `project_save`. Une étape qui en appelle un ne se fait qu'une fois l'outil dans votre liste.

> Pas encore disponibles, et seulement nommés dans cette page : `project_delete`. Aucune étape ne les appelle.

Un projet est un dossier de « Mes assets » : ce n'est pas un jeu. Un asset est dans un projet ou dans aucun. Un pack est un asset qui contient d'autres assets, tous d'un même projet, et aucun autre pack.

## Étapes

1. Lister les projets.

   ```json
   {
     "tool": "project_list",
     "arguments": {}
   }
   ```

2. En créer un.

   ```json
   {
     "tool": "project_save",
     "arguments": {
       "name": "Castle"
     }
   }
   ```

3. **Seulement après un oui clair de l'utilisateur, pour cette action précise.** Y ranger des assets. `moved` dit où chacun était, pour les remettre. Avant de sortir des assets d'un projet, demander à l'utilisateur : un pack ne peut plus être modifié dès que ses éléments ne sont plus tous dans son projet.

   ```json
   {
     "tool": "project_save",
     "arguments": {
       "project_id": "$fixture.project",
       "asset_ids": [
         "$fixture.asset",
         "$fixture.texture"
       ]
     }
   }
   ```

4. Lister les assets du projet.

   ```json
   {
     "tool": "asset_search",
     "arguments": {
       "project_id": "$fixture.project"
     }
   }
   ```

5. Créer un pack : `items` est tout son contenu, dans l'ordre. Une `version` à `null` suit la dernière version prête de l'élément.

   ```json
   {
     "tool": "pack_save",
     "arguments": {
       "name": "Castle walls",
       "items": [
         {
           "asset_id": "$fixture.asset",
           "version": null
         },
         {
           "asset_id": "$fixture.texture",
           "version": 1
         }
       ]
     }
   }
   ```

6. Pour modifier un pack, le lire d'abord : `pack_items` est son contenu et `pack_version_id` ce que l'appel suivant doit rendre.

   ```json
   {
     "tool": "asset_get",
     "arguments": {
       "asset_id": "$fixture.pack"
     }
   }
   ```

7. Donner toute la nouvelle liste : ce qui est omis quitte le pack. Un pack changé depuis cette lecture est refusé : le relire. La version écrite n'est pas la courante : `asset_update` la rend courante, si l'utilisateur accepte.

   ```json
   {
     "tool": "pack_save",
     "arguments": {
       "pack_id": "$fixture.pack",
       "base_version_id": "$fixture.packVersion",
       "items": [
         {
           "asset_id": "$fixture.asset",
           "version": null
         }
       ]
     }
   }
   ```

`$fixture.…` remplace une valeur lue dans une réponse d'avant, comme un identifiant, ou donnée par l'utilisateur : jamais une valeur à deviner.

## Supprimer un projet

`project_delete` marche en deux temps. Sans `confirm`, rien n'est supprimé : la réponse liste les assets qui quittent le projet et les packs qui ne pourront plus être modifiés. La montrer, obtenir un oui clair de l'utilisateur, puis rappeler avec ce `confirm`. Les assets ne sont jamais supprimés : ils restent, dans aucun projet.

## Packs et communauté

`asset_add` copie un pack de la communauté avec les assets qu'il contient, dans un projet à lui. Publier un pack suit `mcp/guides/publish` : dire à l'utilisateur les éléments que personne d'autre ne verra. Exporter les éléments d'un pack : `mcp/guides/export`.
