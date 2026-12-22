# doc_search

[Référence des outils](README.md) / [Documentation](docs.md)

**Chercher dans la documentation**

> **Prévu.** Cet outil n'est pas encore disponible.

Cherche dans la documentation et les guides de GripForge : outils, générations, crédits, studios, erreurs. Rend une ligne par page ; en lire une avec doc_get.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `read` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Lit seulement |
| Depuis la version | 1.0.0 |
| Page du site | Documentation du MCP |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `query` | `string` | oui | Quelques mots. Exemple : coût d'une génération. |
| `language` | `"en" \| "fr"` | non | Langue des textes. |
| `response_format` | `"concise" \| "detailed"` | non | detailed ajoute le passage trouvé. |
| `cursor` | `string` | non | next_cursor de la page précédente. À omettre pour la première. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `results` | `object[]` | oui |  |
| `results[].doc_id` | `string` | oui | À passer à doc_get. |
| `results[].title` | `string` | oui |  |
| `results[].summary` | `string` | oui |  |
| `results[].section` | `string \| null` | non | Section où cela a été trouvé. |
| `results[].passage` | `string` | non |  |
| `next_cursor` | `string \| null` | oui | À passer dans cursor pour lire la suite. Null sur la dernière page. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui | Code stable. |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui | Ce qu'il faut faire. |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans la page Compte de https://gripforge.ai. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Ce service n'est pas disponible pour le moment et rien n'a été débité. Le dire à l'utilisateur et réessayer plus tard. |

## Exemples

### Comment une génération est payée

Appel :

```json
{
  "name": "doc_search",
  "arguments": {
    "query": "generation cost"
  }
}
```

Résultat :

```json
{
  "results": [
    {
      "doc_id": "$any",
      "title": "$any",
      "summary": "$any",
      "section": "$any"
    }
  ],
  "next_cursor": "$any",
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.
