# Exporter les fichiers d'un asset

[Recettes](README.md)

[English version](../en/export.md)

Généré depuis le contrat par `npm run gen` : [ne pas modifier](../README.md). Un agent lit cette page avec `doc_get` : son `doc_id` est `mcp/guides/export`.

Enregistrer les fichiers d'une version ou obtenir leurs adresses ; textures allégées ; éléments d'un pack.

Sortir les fichiers d'un asset de GripForge. Avec le programme local, `asset_download` les enregistre dans un dossier de l'ordinateur et vérifie chacun. Connecté au seul serveur hébergé, `asset_get` donne une adresse temporaire par fichier.

## Étapes

1. Trouver l'asset.

   ```json
   {
     "tool": "asset_search",
     "arguments": {
       "query": "stone well"
     }
   }
   ```

2. Lister ses fichiers : ceux de la version courante, ou de `version`. Chacun a un `role` : `main` est l'asset lui-même, `compiled` un HUD tel que le jeu le prend, les autres sont l'original, les aperçus, les textures, les LOD. Une version qu'un traitement vient de faire n'est pas la courante : donner son numéro.

   ```json
   {
     "tool": "asset_get",
     "arguments": {
       "asset_id": "$fixture.asset"
     }
   }
   ```

3. Les enregistrer dans un dossier qui existe. `roles` ne garde que certains fichiers ; absent, tous. Un fichier déjà présent n'est jamais remplacé : `overwrite` seulement avec l'accord de l'utilisateur.

   ```json
   {
     "tool": "asset_download",
     "arguments": {
       "asset_id": "$fixture.asset",
       "folder": "/projects/castle/assets",
       "roles": [
         "main"
       ]
     }
   }
   ```

4. Pour un modèle aux textures allégées (KTX2), demander la copie compressée. Les textures d'un modèle sont gardées non compressées, ce que rend `normal`. Tant que la copie se prépare, la réponse le dit : faire ce que dit `how_to_fix`, rien n'est à relancer.

   ```json
   {
     "tool": "asset_download",
     "arguments": {
       "asset_id": "$fixture.asset",
       "folder": "/projects/castle/assets",
       "roles": [
         "main"
       ],
       "textures": "compressed"
     }
   }
   ```

5. Sans le programme local : demander des adresses. Chaque `url` marche jusqu'à `url_expires_at` ; ne lui envoyer aucune clé. Chaque adresse compte comme un téléchargement : choisir avec `roles`.

   ```json
   {
     "tool": "asset_get",
     "arguments": {
       "asset_id": "$fixture.asset",
       "download_urls": true,
       "roles": [
         "main"
       ]
     }
   }
   ```

`$fixture.…` remplace une valeur lue dans une réponse d'avant, comme un identifiant, ou donnée par l'utilisateur : jamais une valeur à deviner.

## Un pack

`asset_get` sur un pack liste `pack_items` : chaque élément avec son asset, la version que le pack montre et ses licences. Exporter les éléments un par un, chacun avec son `asset_id` et cette `version`. Un élément d'un autre espace n'a pas d'`asset_id` : donner son `community_id` seul, sans `version`, car il désigne déjà une version.

## Un asset publié

`asset_search` avec `scope: "community"` trouve les assets publiés. `asset_get` et `asset_download` en lisent un avec `community_id`. Dire ses licences à l'utilisateur avant qu'il n'entre dans un jeu. Pour le modifier, le copier d'abord avec `asset_add`.

## Seulement une partie d'un modèle

Les clips, les matériaux, le squelette et les niveaux de LOD d'un modèle 3D sont dans son fichier GLB principal : ils viennent avec lui. Pour exporter une animation ou un matériau seul : `mcp/guides/elements`.
