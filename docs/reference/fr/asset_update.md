# asset_update

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Modifier ou garder un asset**

> **Prévu.** Cet outil n'est pas encore disponible.

Modifie le nom, la description, les étiquettes ou la version courante d'un asset. Avec keep, enregistre une image proposée par une génération dans les assets de l'utilisateur. Ce qui est absent ne change pas. Aucun fichier ne change : un nouveau fichier est une nouvelle version.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `write` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Même effet qu'une fois |
| Depuis la version | 1.0.0 |
| Page du site | Modifier un asset, Fiche d'un asset, Créer un modèle 3D |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | oui | Asset de l'espace de cette clé, lu dans asset_search. |
| `name` | `string` | non | Nouveau nom. |
| `description` | `string \| null` | non | Nouvelle description, dans la langue du compte. null la retire. |
| `tags` | `string[]` | non | Remplace toute la liste. Avec keep : ajoutées à la liste, et il en faut au moins une. |
| `current_version` | `integer` | non | Version montrée et utilisée par défaut. Elle doit être prête. |
| `keep` | `true` | non | Enregistre une image proposée. Demande des tags qui disent son usage (exemple : 3d, humanoid) ; name est facultatif ; aucun autre argument. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset` | `object` | oui |  |
| `asset.asset_id` | `string` | oui |  |
| `asset.version` | `integer \| null` | non | Numéro de version. |
| `asset.name` | `string` | oui |  |
| `asset.category` | `string` | oui | 3d, texture, sky, hud, animation… |
| `asset.studio_url` | `string \| null` | non | Page du studio de cet asset. |
| `asset.proposal` | `boolean` | non | Vrai pour une image générée qui n'est pas encore gardée. |
| `description` | `string \| null` | oui |  |
| `tags` | `string[]` | oui |  |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui | Code stable. |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui | Ce qu'il faut faire. |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `asset.not_found` | Cet asset n'existe pas dans l'espace de cette clé. Lire son asset_id avec asset_search, puis rappeler. |
| `asset.version_not_found` | Cette version n'existe pas, ou n'est plus publiée. Lire les versions avec asset_get, ou un community_id actuel avec asset_search. |
| `asset.version_not_ready` | Cette version est encore en préparation, ou sa préparation a échoué. Lire son état avec asset_get, puis utiliser une version prête. |
| `disk_usage.over` | Le stockage du compte dépasse sa limite. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans la page Compte de https://gripforge.ai. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Ce service n'est pas disponible pour le moment et rien n'a été débité. Le dire à l'utilisateur et réessayer plus tard. |

## Exemples

### Renommer et étiqueter

Appel :

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "name": "Stone well",
    "tags": [
      "village",
      "stone"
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
    "name": "Stone well",
    "category": "3d",
    "studio_url": "$any",
    "proposal": false
  },
  "description": null,
  "tags": [
    "village",
    "stone"
  ],
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Garder une image proposée

Appel :

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.concept",
    "keep": true,
    "tags": [
      "3d"
    ]
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$fixture.concept",
    "version": 1,
    "name": "$any",
    "category": "image",
    "studio_url": null,
    "proposal": false
  },
  "description": null,
  "tags": [
    "3d"
  ],
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
