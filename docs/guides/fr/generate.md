# Générer un asset

[Recettes](README.md)

[English version](../en/generate.md)

Généré depuis le contrat par `npm run gen` : [ne pas modifier](../README.md). Un agent lit cette page avec `doc_get` : son `doc_id` est `mcp/guides/generate`.

Choisir un générateur, lire ses paramètres, le lancer ; confirmer un coût si l'usage de la semaine ne paie pas.

Un générateur fait un nouvel asset, un traitement fait une nouvelle version d'un asset : les deux se lancent par `generation_start`. Il n'y a aucun devis à demander. Tant que l'usage de la semaine de l'abonnement paie, cela part tout de suite. Si des crédits ou une création incluse paieraient, rien ne part : la réponse annonce le coût, et le même appel avec `confirm` lance après un oui clair de l'utilisateur.

## Étapes

1. Trouver le générateur : lire toutes les pages. Avec `asset_id`, seulement ce qui s'applique à cet asset et à son type. Avant de dire qu'une chose est impossible, lire cette liste.

   ```json
   {
     "tool": "generator_list",
     "arguments": {}
   }
   ```

2. Lire ses paramètres exacts. Ne jamais en deviner un : les noms, les valeurs et les règles entre eux sont dans cette réponse.

   ```json
   {
     "tool": "generator_get",
     "arguments": {
       "generator": "image.generate"
     }
   }
   ```

3. Lancer. `idempotency_key` est une chaîne unique quelconque : la même clé rend le même travail, jamais débité deux fois. Si la réponse porte un `job`, c'est parti : ne rien demander, passer au travail.

   ```json
   {
     "tool": "generation_start",
     "arguments": {
       "generator": "image.generate",
       "params": "$fixture.params",
       "idempotency_key": "well-concept-1"
     }
   }
   ```

4. Si la réponse porte `confirmation` à la place, rien n'est parti. Dire ce coût à l'utilisateur avec ses mots : « N crédits » si des crédits paient, ou « 1 modèle, reste 4 sur 5 » si une création incluse paie. Attendre un oui clair à ce coût.

5. **Seulement après un oui clair de l'utilisateur, pour cette action précise.** Rappeler avec les mêmes arguments, la même `idempotency_key`, et le `confirm` de cette réponse. Un oui vaut pour un lancement, pendant une heure : ensuite, le coût est annoncé de nouveau.

   ```json
   {
     "tool": "generation_start",
     "arguments": {
       "generator": "image.generate",
       "params": "$fixture.params",
       "confirm": "$fixture.confirm",
       "idempotency_key": "well-concept-1"
     }
   }
   ```

6. Lire le travail après `poll_after_s` secondes, pas avant. `succeeded` : `result.assets` nomme ce qui a été fait. `failed` : lire `error` ; ne jamais relancer de soi-même ce qui a pu être débité ou fait.

   ```json
   {
     "tool": "job_get",
     "arguments": {
       "job_id": "$fixture.job"
     }
   }
   ```

`$fixture.…` remplace une valeur lue dans une réponse d'avant, comme un identifiant, ou donnée par l'utilisateur : jamais une valeur à deviner.

## Un modèle 3D depuis un texte

1. `image.generate` dessine des images depuis le texte. Les lire dans `result.assets` de son travail : elles sont rangées dans les assets de l'utilisateur, en concepts de modèle 3D.
2. L'utilisateur en choisit une.
3. `model3d.generate` fait le modèle depuis cette image.

Chaque lancement suit les étapes plus haut : un nouveau lancement, et un nouveau oui quand il a un coût à confirmer.

Une image de `result.assets` avec `proposal: true`, comme celles de `hud.concept`, n'est pas encore gardée : une fois choisie par l'utilisateur, `asset_update` avec `keep` et `tags`, au moins une qui dit son usage, la garde. `asset_search` avec `proposals: true` retrouve ces images, et elles seules.

## Traitements sur un asset

Squelette, taille réelle et sens, LOD, finition, prise d'arme, visage, retouche par une phrase, cartes d'une texture : chacun est un générateur de `generator_list` qui prend un asset. Il ajoute une version, qui ne devient pas la courante : voir `mcp/guides/versions`. Le traitement suivant part de la dernière version prête sauf si `params` porte un `versionId`. Un squelette puis une animation : `mcp/guides/rig`. Un effet visuel : `mcp/guides/studio`.

## Avertissements et refus

- `credits.quota_near` : rien n'est bloqué. Dire à l'utilisateur la part de l'usage de la semaine qui est consommée, en pourcentage, jamais en nombre de crédits.
- `credits.cannot_pay` : rien n'a été lancé. Donner à l'utilisateur le message et son lien ; un agent n'achète jamais.
- Ce qui paie, et dans quel ordre : `mcp/guides/credits`.

## Laisser l'utilisateur lancer

`generation_open` ouvre la page du site qui crée, avec ses réglages déjà choisis. Rien n'est lancé ni débité : l'utilisateur vérifie, puis lance là-bas. GripForge ne génère aucun son, et ne construit ni ne publie un jeu : le dire, et proposer les assets.
