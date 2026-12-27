# Importer et exporter les animations et textures d'un modèle 3D

[Recettes](README.md)

[English version](../en/elements.md)

Généré depuis le contrat par `npm run gen` : [ne pas modifier](../README.md). Un agent lit cette page avec `doc_get` : son `doc_id` est `mcp/guides/elements`.

Lire ce que contient un modèle 3D, exporter des clips ou un matériau, y ajouter une animation ou une texture.

> **Prévu.** Pas encore disponible : `clip_add`, `clip_extract`, `element_list`, `material_extract`, `material_update`. Une étape qui en appelle un ne se fait qu'une fois l'outil dans votre liste.

Un modèle 3D porte ses éléments dans son fichier GLB principal : clips, squelette et os, matériaux et leurs cartes, niveaux de LOD, prise d'arme, formes de visage. `element_list` les lit. Exporter un élément fait un nouvel asset et laisse le modèle tel quel. En mettre un fait une nouvelle version du modèle, qui ne devient pas la courante.

## Étapes

1. Lire ce que contient le modèle. Tous les noms utilisés ensuite viennent de cette réponse : ne jamais deviner le nom d'un clip ou d'un matériau. Un matériau sans nom, ou qui porte le nom d'un autre, se donne par son `index`, dans `material_index`.

   ```json
   {
     "tool": "element_list",
     "arguments": {
       "asset_id": "$fixture.asset"
     }
   }
   ```

2. Exporter des clips : ensemble ils deviennent un nouvel asset d'animation, avec les os, les mouvements et les expressions du visage, sans le modèle.

   ```json
   {
     "tool": "clip_extract",
     "arguments": {
       "asset_id": "$fixture.asset",
       "clips": [
         "walk",
         "run"
       ],
       "name": "Knight walk and run"
     }
   }
   ```

3. Exporter un matériau : un nouvel asset de texture, ses cartes en fichiers. Avec `map`, cette image seule.

   ```json
   {
     "tool": "material_extract",
     "arguments": {
       "asset_id": "$fixture.asset",
       "material": "$fixture.material"
     }
   }
   ```

4. Chaque export rend un travail de type import. Le lire, puis enregistrer les fichiers du nouvel asset avec `asset_download` : voir `mcp/guides/export`. Le nouvel asset a les licences du modèle.

   ```json
   {
     "tool": "job_get",
     "arguments": {
       "job_id": "$fixture.job"
     }
   }
   ```

5. Importer une animation dans le modèle. L'animation doit d'abord être un asset de l'utilisateur : un fichier de l'ordinateur passe par `mcp/guides/import`, un asset de la communauté par `asset_add`. `clips` choisit certains de ses clips ; absent, tous.

   ```json
   {
     "tool": "clip_add",
     "arguments": {
       "asset_id": "$fixture.asset",
       "from_asset_id": "$fixture.animation",
       "same_name": "keep_both"
     }
   }
   ```

6. Poser une texture sur un matériau, depuis un asset de texture de l'utilisateur. `maps` ne remplace que ces cartes ; `replace` change tout le matériau.

   ```json
   {
     "tool": "material_update",
     "arguments": {
       "asset_id": "$fixture.asset",
       "material": "$fixture.material",
       "from_asset_id": "$fixture.texture",
       "maps": [
         "color"
       ]
     }
   }
   ```

7. Les deux rendent un travail. Ses avertissements disent ce que le modèle ne peut pas jouer : les dire à l'utilisateur. Le résultat est une nouvelle version : la montrer, et ne la rendre courante que si l'utilisateur l'accepte, voir `mcp/guides/versions`.

   ```json
   {
     "tool": "job_get",
     "arguments": {
       "job_id": "$fixture.job"
     }
   }
   ```

`$fixture.…` remplace une valeur lue dans une réponse d'avant, comme un identifiant, ou donnée par l'utilisateur : jamais une valeur à deviner.

## Os et clips

Les os suivent une seule norme de noms, celle de GripForge, posée quand un modèle ou une animation est importé ou généré ; une créature sur mesure garde les siens. `clip_add` associe les os par leur nom et n'en renomme ni n'en traduit aucun. Les os ou formes de visage manquants viennent en avertissements et n'arrêtent rien. Seul un modèle sans squelette ni formes de visage (`asset.not_rigged`), ou des clips dont rien n'est sur le modèle (`asset.clips_incompatible`), est refusé : un squelette se fait par un traitement, voir `mcp/guides/rig`.

## Textures

`maps` prend `color`, `normal`, `orm` (occlusion, rugosité, métal) et `emissive`. Sans `replace`, le matériau garde ses autres cartes. `repeat` et `turn` n'agissent que sur une texture qui se répète. Un matériau sans UV répond `asset.material_no_uv`. Le modèle ne reçoit pas de lui-même les licences de ce qu'on y met : avant d'être publié il doit les avoir.

## Squelette, LOD, prise, visage

Ils sont faits par des traitements de `generator_list` et lus par `element_list`. Ils voyagent avec le modèle : exporter le modèle les exporte, voir `mcp/guides/export`. Pour peindre une carte à la main, ou caler une animation à l'œil : `mcp/guides/studio`.
