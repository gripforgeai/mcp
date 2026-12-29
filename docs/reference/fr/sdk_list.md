# sdk_list

[Référence des outils](README.md) / [Jeu (utilisateurs avancés)](game.md)

**SDK de jeux : versions**

Le SDK GripForge, pour faire des jeux sur ce poste : versions à télécharger, avec leur taille, celles installées, le dossier, les jeux en cours. Ne télécharge rien. supported est faux quand aucune version n'existe pour ce système. Recette : doc_get mcp/guides/game.

|  |  |
| --- | --- |
| Lieu d'exécution | Sur votre machine, dans le paquet npm |
| Portée de la clé | Aucune : marche sans clé |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Lit seulement |
| Depuis la version | 1.0.0 |
| Besoin auquel il répond | Installer le SDK, puis créer, vérifier et jouer un jeu sur ce poste. |

## Arguments

Aucun.

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `supported` | `boolean` | oui |  |
| `folder` | `string` | oui |  |
| `available` | `object[]` | oui |  |
| `available[].version` | `string` | oui |  |
| `available[].kind` | `"version" \| "branch"` | oui |  |
| `available[].current` | `boolean` | oui |  |
| `available[].built_at` | `string \| null` | oui |  |
| `available[].size_bytes` | `integer \| null` | oui | Environ 3 fois plus une fois installé. |
| `available[].installed` | `boolean` | oui |  |
| `installed` | `object[]` | oui |  |
| `installed[].version` | `string` | oui |  |
| `installed[].path` | `string` | oui |  |
| `installed[].installed_at` | `string` | oui |  |
| `running` | `object[]` | oui |  |
| `running[].project` | `string` | oui |  |
| `running[].url` | `string` | oui |  |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |

## Exemples

### Avant la première installation

Appel :

```json
{
  "name": "sdk_list",
  "arguments": {}
}
```

Résultat :

```json
{
  "supported": true,
  "folder": "/data/gripforge/sdk",
  "available": [
    {
      "version": "v1.2.0",
      "kind": "version",
      "current": true,
      "built_at": "2027-01-15T10:00:00Z",
      "size_bytes": 170000000,
      "installed": false
    }
  ],
  "installed": [],
  "running": [],
  "warnings": []
}
```
