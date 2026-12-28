# pack_save

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Créer un pack ou remplacer son contenu**

Crée un pack, ou remplace son contenu : items est la nouvelle liste, dans l'ordre. Un pack prend des assets d'un même projet, et aucun pack. Pour le changer, rendre le pack_version_id lu par asset_get : un pack changé depuis est refusé. La version écrite n'est pas courante : asset_update la choisit, si l'utilisateur accepte. Recette : doc_get mcp/guides/packs.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `write` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Page du site | Mes assets |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `pack_id` | `string` | non | asset_id du pack à changer, avec base_version_id. Absent : un nouveau pack, qui demande name. |
| `base_version_id` | `string` | non | Avec pack_id : le pack_version_id de la réponse d'asset_get d'où vient items, ou du dernier pack_save. Ce doit être la dernière version du pack. |
| `name` | `string` | non | Nom du nouveau pack. Pas avec pack_id : asset_update renomme. |
| `items` | `object[]` | oui | Tout le contenu, dans l'ordre : ce qui est absent quitte le pack. |
| `items[].asset_id` | `string` | oui | Asset de l'espace de cette clé. Pas un pack, sauf si le pack le contient déjà. |
| `items[].version` | `integer \| null` | oui | Version prête que le pack montre. null : la dernière prête. Donner le numéro lu dans pack_items pour laisser un élément tel quel. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset` | `object` | oui | Le pack, avec la version écrite. |
| `asset.asset_id` | `string` | oui |  |
| `asset.version` | `integer \| null` | non |  |
| `asset.name` | `string` | oui |  |
| `asset.category` | `string` | oui | 3d, texture, sky, hud, animation… |
| `asset.studio_url` | `string \| null` | non |  |
| `asset.proposal` | `boolean` | non | Vrai pour une image générée qui n'est pas encore gardée. |
| `pack_version_id` | `string` | oui | Id de la version écrite : le base_version_id du prochain changement. |
| `is_current` | `boolean` | oui | false : le pack montre encore son contenu d'avant, jusqu'à ce qu'asset_update reçoive current_version. |
| `project_id` | `string` | oui | Projet du pack : celui de ses éléments. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `asset.not_found` | Cet asset n'existe pas dans l'espace de cette clé. Lire son asset_id avec asset_search, puis rappeler. |
| `asset.not_a_pack` | Rien n'a été écrit : pack_id n'est pas un pack. Trouver le pack avec asset_search et la catégorie pack, ou omettre pack_id pour en créer un. |
| `asset.pack_changed` | Rien n'a été écrit : le pack a une version plus récente que celle donnée dans base_version_id, son contenu n'est donc plus celui qui a été lu. Relire le pack avec asset_get et le numéro de la dernière version de versions, refaire le changement sur ces pack_items, puis rappeler avec le pack_version_id lu. |
| `asset.pack_project_mismatch` | Rien n'a été écrit : les éléments d'un pack sont tous dans un même projet, et aucun n'est sans projet. asset_get donne le project_id de chacun. Les ranger dans un seul projet avec project_save, après un oui clair de l'utilisateur s'ils en quittent un autre ; un asset qui sert ailleurs se copie plutôt dans le projet avec asset_add, ce qui prend du stockage. |
| `asset.pack_version_invalid` | Rien n'a été écrit : la version donnée pour un élément n'existe pas ou n'est pas prête ; « fields » dit quel élément. Lire ses versions avec asset_get, ou donner null pour la dernière prête. |
| `asset.pack_nested` | Rien n'a été écrit : un pack ne s'ajoute pas à un pack ; « fields » dit quel élément. Le retirer de items, ou lister à sa place les assets qu'il contient. |
| `asset.pack_item_not_found` | Rien n'a été écrit : un élément n'est pas un asset de l'espace de cette clé ; « fields » dit lequel. Le retirer de items, ou le copier d'abord avec asset_add si c'est un asset publié. |
| `asset.category_not_found` | Utiliser une catégorie du site, comme 3d, texture, sky, hud, animation, image ou sound : le message les liste, et doc_search « étiquettes d'asset » donne leurs types principaux et leurs licences. Si asset_add, clip_extract, material_extract ou pack_save répond cela, rien n'a été créé : le site a fermé la catégorie dont le nouvel asset a besoin. Le dire à l'utilisateur. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack, projet ou équipe changés, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list, member_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Créer un pack avec deux assets d'un même projet

Appel :

```json
{
  "name": "pack_save",
  "arguments": {
    "name": "Castle walls",
    "items": [
      {
        "asset_id": "$fixture.asset3d",
        "version": null
      },
      {
        "asset_id": "$fixture.texture",
        "version": 1
      }
    ]
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$any",
    "version": 1,
    "name": "Castle walls",
    "category": "pack",
    "studio_url": "$any",
    "proposal": false
  },
  "pack_version_id": "$any",
  "is_current": true,
  "project_id": "$fixture.project",
  "warnings": "$any"
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Mettre un élément à sa dernière version, et laisser l'autre tel quel

Appel :

```json
{
  "name": "pack_save",
  "arguments": {
    "pack_id": "$fixture.pack",
    "base_version_id": "$fixture.packVersion",
    "items": [
      {
        "asset_id": "$fixture.asset3d",
        "version": null
      },
      {
        "asset_id": "$fixture.texture",
        "version": 1
      }
    ]
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$fixture.pack",
    "version": 2,
    "name": "$any",
    "category": "pack",
    "studio_url": "$any",
    "proposal": false
  },
  "pack_version_id": "$any",
  "is_current": false,
  "project_id": "$fixture.project",
  "warnings": "$any"
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Réordonner les éléments, aux versions qu'ils ont

Appel :

```json
{
  "name": "pack_save",
  "arguments": {
    "pack_id": "$fixture.pack",
    "base_version_id": "$fixture.packVersion",
    "items": [
      {
        "asset_id": "$fixture.texture",
        "version": 1
      },
      {
        "asset_id": "$fixture.asset3d",
        "version": 1
      }
    ]
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$fixture.pack",
    "version": "$any",
    "name": "$any",
    "category": "pack",
    "studio_url": "$any",
    "proposal": false
  },
  "pack_version_id": "$any",
  "is_current": false,
  "project_id": "$fixture.project",
  "warnings": "$any"
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
