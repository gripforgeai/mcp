# Importer un fichier

[Recettes](README.md)

[English version](../en/import.md)

Généré depuis le contrat par `npm run gen` : [ne pas modifier](../README.md). Un agent lit cette page avec `doc_get` : son `doc_id` est `mcp/guides/import`.

Analyser les fichiers, demander d'où ils viennent, puis les importer en nouvel asset ou en nouvelle version.

Faire entrer des fichiers de l'utilisateur dans GripForge : un nouvel asset, ou une nouvelle version d'un asset. Avec le programme local, `asset_upload` envoie des fichiers de l'ordinateur. Connecté au seul serveur hébergé, utiliser `upload_start` puis `upload_finish` : voir la section plus bas. Les deux prennent les mêmes arguments.

## Étapes

1. Regarder d'abord les fichiers, avec `analyze`. Rien n'est importé : la réponse est un travail de type import.

   ```json
   {
     "tool": "asset_upload",
     "arguments": {
       "file_path": "/projects/castle/well.glb",
       "analyze": true
     }
   }
   ```

2. Lire le travail après `poll_after_s` secondes. Une fois `succeeded`, `result.values` porte les conseils de l'analyse : ce que sont les fichiers, ce qui serait converti, ce qui manque.

   ```json
   {
     "tool": "job_get",
     "arguments": {
       "job_id": "$fixture.analysis"
     }
   }
   ```

3. Demander à l'utilisateur ce que l'analyse ne peut pas savoir : le nom, la catégorie, d'où vient le fichier (auteur, licence reçue, fait par une IA ou non), et les licences du nouvel asset. Ne jamais deviner une origine ni une licence : une analyse peut en suggérer une, l'utilisateur décide. `doc_search` avec « étiquettes d'asset » trouve les catégories, les types principaux et les codes de licence. Avec une carte normale, demander sa convention pour `normal_format`.

4. Importer : les mêmes fichiers, sans `analyze`, avec `analysis_id` pour que rien ne soit envoyé ni mesuré deux fois. Ajouter `origin` et `licenses` exactement comme l'utilisateur les a donnés : aucun n'est écrit dans cet exemple, pour qu'aucun ne soit recopié. Sans `licenses`, l'asset reçoit `gripforge-only` : l'asset peut être publié plus tard. C'est la licence `private-only` qui l'interdit.

   ```json
   {
     "tool": "asset_upload",
     "arguments": {
       "file_path": "/projects/castle/well.glb",
       "category": "3d",
       "name": "Stone well",
       "analysis_id": "$fixture.analysis"
     }
   }
   ```

5. Lire le travail jusqu'à sa fin. `succeeded` : `result.assets` nomme l'asset et sa version. `failed` : lire `error` et faire ce que dit `how_to_fix` ; ne jamais relancer de soi-même.

   ```json
   {
     "tool": "job_get",
     "arguments": {
       "job_id": "$fixture.job"
     }
   }
   ```

6. Une nouvelle version d'un asset qui existe : donner `asset_id` à la place de `category` et `name`. La version ne devient pas la courante : voir `mcp/guides/versions`.

   ```json
   {
     "tool": "asset_upload",
     "arguments": {
       "file_path": "/projects/castle/well.glb",
       "asset_id": "$fixture.asset",
       "notes": "Lighter roof"
     }
   }
   ```

`$fixture.…` remplace une valeur lue dans une réponse d'avant, comme un identifiant, ou donnée par l'utilisateur : jamais une valeur à deviner.

## Plusieurs fichiers pour un asset

`file_path` est le fichier principal : le modèle, la couleur d'une texture, la face `px` d'un ciel, ou un ZIP. `files` ajoute les autres, chacun avec `as` : une carte de texture (`color`, `normal`, `roughness`, `orm`…), une face de ciel (`px`, `nx`, `py`, `ny`, `pz`, `nz`), ou `blend`, la source Blender d'un modèle. Dans un ZIP de cartes, chaque carte est nommée par son `path` dans l'archive.

Un effet visuel, catégorie `vfx`, est un GLB : l'envoyer, ou un ZIP qui le contient, ou un fichier Blender ou FBX, qui est converti. Un fichier JSON est refusé.

Les fichiers d'un appel deviennent un seul asset, jamais plusieurs : un import par asset.

## Sans le programme local

1. `upload_start` pour chaque fichier, avec `file_name`, `content_type` et `size_bytes` : il rend les adresses de ses parts.
2. Envoyer les octets de chaque part à son adresse par PUT, sans aucune clé.
3. `upload_finish` avec l'`upload_id` du fichier principal, et les mêmes arguments que plus haut : `analyze`, puis `analysis_id`, `origin`, `licenses`. Il rend le même travail.

Après une coupure, ou une fois les adresses expirées, `upload_start` avec `upload_id` seul rend les parts qui manquent, avec de nouvelles adresses. Un envoi vit 24 heures.

## Après l'import

- `job_list` ne liste un import à coup sûr que pendant la conversion de son fichier et peu après : ensuite, retrouver l'asset avec `asset_search`.
- Un import ne publie rien. Pour partager l'asset avec la communauté : `mcp/guides/publish`.
- Une image pour la page d'un asset n'est pas un import : `media_upload`, ou `asset_update` avec `media`.
- Une animation ou une texture à mettre dans un modèle 3D : `mcp/guides/elements`.
