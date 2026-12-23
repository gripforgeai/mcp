# upload_start

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Commencer un envoi**

> **Prévu.** Cet outil n'est pas encore disponible.

Envoyer un fichier, première étape : rend les adresses où envoyer ses octets avec PUT, sans aucune clé. Envoyer toutes les parties, puis appeler upload_finish, qui en fait un asset ou une nouvelle version. Modèles, textures, images, sons, archives de HUD.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `write` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Page du site | Importer |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `file_name` | `string` | oui | Nom avec son extension, sans dossier. |
| `content_type` | `string` | oui | Vrai type du fichier. Exemple : model/gltf-binary, image/png. |
| `size_bytes` | `integer` | oui | Taille exacte du fichier. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `upload_id` | `string` | oui | À passer à upload_finish. |
| `parts` | `object[]` | oui | Une partie : PUT du fichier entier avec l'en-tête Content-Type. Plusieurs : PUT de chaque tranche sans en-tête. |
| `parts[].number` | `integer` | oui |  |
| `parts[].url` | `string` | oui |  |
| `part_size_bytes` | `integer` | oui | La partie n commence à (n - 1) x part_size_bytes. La dernière peut être plus courte. |
| `expires_at` | `string` | oui | Quand les adresses cessent de marcher (ISO 8601). |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `upload.type_refused` | Ce type de fichier n'est pas accepté. Convertir le fichier dans un des types donnés par le message, puis l'envoyer avec upload_start, ou asset_upload dans le paquet local. |
| `upload.too_large` | Le fichier dépasse la taille donnée par le message. L'alléger, puis le renvoyer avec upload_start, ou asset_upload dans le paquet local. |
| `disk_usage.over` | Le stockage du compte dépasse sa limite. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `disk_usage.quota_exceeded` | Il ne reste pas assez de stockage pour ce fichier. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu, être débitée ou créer un asset. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Un petit modèle, en une partie

Appel :

```json
{
  "name": "upload_start",
  "arguments": {
    "file_name": "well.glb",
    "content_type": "model/gltf-binary",
    "size_bytes": 1048576
  }
}
```

Résultat :

```json
{
  "upload_id": "$any",
  "parts": [
    {
      "number": 1,
      "url": "$any"
    }
  ],
  "part_size_bytes": 1048576,
  "expires_at": "$any",
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Plus de 16 Mio, en plusieurs parties

Appel :

```json
{
  "name": "upload_start",
  "arguments": {
    "file_name": "castle.glb",
    "content_type": "model/gltf-binary",
    "size_bytes": 20971520
  }
}
```

Résultat :

```json
{
  "upload_id": "$any",
  "parts": [
    {
      "number": 1,
      "url": "$any"
    },
    {
      "number": 2,
      "url": "$any"
    },
    {
      "number": 3,
      "url": "$any"
    }
  ],
  "part_size_bytes": 8388608,
  "expires_at": "$any",
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.
