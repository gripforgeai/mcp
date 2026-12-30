# Publier un asset dans la communauté

[Recettes](README.md)

[English version](../en/publish.md)

Généré depuis le contrat par `npm run gen` : [ne pas modifier](../README.md). Un agent lit cette page avec `doc_get` : son `doc_id` est `mcp/guides/publish`.

Faire choisir les licences à l'utilisateur, obtenir un oui clair, puis publier ou retirer une version.

Publier montre une version d'un asset à tout le monde : chacun peut la voir et l'ajouter à ses assets, et ces copies restent après un retrait. Ce n'est jamais une étape d'une autre tâche : un import ou une génération ne publie rien.

## Étapes

1. Lire l'asset : ses versions, celle qui est courante, et ses `licenses`.

   ```json
   {
     "tool": "asset_get",
     "arguments": {
       "asset_id": "$fixture.asset"
     }
   }
   ```

2. Demander à l'utilisateur quelle licence il veut pour cet asset, même s'il en a déjà une : `gripforge-only` est posée par défaut, elle ne dit donc rien de son choix, et elle n'empêche pas la publication. Elle laisse chacun utiliser l'asset, seulement dans des projets faits avec GripForge. `private-only` interdit de publier : s'arrêter là. `doc_search` avec « étiquettes d'asset » dit ce que permet chaque licence. Si les licences doivent changer, l'utilisateur choisit les codes et `asset_update` les pose.

3. Dire à l'utilisateur quel asset et quelle version seraient publiés, et sous quelles licences. Pour un fichier importé, lui faire confirmer qu'il a le droit de le partager. Pour un pack, lui dire les éléments que personne d'autre ne verra : ceux dont `published` vaut false dans `pack_items`.

4. **Seulement après un oui clair de l'utilisateur, pour cette action précise.** Publier cette version. La réponse donne l'adresse de sa page dans la communauté.

   ```json
   {
     "tool": "asset_publish",
     "arguments": {
       "asset_id": "$fixture.asset",
       "version": 2,
       "published": true
     }
   }
   ```

5. **Seulement après un oui clair de l'utilisateur, pour cette action précise.** La retirer de la même façon, avec `published: false`. Dire à l'utilisateur que les copies déjà prises restent.

   ```json
   {
     "tool": "asset_publish",
     "arguments": {
       "asset_id": "$fixture.asset",
       "version": 2,
       "published": false
     }
   }
   ```

`$fixture.…` remplace une valeur lue dans une réponse d'avant, comme un identifiant, ou donnée par l'utilisateur : jamais une valeur à deviner.
