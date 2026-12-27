# Ajouter un squelette à un modèle, puis l'animer

[Recettes](README.md)

[English version](../en/rig.md)

Généré depuis le contrat par `npm run gen` : [ne pas modifier](../README.md). Un agent lit cette page avec `doc_get` : son `doc_id` est `mcp/guides/rig`.

Vérifier le type du modèle, lancer le traitement du squelette, accepter la version, puis faire une animation.

> Pas encore disponibles, et seulement nommés dans cette page : `clip_add`. Aucune étape ne les appelle.

Un squelette se fait par le traitement `model3d.autorig`, pas à la main dans un studio. Le type de l'asset décide s'il peut partir : il prend les types `humanoid`, `mob` et `creature`. Une animation se fait par `animation.generate`, en nouvel asset.

## Étapes

1. Trouver le modèle et lire son `kind`.

   ```json
   {
     "tool": "asset_get",
     "arguments": {
       "asset_id": "$fixture.asset"
     }
   }
   ```

2. Si le type n'est pas de ceux que le traitement prend, demander à l'utilisateur ce qu'est le modèle, puis le poser. Ne jamais le choisir à sa place.

   ```json
   {
     "tool": "asset_update",
     "arguments": {
       "asset_id": "$fixture.asset",
       "kind": "humanoid"
     }
   }
   ```

3. Lire les paramètres exacts du traitement.

   ```json
   {
     "tool": "generator_get",
     "arguments": {
       "generator": "model3d.autorig"
     }
   }
   ```

4. Lancer. Avec un `job` dans la réponse, c'est parti. Avec `confirmation`, rien n'est parti : dire ce coût à l'utilisateur et attendre un oui clair.

   ```json
   {
     "tool": "generation_start",
     "arguments": {
       "generator": "model3d.autorig",
       "params": "$fixture.params",
       "idempotency_key": "knight-rig-1"
     }
   }
   ```

5. **Seulement après un oui clair de l'utilisateur, pour cette action précise.** Seulement dans ce second cas : le même appel avec le `confirm` de la réponse.

   ```json
   {
     "tool": "generation_start",
     "arguments": {
       "generator": "model3d.autorig",
       "params": "$fixture.params",
       "confirm": "$fixture.confirm",
       "idempotency_key": "knight-rig-1"
     }
   }
   ```

6. Lire le travail. Le modèle avec squelette est une nouvelle version, qui n'est pas la courante : la lire par son numéro.

   ```json
   {
     "tool": "job_get",
     "arguments": {
       "job_id": "$fixture.job"
     }
   }
   ```

7. **Seulement après un oui clair de l'utilisateur, pour cette action précise.** La montrer à l'utilisateur, avec `studio_open` s'il veut regarder les os. Ne la rendre courante que s'il l'accepte.

   ```json
   {
     "tool": "asset_update",
     "arguments": {
       "asset_id": "$fixture.asset",
       "current_version": 2
     }
   }
   ```

8. Pour un mouvement, lire les paramètres de `animation.generate`, puis lancer de la même façon : c'est un nouveau lancement, avec un nouveau oui quand il a un coût à confirmer. Il fait un nouvel asset d'animation.

   ```json
   {
     "tool": "generator_get",
     "arguments": {
       "generator": "animation.generate"
     }
   }
   ```

9. Mettre l'animation sur le modèle : `clip_add` s'il est dans votre liste, voir `mcp/guides/elements`. Sinon l'utilisateur le fait à la main : `studio_open` avec l'onglet `animation`, qui prend un modèle avec squelette et sa dernière version.

`$fixture.…` remplace une valeur lue dans une réponse d'avant, comme un identifiant, ou donnée par l'utilisateur : jamais une valeur à deviner.

## Taille réelle et sens

`model3d.etalon` donne à un modèle sa hauteur réelle et le remet dans le bon sens, sans studio : c'est un traitement, pas un onglet. Le lancer par les mêmes étapes.

## Visage et prise d'arme

Ce sont aussi des traitements de `generator_list`. L'onglet visage du studio prend un personnage : un asset de type `humanoid`, ou avec l'étiquette `character`.
