# doc_search

[Référence des outils](README.md) / [Documentation](docs.md)

**Chercher dans la documentation**

Cherche dans la documentation et les guides de GripForge : outils, générations, crédits, studios, erreurs, et les catégories, étiquettes et licences qu'un asset peut avoir (« étiquettes d'asset »). Rend une ligne par page ; en lire une avec doc_get.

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
  "results": "$any",
  "next_cursor": "$any",
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Ce qu'un studio accepte

Appel :

```json
{
  "name": "doc_search",
  "arguments": {
    "query": "studio settings"
  }
}
```

Résultat :

```json
{
  "results": "$any",
  "next_cursor": "$any",
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Ce qu'une page Créer accepte

Appel :

```json
{
  "name": "doc_search",
  "arguments": {
    "query": "create settings"
  }
}
```

Résultat :

```json
{
  "results": "$any",
  "next_cursor": "$any",
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Les catégories, types principaux, étiquettes et codes de licence qui existent

Appel :

```json
{
  "name": "doc_search",
  "arguments": {
    "query": "asset labels"
  }
}
```

Résultat :

```json
{
  "results": "$any",
  "next_cursor": "$any",
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.
