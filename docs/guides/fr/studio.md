# Laisser l'utilisateur retoucher un asset dans un studio

[Recettes](README.md)

[English version](../en/studio.md)

Généré depuis le contrat par `npm run gen` : [ne pas modifier](../README.md). Un agent lit cette page avec `doc_get` : son `doc_id` est `mcp/guides/studio`.

Ouvrir le studio d'un asset sur le bon onglet, donner le lien, puis lire ce que l'utilisateur a enregistré.

Certains changements se font à la main, par l'utilisateur. `studio_open` ouvre le studio d'un asset, sur un onglet, avec la vue et les réglages déjà en place. Il ne retouche jamais rien de lui-même. Un squelette, une taille réelle ou des niveaux de LOD ne se font pas à la main : ce sont des traitements, voir `mcp/guides/generate`. Sans écran du côté de l'utilisateur, utiliser aussi les traitements.

## Étapes

1. Trouver les onglets et les réglages que prend le studio de cet asset : la recherche rend une page par studio.

   ```json
   {
     "tool": "doc_search",
     "arguments": {
       "query": "studio settings"
     }
   }
   ```

2. Lire la page de ce studio. Une valeur hors de ses listes est refusée.

   ```json
   {
     "tool": "doc_get",
     "arguments": {
       "doc_id": "$fixture.studioSettings"
     }
   }
   ```

3. Ouvrir le studio. `tab` est l'onglet montré en premier, `settings` la vue et les réglages en place. Cet appel n'enregistre rien.

   ```json
   {
     "tool": "studio_open",
     "arguments": {
       "asset_id": "$fixture.asset",
       "tab": "texture",
       "settings": {
         "light": "sunset"
       }
     }
   }
   ```

4. Sauf si `opened` vaut `window`, donner `url` à l'utilisateur : elle marche jusqu'à `expires_at`. Lui dire, dans la conversation, quoi y faire.

5. Quand la réponse porte un travail, le lire après `poll_after_s` secondes ou dès que l'utilisateur reparle. `waiting_user` : l'utilisateur est encore dans le studio, attendre. `succeeded` : il dit ce qui a été enregistré. `cancelled` : rien n'a été enregistré.

   ```json
   {
     "tool": "job_get",
     "arguments": {
       "job_id": "$fixture.job"
     }
   }
   ```

6. Certains onglets s'ouvrent sans connexion, avec un travail. Sans travail, le studio s'est ouvert dans la page normale du site, comme pour un HUD quand aucun `tab` n'est donné : regarder l'asset ensuite, avec `asset_get`. Ce que l'utilisateur a enregistré est une nouvelle version, qui n'est pas la courante : voir `mcp/guides/versions`.

   ```json
   {
     "tool": "asset_get",
     "arguments": {
       "asset_id": "$fixture.asset"
     }
   }
   ```

`$fixture.…` remplace une valeur lue dans une réponse d'avant, comme un identifiant, ou donnée par l'utilisateur : jamais une valeur à deviner.

## Onglets qui demandent quelque chose

- `face` : un personnage, un asset de type `humanoid` ou avec l'étiquette `character`.
- `animation` : un modèle avec squelette.
- `dressing` et `edit` n'ouvrent que la dernière version : une autre `version` est refusée.
- `place` ne retouche rien : l'utilisateur montre un endroit, voir `mcp/guides/place`.
- `preview` ne retouche rien : l'utilisateur regarde un modèle et joue ses mouvements.
- Un asset qui est une animation a son propre studio, avec un seul onglet, `edit`.

## Un effet visuel

- Créer : `generation_start` avec `vfx.generate` fabrique un nouvel asset depuis une phrase, comme dans `mcp/guides/generate`. `generation_open` ouvre seulement sa page : donner à l'utilisateur la phrase à y écrire.
- Retoucher à la main : `studio_open` sur l'onglet `editor`, l'effet et ses réglages, ou `source`, ses fichiers. Les deux s'ouvrent seuls, avec un travail.
- Retoucher par une phrase : `generation_start` avec `vfx.edit`. Il ajoute une version. Le réglage `request` du studio ouvre seulement la page normale, et l'utilisateur y écrit la phrase.
- Enregistrer : l'utilisateur enregistre dans le studio, qui ajoute une version. Le travail passe alors à `succeeded` : la nouvelle version existe, réglages compris. Un enregistrement refusé ne crée rien, et le studio reste ouvert. Le fichier de la version est préparé ensuite, ce qui peut encore échouer : `asset_get` donne son `status`. Attendre `ready` avant de l'exporter ou d'en faire la courante ; `failed` vient avec son `error`.
