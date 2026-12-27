# project_delete

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Supprimer un projet de Mes assets**

> **Prévu.** Cet outil n'est pas encore disponible.

Supprime définitivement un projet de « Mes assets ». Ses assets ne sont pas supprimés : ils restent, sans projet. Deux temps. Sans confirm, rien n'est supprimé : la réponse liste les assets qui quittent le projet, et les packs qui ne se modifient plus tant qu'ils ne sont pas rangés à nouveau. La montrer, obtenir un oui clair de l'utilisateur, puis rappeler avec son confirm.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `delete` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Supprime ou arrête quelque chose |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Page du site | Mes assets |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `project_id` | `string` | oui | Projet de l'espace de cette clé, lu dans project_list. |
| `confirm` | `string` | non | Absent : un aperçu. Pour supprimer : le confirm de l'aperçu que l'utilisateur a accepté. Vide : refusé. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `deleted` | `boolean` | oui | false : un aperçu, rien n'a été supprimé. true : le projet est supprimé définitivement. |
| `project` | `object` | oui |  |
| `project.project_id` | `string` | oui |  |
| `project.name` | `string` | oui |  |
| `project.theme_asset_id` | `string \| null` | oui | Thème de HUD des aperçus des HUD du projet. Null : aucun, ou celui d'un autre espace. |
| `released` | `object[]` | oui | Assets qui quittent le projet et restent, sans projet : les 50 premiers. asset_search avec project_id les liste tous. |
| `released[].asset_id` | `string` | oui |  |
| `released[].name` | `string` | oui |  |
| `released_total` | `integer` | oui |  |
| `blocked_packs` | `object[]` | oui | Packs qui ne se modifient plus ensuite, tant que project_save ne les range pas, avec leurs éléments, dans un même projet. À dire avant le oui. |
| `blocked_packs[].asset_id` | `string` | oui |  |
| `blocked_packs[].name` | `string` | oui |  |
| `confirm` | `string \| null` | oui | Aperçu : ce qu'il faut renvoyer pour supprimer exactement cela. Null une fois que c'est fait. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `asset.asset_project_not_found` | Ce projet n'existe pas dans l'espace de cette clé. Lire son project_id avec project_list, puis rappeler. |
| `asset.delete_changed` | Rien n'a été supprimé : ce qui serait supprimé n'est plus ce que l'utilisateur a accepté. Rappeler sans confirm, montrer le nouvel aperçu à l'utilisateur, et obtenir un nouveau oui clair. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack, projet ou équipe changés, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list, member_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Aperçu : ce que changerait la suppression d'un projet

Appel :

```json
{
  "name": "project_delete",
  "arguments": {
    "project_id": "$fixture.project"
  }
}
```

Résultat :

```json
{
  "deleted": false,
  "project": {
    "project_id": "$fixture.project",
    "name": "$any",
    "theme_asset_id": "$any"
  },
  "released": "$any",
  "released_total": "$any",
  "blocked_packs": "$any",
  "confirm": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Le supprimer, une fois que l'utilisateur a dit oui à cet aperçu

Appel :

```json
{
  "name": "project_delete",
  "arguments": {
    "project_id": "$fixture.project",
    "confirm": "$fixture.projectConfirm"
  }
}
```

Résultat :

```json
{
  "deleted": true,
  "project": {
    "project_id": "$fixture.project",
    "name": "$any",
    "theme_asset_id": "$any"
  },
  "released": "$any",
  "released_total": "$any",
  "blocked_packs": "$any",
  "confirm": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
