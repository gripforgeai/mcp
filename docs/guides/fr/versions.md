# Travailler avec les versions d'un asset

[Recettes](README.md)

[English version](../en/versions.md)

Généré depuis le contrat par `npm run gen` : [ne pas modifier](../README.md). Un agent lit cette page avec `doc_get` : son `doc_id` est `mcp/guides/versions`.

Lire une version, la rendre courante si l'utilisateur l'accepte, la noter, supprimer les anciennes en deux temps.

> **Prévu.** Pas encore disponible : `asset_delete`. Une étape qui en appelle un ne se fait qu'une fois l'outil dans votre liste.

Un traitement, un import ou une session de studio ajoute une version à un asset. Cette version ne devient jamais la courante d'elle-même : l'utilisateur décide. D'ici là, `asset_get` et `asset_download` rendent encore la courante, sauf si on leur donne le numéro de la nouvelle.

## Étapes

1. Lister les versions : `versions` donne les dernières d'abord, chacune avec `version`, `version_id`, `status`, `is_current`, `is_published`, `notes` et `used_by`.

   ```json
   {
     "tool": "asset_get",
     "arguments": {
       "asset_id": "$fixture.asset"
     }
   }
   ```

2. Lire la nouvelle version par son numéro, lu dans le travail qui l'a faite ou dans cette liste : `files` sont alors ceux de cette version. Une réponse peut porter l'avertissement `asset.version_not_current` : il dit la même chose, et ne bloque rien.

   ```json
   {
     "tool": "asset_get",
     "arguments": {
       "asset_id": "$fixture.asset",
       "version": 3
     }
   }
   ```

3. **Seulement après un oui clair de l'utilisateur, pour cette action précise.** La montrer à l'utilisateur, puis demander si elle remplace la courante. Ne la rendre courante que s'il accepte. Elle doit être `ready`.

   ```json
   {
     "tool": "asset_update",
     "arguments": {
       "asset_id": "$fixture.asset",
       "current_version": 3
     }
   }
   ```

4. Écrire ce qu'une version change dans sa note.

   ```json
   {
     "tool": "asset_update",
     "arguments": {
       "asset_id": "$fixture.asset",
       "notes": "Shorter blade",
       "notes_version": 3
     }
   }
   ```

5. Avant le traitement suivant : il part de la dernière version prête, même refusée par l'utilisateur. Pour partir d'une autre, donner son `version_id` comme `versionId` dans les `params` de `generation_start`, ou prévenir d'abord l'utilisateur.

6. Supprimer d'anciennes versions, premier temps : sans `confirm`, rien n'est supprimé. La réponse liste ce qui partirait (`removed`), ce qui reste et pourquoi (`kept`), ce qui ne sera plus possible (`lost`) et la place libérée.

   ```json
   {
     "tool": "asset_delete",
     "arguments": {
       "asset_id": "$fixture.asset",
       "target": "old_versions",
       "keep_last": 2
     }
   }
   ```

7. **Seulement après un oui clair de l'utilisateur, pour cette action précise.** Montrer cette liste à l'utilisateur. Puis rappeler avec les mêmes arguments et le `confirm` de cette réponse. Si quelque chose a changé depuis, rien n'est supprimé et la réponse le dit.

   ```json
   {
     "tool": "asset_delete",
     "arguments": {
       "asset_id": "$fixture.asset",
       "target": "old_versions",
       "keep_last": 2,
       "confirm": "$fixture.confirm"
     }
   }
   ```

`$fixture.…` remplace une valeur lue dans une réponse d'avant, comme un identifiant, ou donnée par l'utilisateur : jamais une valeur à deviner.

## Ce qui peut être supprimé

| `target` | Ce qu'il supprime |
| --- | --- |
| `version` | Une version, par son numéro |
| `old_versions` | Plusieurs : toutes sauf les `keep_last` dernières, ou celles dont le numéro est plus petit que `before` |
| `original` | Seulement le fichier d'origine d'une version : la version reste |
| `asset` | Rien : la réponse donne le lien du site, où l'utilisateur supprime un asset entier |

La version courante, une version publiée, une version qu'un pack ou un HUD utilise et une version en cours de traitement ne sont jamais supprimées : elles reviennent dans `kept`. La clé doit avoir la portée `delete`, qu'une clé n'a que si son propriétaire l'a cochée : sans elle la réponse est `auth.scope`, et les clés se gèrent sur le site, par l'utilisateur.
