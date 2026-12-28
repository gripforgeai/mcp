# asset_search

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Chercher des assets**

Trouve des assets (modèles 3D, textures, ciels, animations, HUD, images, sons) parmi ceux de l'utilisateur ou de la communauté, avec les filtres du site. proposals liste les images proposées par une génération et pas encore gardées. Ensuite, en lire un avec asset_get.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `read` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Lit seulement |
| Depuis la version | 1.0.0 |
| Page du site | Mes assets, Assets de la communauté, Créer un modèle 3D |
| Besoin auquel il répond | Trouver un asset, à soi ou de la communauté. Trouver ou publier un asset HUD. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `scope` | `"mine" \| "community"` | non | mine : l'espace de cette clé. community : publiés par tous. |
| `query` | `string` | non | Mots du nom, des étiquettes ou de la description. Dans la communauté : du nom seulement. |
| `category` | `string` | non | Exemple : 3d, texture, sky, hud, animation, image, sound. |
| `kind` | `string` | non | Type principal dans la catégorie. Exemple : humanoid. |
| `tags` | `string[]` | non | L'asset les porte toutes. |
| `status` | `"processing" \| "ready" \| "failed"` | non | État de la dernière version. Seulement avec scope mine. |
| `license` | `string` | non | Code de licence. Seulement avec scope community. Exemple : cc0. |
| `proposals` | `boolean` | non | true : seulement les images proposées par une génération et pas encore gardées. Seulement avec scope mine. |
| `project_id` | `string` | non | Seulement les assets de ce projet, lu dans project_list. « none » : ceux sans projet. Seulement avec scope mine. |
| `order` | `"recent" \| "oldest" \| "updated" \| "name" \| "name_desc" \| "kind" \| "size" \| "status" \| "popular"` | non | popular : scope community, les plus ajoutés en premier. recent : les deux. Les autres : scope mine ; size, les plus lourds en premier. |
| `response_format` | `"concise" \| "detailed"` | non | detailed ajoute étiquettes, taille, aperçu, auteur et licences. |
| `cursor` | `string` | non | next_cursor de la page précédente. À omettre pour la première. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `assets` | `object[]` | oui |  |
| `assets[].asset_id` | `string` | oui |  |
| `assets[].community_id` | `string` | non | Version publiée, à passer à asset_get ou asset_add. Seulement avec scope community. |
| `assets[].version` | `integer \| null` | non |  |
| `assets[].name` | `string` | oui |  |
| `assets[].category` | `string` | oui |  |
| `assets[].kind` | `string \| null` | non |  |
| `assets[].status` | `"processing" \| "ready" \| "failed" \| null` | non |  |
| `assets[].proposal` | `boolean` | non |  |
| `assets[].studio_url` | `string \| null` | non |  |
| `assets[].project_id` | `string \| null` | non | Projet de « Mes assets » où il est rangé. Null : aucun. Seulement avec scope mine. |
| `assets[].tags` | `string[]` | non |  |
| `assets[].size_bytes` | `integer \| null` | non |  |
| `assets[].thumbnail_url` | `string \| null` | non | Adresse signée, pour peu de temps. |
| `assets[].published_by` | `string \| null` | non |  |
| `assets[].licenses` | `string[]` | non |  |
| `total` | `integer` | oui |  |
| `next_cursor` | `string \| null` | oui | À passer dans cursor pour lire la suite. Null sur la dernière page. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `asset.category_not_found` | Utiliser une catégorie du site, comme 3d, texture, sky, hud, animation, image ou sound : le message les liste, et doc_search « étiquettes d'asset » donne leurs types principaux et leurs licences. Si asset_add, clip_extract, material_extract ou pack_save répond cela, rien n'a été créé : le site a fermé la catégorie dont le nouvel asset a besoin. Le dire à l'utilisateur. |
| `asset.asset_project_not_found` | Ce projet n'existe pas dans l'espace de cette clé. Lire son project_id avec project_list, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |

## Exemples

### Mes modèles 3D

Appel :

```json
{
  "name": "asset_search",
  "arguments": {
    "scope": "mine",
    "category": "3d"
  }
}
```

Résultat :

```json
{
  "assets": [
    {
      "asset_id": "$fixture.asset3d",
      "version": 1,
      "name": "$any",
      "category": "3d",
      "kind": "$any",
      "status": "ready",
      "proposal": false,
      "studio_url": "$any",
      "project_id": null
    }
  ],
  "total": "$any",
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Les textures les plus ajoutées de la communauté

Appel :

```json
{
  "name": "asset_search",
  "arguments": {
    "scope": "community",
    "category": "texture",
    "order": "popular",
    "response_format": "detailed"
  }
}
```

Résultat :

```json
{
  "assets": [
    {
      "asset_id": "$any",
      "community_id": "$fixture.communityTexture",
      "version": 1,
      "name": "$any",
      "category": "texture",
      "kind": null,
      "tags": [],
      "size_bytes": "$any",
      "thumbnail_url": "$any",
      "published_by": "$any",
      "licenses": [
        "cc0"
      ]
    }
  ],
  "total": "$any",
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Images proposées par une génération

Appel :

```json
{
  "name": "asset_search",
  "arguments": {
    "proposals": true
  }
}
```

Résultat :

```json
{
  "assets": [
    {
      "asset_id": "$fixture.concept",
      "version": 1,
      "name": "$any",
      "category": "image",
      "kind": null,
      "status": "ready",
      "proposal": true,
      "studio_url": null,
      "project_id": null
    }
  ],
  "total": "$any",
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Les assets d'un projet, les plus lourds en premier

Appel :

```json
{
  "name": "asset_search",
  "arguments": {
    "project_id": "$fixture.project",
    "order": "size"
  }
}
```

Résultat :

```json
{
  "assets": "$any",
  "total": "$any",
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Les assets qui ne sont dans aucun projet

Appel :

```json
{
  "name": "asset_search",
  "arguments": {
    "project_id": "none"
  }
}
```

Résultat :

```json
{
  "assets": "$any",
  "total": "$any",
  "next_cursor": null,
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.
