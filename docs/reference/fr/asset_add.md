# asset_add

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Ajouter un asset de la communauté**

> **Prévu.** Cet outil n'est pas encore disponible.

Ajoute un asset de la communauté aux assets de l'utilisateur : une copie gratuite, avec ses fichiers, qui peut ensuite être modifiée. Elle prend du stockage. Chaque appel fait une nouvelle copie. Un pack arrive avec les assets qu'il contient.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `write` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Page du site | Fiche d'un asset de la communauté, Assets de la communauté |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `community_id` | `string` | oui | Version publiée, lue dans asset_search avec scope community. |
| `name` | `string` | non | Nom de la copie. Absent : le même nom. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset` | `object` | oui | La copie. |
| `asset.asset_id` | `string` | oui |  |
| `asset.version` | `integer \| null` | non | Numéro de version. |
| `asset.name` | `string` | oui |  |
| `asset.category` | `string` | oui | 3d, texture, sky, hud, animation… |
| `asset.studio_url` | `string \| null` | non | Page du studio de cet asset. |
| `asset.proposal` | `boolean` | non | Vrai pour une image générée qui n'est pas encore gardée. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui | Code stable. |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui | Ce qu'il faut faire. |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `asset.version_not_found` | Cette version n'existe pas, ou n'est plus publiée. Lire les versions avec asset_get, ou un community_id actuel avec asset_search. |
| `disk_usage.over` | Le stockage du compte dépasse sa limite. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `disk_usage.quota_exceeded` | Il ne reste pas assez de stockage pour ce fichier. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans la page Compte de https://gripforge.ai. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Ce service n'est pas disponible pour le moment et rien n'a été débité. Le dire à l'utilisateur et réessayer plus tard. |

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
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
