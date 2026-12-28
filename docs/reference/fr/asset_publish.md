# asset_publish

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Publier ou retirer un asset**

Publie une version d'un asset à la communauté, où chacun la voit et l'ajoute, ou la retire. Avant, l'utilisateur choisit ses licences ; puis obtenir un oui clair de l'utilisateur pour cet asset et cette version. Fichier importé : faire confirmer le droit de partage. Pack : dire d'abord les éléments que nul autre ne verra. Les copies restent après retrait. Recette : doc_get mcp/guides/publish.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `publish` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Même effet qu'une fois |
| Depuis la version | 1.0.0 |
| Page du site | Fiche d'un asset |
| Besoin auquel il répond | Trouver ou publier un asset HUD. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | oui | Asset de l'espace de cette clé, lu dans asset_search. |
| `version` | `integer` | oui | Version à publier ou à retirer. asset_get les liste. |
| `published` | `boolean` | oui | true : publier. false : retirer. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset` | `object` | oui | L'asset, avec la version publiée ou retirée. |
| `asset.asset_id` | `string` | oui |  |
| `asset.version` | `integer \| null` | non |  |
| `asset.name` | `string` | oui |  |
| `asset.category` | `string` | oui | 3d, texture, sky, hud, animation… |
| `asset.studio_url` | `string \| null` | non |  |
| `asset.proposal` | `boolean` | non | Vrai pour une image générée qui n'est pas encore gardée. |
| `published` | `boolean` | oui |  |
| `community_id` | `string \| null` | oui | Null une fois retirée. |
| `url` | `string \| null` | oui | Page publique. Null une fois retirée. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `asset.not_found` | Cet asset n'existe pas dans l'espace de cette clé. Lire son asset_id avec asset_search, puis rappeler. |
| `asset.version_not_found` | Cette version n'existe pas, ou n'est plus publiée. Lire les versions avec asset_get, ou un community_id actuel avec asset_search. |
| `asset.version_not_ready` | Cette version est encore en préparation, ou sa préparation a échoué. Lire son état avec asset_get, puis utiliser une version prête. |
| `asset.license_private` | Rien n'a été publié : cet asset a la licence private-only, qui l'interdit. Le dire à l'utilisateur. S'il choisit d'autres licences, les poser avec asset_update (licenses), puis publier de nouveau. |
| `asset.license_invalid` | Un code de licence n'existe pas pour cette catégorie : le message liste les codes qu'elle prend, et doc_search « étiquettes d'asset » dit ce que chacun permet. Laisser l'utilisateur choisir parmi eux, puis les poser avec asset_update (licenses), ou à l'import. Après asset_add, clip_extract ou material_extract, rien n'a été créé : le nouvel asset ne peut pas prendre une licence de l'asset dont il vient. Le dire à l'utilisateur. |
| `asset.license_conflict` | Ces licences ne peuvent pas être cumulées : le message nomme les deux. Pour un HUD, ce peut être celles d'un HUD qu'il utilise. Le dire à l'utilisateur, qui choisit d'autres licences (asset_update, licenses) ou remplace le HUD utilisé dans le studio HUD. Après asset_add, clip_extract ou material_extract, rien n'a été créé : ces licences sont celles de l'asset donné et de ce dont il vient. |
| `asset.license_source` | Rien n'a changé : une version contient un contenu pris à d'autres assets, une animation ou une texture par exemple, et l'asset doit porter leurs licences ; le message nomme celles qui manquent. Le dire à l'utilisateur. Si private-only en fait partie, ne pas l'ajouter : l'asset ne peut pas être publié avec ce contenu. Sinon, pour publier : si l'utilisateur est d'accord, les ajouter avec asset_update (licenses), puis publier de nouveau. Une licence qu'exige une version publiée ne se retire pas. |
| `asset.hud_use_unpublished` | Ce HUD en utilise un autre qui n'est pas publié. Avec l'accord de l'utilisateur, publier d'abord celui que nomme le message, puis rappeler. |
| `asset.hud_use_unavailable` | Ce HUD en utilise un autre qui n'est plus publié. L'utilisateur doit le remplacer dans le studio HUD, puis publier la nouvelle version. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack, projet ou équipe changés, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list, member_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Publier la première version

Appel :

```json
{
  "name": "asset_publish",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "version": 1,
    "published": true
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$fixture.asset3d",
    "version": 1,
    "name": "$any",
    "category": "3d",
    "studio_url": "$any"
  },
  "published": true,
  "community_id": "$any",
  "url": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### La retirer

Appel :

```json
{
  "name": "asset_publish",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "version": 1,
    "published": false
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$fixture.asset3d",
    "version": 1,
    "name": "$any",
    "category": "3d",
    "studio_url": "$any"
  },
  "published": false,
  "community_id": null,
  "url": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
