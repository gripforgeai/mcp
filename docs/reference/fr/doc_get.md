# doc_get

[Référence des outils](README.md) / [Documentation](docs.md)

**Lire la documentation**

Lit une page de la documentation de GripForge, en Markdown. Une page longue donne d'abord son introduction et ses sections : rappeler avec une section. Trouver une page avec doc_search. Une recette par tâche à plusieurs étapes : le doc_id mcp/guides les liste.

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
| `doc_id` | `string` | oui | Page, lue dans doc_search. |
| `section` | `string` | non | Une section de la page, lue dans sections. |
| `language` | `"en" \| "fr"` | non | Langue des textes. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `doc_id` | `string` | oui |  |
| `title` | `string` | oui |  |
| `text` | `string` | oui | Markdown. |
| `complete` | `boolean` | oui | false : seule l'introduction est donnée, lire les sections une par une. |
| `sections` | `object[]` | oui |  |
| `sections[].section` | `string` | oui |  |
| `sections[].title` | `string` | oui |  |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `doc.not_found` | Cette page ou cette section n'existe pas. Trouver une page avec doc_search ; doc_get sans section liste ses sections. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |

## Exemples

### Lire une page

Appel :

```json
{
  "name": "doc_get",
  "arguments": {
    "doc_id": "$fixture.doc"
  }
}
```

Résultat :

```json
{
  "doc_id": "$fixture.doc",
  "title": "$any",
  "text": "$any",
  "complete": "$any",
  "sections": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Lire une section, en français

Appel :

```json
{
  "name": "doc_get",
  "arguments": {
    "doc_id": "$fixture.doc",
    "section": "$fixture.docSection",
    "language": "fr"
  }
}
```

Résultat :

```json
{
  "doc_id": "$fixture.doc",
  "title": "$any",
  "text": "$any",
  "complete": true,
  "sections": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Lire les réglages d'un studio

Appel :

```json
{
  "name": "doc_get",
  "arguments": {
    "doc_id": "$fixture.studioSettings"
  }
}
```

Résultat :

```json
{
  "doc_id": "$fixture.studioSettings",
  "title": "$any",
  "text": "$any",
  "complete": "$any",
  "sections": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Lister les recettes

Appel :

```json
{
  "name": "doc_get",
  "arguments": {
    "doc_id": "mcp/guides"
  }
}
```

Résultat :

```json
{
  "doc_id": "mcp/guides",
  "title": "$any",
  "text": "$any",
  "complete": "$any",
  "sections": "$any",
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Lire les étapes d'une recette

Appel :

```json
{
  "name": "doc_get",
  "arguments": {
    "doc_id": "mcp/guides/generate",
    "section": "steps"
  }
}
```

Résultat :

```json
{
  "doc_id": "mcp/guides/generate",
  "title": "$any",
  "text": "$any",
  "complete": true,
  "sections": "$any",
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.
