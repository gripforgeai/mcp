# project_list

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Lister les projets de Mes assets**

> **Prévu.** Cet outil n'est pas encore disponible.

Liste les projets de « Mes assets » : les dossiers où l'utilisateur range ses assets. Ce ne sont pas des jeux. Un pack ne réunit que des assets d'un même projet : lire ceci avant pack_save. asset_search avec project_id liste les assets d'un projet ; project_save en crée un ou déplace des assets. Recette : doc_get mcp/guides/packs.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `read` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Lit seulement |
| Depuis la version | 1.0.0 |
| Page du site | Mes assets |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `cursor` | `string` | non | next_cursor de la page précédente. À omettre pour la première. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `projects` | `object[]` | oui | Dans l'ordre du site. |
| `projects[].project_id` | `string` | oui |  |
| `projects[].name` | `string` | oui |  |
| `projects[].theme_asset_id` | `string \| null` | oui | Thème de HUD des aperçus des HUD du projet. Null : aucun, ou celui d'un autre espace. |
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
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |

## Exemples

### Les projets de l'espace

Appel :

```json
{
  "name": "project_list",
  "arguments": {}
}
```

Résultat :

```json
{
  "projects": [
    {
      "project_id": "$fixture.project",
      "name": "$any",
      "theme_asset_id": null
    }
  ],
  "total": "$any",
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
