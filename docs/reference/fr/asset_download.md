# asset_download

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Télécharger un asset**

Enregistrer les fichiers d'un asset dans un dossier de ce poste. Donner asset_id pour un asset de l'utilisateur, ou community_id pour un asset publié. Chaque fichier est vérifié avant de prendre sa place. Un fichier déjà là n'est jamais remplacé, sauf si overwrite vaut true. Recette : doc_get mcp/guides/export.

|  |  |
| --- | --- |
| Lieu d'exécution | Sur votre machine, dans le paquet npm |
| Portée de la clé | `read` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Même effet qu'une fois |
| Depuis la version | 1.0.0 |
| Page du site | Studio Modèle 3D |
| Besoin auquel il répond | Trouver un asset, à soi ou de la communauté. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | non | Asset de l'espace de cette clé. Donner asset_id ou community_id, pas les deux. |
| `community_id` | `string` | non | Version publiée, lue dans asset_search. Donner asset_id ou community_id, pas les deux. |
| `version` | `integer` | non | Version à enregistrer, avec asset_id. Absent : la version courante. |
| `folder` | `string` | oui | Chemin absolu d'un dossier existant. Rien n'est écrit en dehors. |
| `roles` | `string[]` | non | Seulement les fichiers de ces rôles, donnés par asset_get. main : l'asset lui-même. compiled : le HUD prêt pour le jeu. Absent : tous les fichiers. |
| `textures` | `"normal" \| "compressed"` | non | compressed, avec asset_id : le GLB principal d'un modèle, aux textures allégées (KTX2). Les autres fichiers ne changent pas. |
| `overwrite` | `boolean` | non | true : remplacer les fichiers du même nom. Obtenir d'abord l'accord de l'utilisateur. |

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
| `files` | `object[]` | oui | Fichiers enregistrés. |
| `files[].file_id` | `string` | oui |  |
| `files[].role` | `string` | oui |  |
| `files[].path` | `string` | oui | Où le fichier a été enregistré. |
| `files[].size_bytes` | `integer` | oui |  |
| `files[].sha256` | `string` | oui | Empreinte de ce qui a été enregistré. |
| `files[].verified` | `boolean` | oui | Faux quand GripForge n'a pas donné d'empreinte : seule la taille est alors vérifiée. |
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
| `asset.file_not_downloadable` | Lire l'état de la version avec asset_get. Si elle est en préparation, attendre ; sinon rappeler ne changerait rien : dire à l'utilisateur quel fichier est concerné, la page de l'asset sur https://gripforge.ai le montre. Avec roles, les autres fichiers peuvent être enregistrés. |
| `asset.compressed_preparing` | La copie compressée de ce modèle est en préparation. Attendre une minute, puis rappeler avec les mêmes arguments. Si cela dure, ou si l'utilisateur ne peut pas attendre, prendre le modèle normal avec textures : normal. |
| `asset.compressed_unavailable` | La copie compressée de ce modèle ne peut pas être faite pour le moment. Ne pas la redemander tout de suite : prendre le modèle normal avec textures : normal, et le dire à l'utilisateur. |
| `file.exists` | Aucun de ces fichiers n'a été remplacé, mais d'autres de cet asset ont pu être enregistrés. Choisir un autre dossier, ou obtenir l'accord de l'utilisateur pour remplacer ces fichiers, puis rappeler avec overwrite : true. |
| `file.write_failed` | Vérifier qu'il reste de la place sur le disque et que ce dossier est accessible en écriture, ou choisir un autre dossier, puis rappeler. |
| `transfer.failed` | Le fichier n'a pas servi : aucun asset n'a été créé, et rien n'a été écrit sur le poste. Vérifier la connexion à internet, puis rappeler avec les mêmes arguments. |
| `disk_usage.over` | Le stockage du compte dépasse sa limite. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |

## Exemples

### Le modèle, sans ses autres fichiers

Appel :

```json
{
  "name": "asset_download",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "folder": "/projects/castle/assets",
    "roles": [
      "main"
    ]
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
  "files": [
    {
      "file_id": "$any",
      "role": "main",
      "path": "/projects/castle/assets/well.glb",
      "size_bytes": "$any",
      "sha256": "$any",
      "verified": true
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
  "name": "asset_download",
  "arguments": {
    "community_id": "$fixture.communityTexture",
    "folder": "/projects/castle/assets"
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
  "files": [
    {
      "file_id": "$any",
      "role": "main",
      "path": "/projects/castle/assets/stone.ktx2",
      "size_bytes": "$any",
      "sha256": "$any",
      "verified": true
    }
  ],
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Le modèle seul, aux textures compressées

Appel :

```json
{
  "name": "asset_download",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "folder": "/projects/castle/assets",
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
  "files": [
    {
      "file_id": "$any",
      "role": "main",
      "path": "/projects/castle/assets/well-ktx2.glb",
      "size_bytes": "$any",
      "sha256": "$any",
      "verified": "$any"
    }
  ],
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
