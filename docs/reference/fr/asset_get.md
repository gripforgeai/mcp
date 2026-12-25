# asset_get

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Lire un asset**

Fiche d'un asset : description, étiquettes, type, versions, fichiers, lien du studio. Donner asset_id pour un asset de l'utilisateur, ou community_id pour un asset publié. Sans version, les fichiers sont ceux de la courante : après un traitement, donner le numéro de la nouvelle. licenses ne vient qu'avec community_id. download_urls ajoute une adresse temporaire à chaque fichier téléchargeable.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `read` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Lit seulement |
| Depuis la version | 1.0.0 |
| Page du site | Fiche d'un asset, Fiche d'un asset de la communauté |
| Besoin auquel il répond | Trouver un asset, à soi ou de la communauté. Trouver ou publier un asset HUD. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | non | Asset de l'espace de cette clé. Donner asset_id ou community_id, pas les deux. |
| `community_id` | `string` | non | Version publiée, lue dans asset_search. Donner asset_id ou community_id, pas les deux. |
| `version` | `integer` | non | Version dont les fichiers sont listés, avec asset_id. Absent : la version courante. |
| `download_urls` | `boolean` | non | true : donner une adresse à chaque fichier. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset` | `object` | oui |  |
| `asset.asset_id` | `string` | oui |  |
| `asset.version` | `integer \| null` | non |  |
| `asset.name` | `string` | oui |  |
| `asset.category` | `string` | oui | 3d, texture, sky, hud, animation… |
| `asset.studio_url` | `string \| null` | non |  |
| `asset.proposal` | `boolean` | non | Vrai pour une image générée qui n'est pas encore gardée. |
| `community_id` | `string \| null` | non | Version publiée lue. Null pour un asset de l'utilisateur. |
| `description` | `string \| null` | oui |  |
| `kind` | `string \| null` | oui |  |
| `tags` | `string[]` | oui |  |
| `published_by` | `string \| null` | non | Espace qui l'a publié. |
| `licenses` | `string[]` | non |  |
| `versions` | `object[]` | oui | Les 20 dernières, la plus récente en premier. Seulement celle lue, pour un asset publié. |
| `versions[].version` | `integer` | oui |  |
| `versions[].status` | `"processing" \| "ready" \| "failed"` | oui |  |
| `versions[].is_current` | `boolean` | oui |  |
| `versions[].is_published` | `boolean` | oui |  |
| `versions[].notes` | `string \| null` | non |  |
| `versions[].created_at` | `string` | oui |  |
| `files` | `object[]` | oui | Fichiers de la version lue. |
| `files[].file_id` | `string` | oui |  |
| `files[].name` | `string` | oui |  |
| `files[].role` | `string` | oui | main : l'asset lui-même. Autres : original, preview, thumbnail, texture, lod… |
| `files[].content_type` | `string` | oui |  |
| `files[].size_bytes` | `integer` | oui |  |
| `files[].sha256` | `string \| null` | oui |  |
| `files[].url` | `string \| null` | non | Ne pas y envoyer la clé. Null quand ce fichier ne se télécharge pas, ou tant que sa version est en préparation. |
| `files[].url_expires_at` | `string \| null` | non | ISO 8601. |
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
| `disk_usage.over` | Le stockage du compte dépasse sa limite. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |

## Exemples

### Un modèle et ses fichiers

Appel :

```json
{
  "name": "asset_get",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "download_urls": true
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
    "studio_url": "$any",
    "proposal": false
  },
  "community_id": null,
  "description": null,
  "kind": "$any",
  "tags": [],
  "versions": [
    {
      "version": 1,
      "status": "ready",
      "is_current": true,
      "is_published": false,
      "notes": null,
      "created_at": "$any"
    }
  ],
  "files": [
    {
      "file_id": "$any",
      "name": "$any",
      "role": "main",
      "content_type": "model/gltf-binary",
      "size_bytes": "$any",
      "sha256": "$any",
      "url": "$any",
      "url_expires_at": "$any"
    }
  ],
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Une texture publiée

Appel :

```json
{
  "name": "asset_get",
  "arguments": {
    "community_id": "$fixture.communityTexture"
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$any",
    "version": 1,
    "name": "$any",
    "category": "texture",
    "studio_url": null
  },
  "community_id": "$fixture.communityTexture",
  "description": null,
  "kind": null,
  "tags": [],
  "published_by": "$any",
  "licenses": [
    "cc0"
  ],
  "versions": [
    {
      "version": 1,
      "status": "ready",
      "is_current": true,
      "is_published": true,
      "notes": null,
      "created_at": "$any"
    }
  ],
  "files": [
    {
      "file_id": "$any",
      "name": "$any",
      "role": "main",
      "content_type": "$any",
      "size_bytes": "$any",
      "sha256": "$any"
    }
  ],
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
