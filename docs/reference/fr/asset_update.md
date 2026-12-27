# asset_update

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Modifier ou garder un asset**

Modifie nom, description, tags, catégorie, type (kind), licences, version courante d'un asset, ou une note de version. model3d.autorig prend humanoid, mob, creature ; l'onglet face du studio, un personnage (humanoid ou tag character). Une nouvelle version n'est pas courante : current_version la choisit, si l'utilisateur accepte. keep garde l'image proposée. Images : sur le site. Pack : pack_save.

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
| `asset_id` | `string` | oui | Asset de l'espace de cette clé, lu dans asset_search. Ce qui est absent ne change pas. |
| `name` | `string` | non | Nouveau nom. |
| `description` | `string \| null` | non | Nouvelle description, dans la langue du compte. null la retire. |
| `tags` | `string[]` | non | Remplace toute la liste. Avec keep : ajoutées à la liste, et il en faut au moins une. |
| `category` | `string` | non | Range l'asset dans cette catégorie, sauf pack. Le type doit lui convenir : donner aussi kind, ou null. |
| `kind` | `string \| null` | non | Nouveau type principal dans la catégorie. Exemple : humanoid. null le retire. |
| `licenses` | `string[]` | non | Codes des licences choisies par l'utilisateur, qui remplacent la liste. Si une version est publiée, la clé doit aussi avoir la portée publish. |
| `current_version` | `integer` | non | Version montrée et utilisée par défaut. Elle doit être prête. |
| `notes` | `string \| null` | non | Nouvelle note de la version notes_version, publiée ou non. null la retire. |
| `notes_version` | `integer` | non | Version dont la note change. Va avec notes. |
| `keep` | `true` | non | Enregistre une image proposée. Demande des tags qui disent son usage (exemple : 3d, humanoid) ; name est facultatif ; aucun autre argument. |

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
| `description` | `string \| null` | oui |  |
| `tags` | `string[]` | oui |  |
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
| `asset.category_not_found` | Utiliser une catégorie du site, comme 3d, texture, sky, hud, animation, image ou sound. |
| `asset.kind_category` | Utiliser un type principal de cette catégorie, ou ne pas donner « kind ». |
| `asset.license_invalid` | Un code de licence n'existe pas pour cette catégorie : le message liste les codes qu'elle prend. Laisser l'utilisateur choisir parmi eux, puis les poser avec asset_update (licenses), ou à l'import. |
| `asset.license_conflict` | Ces licences ne peuvent pas être cumulées : le message nomme les deux. Pour un HUD, ce peut être celles d'un HUD qu'il utilise. Le dire à l'utilisateur, qui choisit d'autres licences (asset_update, licenses) ou remplace le HUD utilisé dans le studio HUD. |
| `asset.license_source` | Rien n'a changé : une version contient un contenu pris à d'autres assets, une animation ou une texture par exemple, et l'asset doit porter leurs licences ; le message nomme celles qui manquent. Le dire à l'utilisateur. Pour publier : si l'utilisateur est d'accord, les ajouter avec asset_update (licenses), puis publier de nouveau. Une licence qu'exige une version publiée ne se retire pas. |
| `disk_usage.over` | Le stockage du compte dépasse sa limite. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack ou projet changé, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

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

### Corriger le type principal

Appel :

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "kind": "humanoid"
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
  "description": null,
  "tags": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Changer la note d'une version

Appel :

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "notes": "Lighter roof",
    "notes_version": 1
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
  "description": null,
  "tags": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Poser les licences choisies par l'utilisateur

Appel :

```json
{
  "name": "asset_update",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "licenses": [
      "cc-by-4.0"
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
  "description": null,
  "tags": "$any",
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
