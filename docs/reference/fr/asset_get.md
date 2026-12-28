# asset_get

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Lire un asset**

Fiche d'un asset : description, étiquettes, type, licences, versions, fichiers, images, lien du studio, contenu d'un pack. Donner asset_id (asset de l'utilisateur) ou community_id (asset publié). Fichiers de la version courante. Un traitement ajoute une version non courante : donner son numéro pour la lire. Le traitement suivant part de la dernière version prête, sauf s'il reçoit un version_id.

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
| `download_urls` | `boolean` | non | true : donner une adresse temporaire à chaque fichier listé. Chacune compte comme un téléchargement : choisir avec roles. |
| `roles` | `string[]` | non | Seulement les fichiers de ces rôles. Exemple : main. Absent : tous les fichiers. |
| `textures` | `"normal" \| "compressed"` | non | compressed, avec asset_id et download_urls : le GLB principal d'un modèle, aux textures allégées (KTX2). Les autres fichiers ne changent pas. |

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
| `project_id` | `string \| null` | non | Projet de « Mes assets » où il est rangé. Null : aucun, ou un asset publié. |
| `description` | `string \| null` | oui |  |
| `kind` | `string \| null` | oui |  |
| `tags` | `string[]` | oui |  |
| `published_by` | `string \| null` | non | Espace qui l'a publié. |
| `licenses` | `string[]` | non | Codes de ses licences. Exemple : cc0. |
| `versions` | `object[]` | oui | Les 50 dernières, la plus récente en premier. Seulement celle lue, pour un asset publié. |
| `versions[].version` | `integer` | oui |  |
| `versions[].version_id` | `string` | oui | Id de la version : ce que prend versionId dans les params d'un générateur. |
| `versions[].status` | `"processing" \| "ready" \| "failed"` | oui |  |
| `versions[].is_current` | `boolean` | oui |  |
| `versions[].is_published` | `boolean` | oui |  |
| `versions[].notes` | `string \| null` | non |  |
| `versions[].created_at` | `string` | oui |  |
| `versions[].size_bytes` | `integer` | non | Tous ses fichiers. |
| `versions[].used_by` | `object[]` | non | Ce qui utilise cette version. Seulement pour un asset de l'utilisateur. |
| `versions[].used_by[].kind` | `string` | oui | pack, hud… |
| `versions[].used_by[].name` | `string \| null` | oui | Null s'il est dans un autre espace. |
| `versions[].original_removed` | `boolean` | non | true : l'utilisateur a supprimé le fichier d'origine. |
| `versions[].error` | `string \| null` | non | Pourquoi elle a échoué. |
| `files` | `object[]` | oui | Fichiers de la version lue, de ces rôles s'il en a été donné. |
| `files[].file_id` | `string` | oui |  |
| `files[].name` | `string` | oui |  |
| `files[].role` | `string` | oui | main : l'asset lui-même. compiled : le HUD prêt pour le jeu. Autres : original, preview, thumbnail, texture, lod… |
| `files[].map` | `string \| null` | non | Carte d'une texture (color, normal, roughness, orm…) ou face d'un ciel (px, nx…) qu'il porte. |
| `files[].content_type` | `string` | oui |  |
| `files[].size_bytes` | `integer` | oui |  |
| `files[].sha256` | `string \| null` | oui |  |
| `files[].url` | `string \| null` | non | Ne pas y envoyer la clé. Null si ce fichier ne se télécharge pas, ou est en préparation. Compressé : name, size_bytes et sha256 sont les siens. |
| `files[].url_expires_at` | `string \| null` | non | ISO 8601. Ensuite, redemander une adresse. |
| `media` | `object[]` | non | Images et vidéos de sa fiche, dans leur ordre. asset_update (media) les change. |
| `media[].media_id` | `string` | oui |  |
| `media[].kind` | `"image" \| "video"` | oui |  |
| `media[].url` | `string` | oui | Adresse de l'image, qui peut expirer, ou de la page de la vidéo. |
| `media[].caption` | `string \| null` | oui |  |
| `media[].cover` | `boolean` | oui | Vrai pour l'image montrée sur la carte de l'asset. Une au plus ; sans elle, la première image. |
| `pack_version_id` | `string \| null` | non | Seulement pour un pack de l'utilisateur : id de la version dont le contenu a été lu. C'est le base_version_id de pack_save. |
| `pack_items` | `object[]` | non | Seulement pour un pack : son contenu, à lire un par un avec asset_id et version, ou community_id. Les deux sont null pour un asset supprimé. |
| `pack_items[].asset_id` | `string \| null` | oui | Asset de cet espace. |
| `pack_items[].community_id` | `string \| null` | oui | Version publiée d'un autre espace. |
| `pack_items[].version` | `integer \| null` | oui |  |
| `pack_items[].name` | `string \| null` | oui |  |
| `pack_items[].category` | `string \| null` | oui |  |
| `pack_items[].licenses` | `string[]` | oui |  |
| `pack_items[].latest_version` | `integer \| null` | non | Sa dernière version prête : plus haute que version, l'élément peut être mis à jour. Null dans un autre espace. |
| `pack_items[].published` | `boolean` | non | false : une fois le pack publié, personne d'autre ne voit cet élément. |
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
  "project_id": null,
  "description": null,
  "kind": "$any",
  "tags": [],
  "licenses": [
    "gripforge-only"
  ],
  "versions": [
    {
      "version": 1,
      "version_id": "$any",
      "status": "ready",
      "is_current": true,
      "is_published": false,
      "notes": null,
      "created_at": "$any",
      "size_bytes": "$any",
      "used_by": [],
      "original_removed": false,
      "error": null
    }
  ],
  "files": [
    {
      "file_id": "$any",
      "name": "$any",
      "role": "main",
      "map": null,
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
      "version_id": "$fixture.communityTexture",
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
      "map": "$any",
      "content_type": "$any",
      "size_bytes": "$any",
      "sha256": "$any"
    }
  ],
  "media": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Le modèle seul, aux textures compressées

Appel :

```json
{
  "name": "asset_get",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "download_urls": true,
    "roles": [
      "main"
    ],
    "textures": "compressed"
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
  "project_id": null,
  "description": null,
  "kind": "$any",
  "tags": [],
  "licenses": [
    "gripforge-only"
  ],
  "versions": [
    {
      "version": 1,
      "version_id": "$any",
      "status": "ready",
      "is_current": true,
      "is_published": false,
      "notes": null,
      "created_at": "$any",
      "size_bytes": "$any",
      "used_by": [],
      "original_removed": false,
      "error": null
    }
  ],
  "files": [
    {
      "file_id": "$any",
      "name": "$any",
      "role": "main",
      "map": null,
      "content_type": "model/gltf-binary",
      "size_bytes": "$any",
      "sha256": "$any",
      "url": "$any",
      "url_expires_at": "$any"
    }
  ],
  "warnings": "$any"
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Ce que contient un pack

Appel :

```json
{
  "name": "asset_get",
  "arguments": {
    "asset_id": "$fixture.pack"
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$fixture.pack",
    "version": 1,
    "name": "$any",
    "category": "pack",
    "studio_url": "$any",
    "proposal": false
  },
  "community_id": null,
  "project_id": "$fixture.project",
  "description": null,
  "kind": null,
  "tags": [],
  "licenses": "$any",
  "versions": "$any",
  "files": [],
  "pack_version_id": "$any",
  "pack_items": [
    {
      "asset_id": "$any",
      "community_id": null,
      "version": 1,
      "name": "$any",
      "category": "3d",
      "licenses": [
        "gripforge-only"
      ],
      "latest_version": "$any",
      "published": "$any"
    },
    {
      "asset_id": "$any",
      "community_id": null,
      "version": 1,
      "name": "$any",
      "category": "texture",
      "licenses": "$any",
      "latest_version": "$any",
      "published": "$any"
    }
  ],
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
