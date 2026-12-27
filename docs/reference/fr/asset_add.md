# asset_add

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Copier un asset dans Mes assets**

Copie un asset dans ceux de l'utilisateur : un asset de la communauté, ou l'un des siens (asset_id). Copie gratuite, avec ses fichiers, modifiable ensuite. Elle prend du stockage, et chaque appel en fait une nouvelle. Ni la description, ni les images, ni la publication ne sont copiées. project_id range la copie dans un projet. Un pack de la communauté arrive avec ses assets, dans un projet à lui.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `write` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Page du site | Fiche d'un asset de la communauté, Assets de la communauté, Mes assets |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `community_id` | `string` | non | Version publiée, lue dans asset_search avec scope community. Donner community_id ou asset_id, pas les deux. |
| `asset_id` | `string` | non | Asset de l'espace de cette clé à copier, avec ses versions prêtes. Pas un pack. Donner community_id ou asset_id, pas les deux. |
| `project_id` | `string` | non | Projet qui reçoit la copie, lu dans project_list. Absent : aucun projet. Pas avec un pack de la communauté. |
| `name` | `string` | non | Nom de la copie. Absent : le même nom. Pas avec asset_id. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset` | `object` | oui | La copie. |
| `asset.asset_id` | `string` | oui |  |
| `asset.version` | `integer \| null` | non |  |
| `asset.name` | `string` | oui |  |
| `asset.category` | `string` | oui | 3d, texture, sky, hud, animation… |
| `asset.studio_url` | `string \| null` | non |  |
| `asset.proposal` | `boolean` | non | Vrai pour une image générée qui n'est pas encore gardée. |
| `project_id` | `string \| null` | non | Projet de la copie. Null : aucun. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `asset.version_not_found` | Cette version n'existe pas, ou n'est plus publiée. Lire les versions avec asset_get, ou un community_id actuel avec asset_search. |
| `asset.not_found` | Cet asset n'existe pas dans l'espace de cette clé. Lire son asset_id avec asset_search, puis rappeler. |
| `asset.asset_project_not_found` | Ce projet n'existe pas dans l'espace de cette clé. Lire son project_id avec project_list, puis rappeler. |
| `asset.pack_copy` | Rien n'a été copié. Un pack de l'utilisateur ne se copie pas : pack_save avec les mêmes éléments fait un second pack. Un pack de la communauté ne prend pas de project_id : rappeler sans lui, puis déplacer ensemble le pack et ses éléments avec project_save. |
| `disk_usage.over` | Le stockage du compte dépasse sa limite. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `disk_usage.quota_exceeded` | Il ne reste pas assez de stockage pour ce fichier. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack, projet ou équipe changés, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list, member_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Ajouter une texture publiée

Appel :

```json
{
  "name": "asset_add",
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
    "studio_url": "$any",
    "proposal": false
  },
  "project_id": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Ajouter une texture publiée à un projet

Appel :

```json
{
  "name": "asset_add",
  "arguments": {
    "community_id": "$fixture.communityTexture",
    "project_id": "$fixture.project"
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
    "studio_url": "$any",
    "proposal": false
  },
  "project_id": "$fixture.project",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Copier un de mes modèles dans un projet

Appel :

```json
{
  "name": "asset_add",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "project_id": "$fixture.project"
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$any",
    "version": "$any",
    "name": "$any",
    "category": "3d",
    "studio_url": "$any",
    "proposal": false
  },
  "project_id": "$fixture.project",
  "warnings": "$any"
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
