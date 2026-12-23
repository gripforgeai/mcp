# asset_upload

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Envoyer un fichier**

> **Prévu.** Cet outil n'est pas encore disponible.

Envoyer un fichier de ce poste : il devient un nouvel asset (donner category et name) ou une nouvelle version d'un asset (donner asset_id). Modèles, textures, images, sons, archives de HUD. Rend un travail de type import ; le lire avec job_get. Après un échec, rappeler avec le même fichier : ce qui est déjà envoyé est gardé.

|  |  |
| --- | --- |
| Lieu d'exécution | Sur votre machine, dans le paquet npm |
| Portée de la clé | `write` |
| Coût | Gratuit |
| Réponse | Un travail, tout de suite. Il continue après la réponse. |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Remplace, dans le paquet npm | [upload_start](upload_start.md), [upload_finish](upload_finish.md) |
| Page du site | Importer |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `file_path` | `string` | oui | Chemin absolu du fichier. Son extension donne son type. Un lien est refusé. |
| `asset_id` | `string` | non | Asset qui reçoit une nouvelle version. Absent : un nouvel asset. |
| `category` | `string` | non | Nécessaire pour un nouvel asset. Exemple : 3d, texture, sky, hud, animation, image, sound. |
| `name` | `string` | non | Nécessaire pour un nouvel asset. |
| `kind` | `string` | non | Nouvel asset seulement : type principal dans la catégorie. Exemple : humanoid. |
| `tags` | `string[]` | non | Nouvel asset seulement. |
| `notes` | `string` | non | Ce que cette version change. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `job` | `object` | oui |  |
| `job.id` | `string` | oui | À passer dans job_id. |
| `job.kind` | `"generation" \| "import" \| "studio"` | oui |  |
| `job.status` | `"queued" \| "running" \| "waiting_user" \| "succeeded" \| "failed" \| "cancelled"` | oui |  |
| `job.progress` | `number \| null` | oui | Pourcentage. |
| `job.title` | `string \| null` | non |  |
| `job.cost` | `number \| null` | non | Coût en crédits. Null quand le compte ne voit pas de coût. |
| `job.charged` | `number \| null` | non | Crédits réellement débités. Un échec ne débite rien. |
| `job.poll_after_s` | `number \| null` | non | Secondes à attendre avant job_get. Null quand le travail est fini. |
| `job.result` | `object \| null` | non |  |
| `job.result.assets` | `object[]` | oui |  |
| `job.result.assets[].asset_id` | `string` | oui |  |
| `job.result.assets[].version` | `integer \| null` | non | Numéro de version. |
| `job.result.assets[].name` | `string` | oui |  |
| `job.result.assets[].category` | `string` | oui | 3d, texture, sky, hud, animation… |
| `job.result.assets[].studio_url` | `string \| null` | non | Page du studio de cet asset. |
| `job.result.assets[].proposal` | `boolean` | non | Vrai pour une image générée qui n'est pas encore gardée. |
| `job.result.values` | `object` | non | Ce qui a été fait quand aucun asset n'est créé : assets est alors vide. Exemple : un thème de HUD. |
| `job.error` | `object \| null` | non |  |
| `job.error.code` | `string` | oui | Code stable. |
| `job.error.message` | `string` | oui |  |
| `job.error.how_to_fix` | `string` | oui | Ce qu'il faut faire avant de rappeler. |
| `job.error.url` | `string \| null` | non | Page à donner à l'utilisateur. |
| `job.error.fields` | `object \| null` | non | Messages par chemin de l'argument fautif. |
| `job.error.fields.*` | `string[]` | non |  |
| `job.error.retry_after_s` | `number \| null` | non | Secondes à attendre avant de rappeler. |
| `job.studio_url` | `string \| null` | non |  |
| `job.next` | `object \| null` | non | L'appel suivant, prêt à envoyer. |
| `job.next.tool` | `string` | oui |  |
| `job.next.args` | `object` | oui |  |
| `url` | `string` | non | Page à ouvrir, pour un travail de type studio. |
| `opened` | `"link" \| "window"` | non | window : la page est déjà à l'écran de l'utilisateur. link : lui donner url ; dans le paquet local, un avertissement dit pourquoi. |
| `expires_at` | `string` | non | Quand url cesse de marcher (ISO 8601). |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui | Code stable. |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui | Ce qu'il faut faire. |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `upload.type_refused` | Ce type de fichier n'est pas accepté. Convertir le fichier dans un des types donnés par le message, puis l'envoyer avec upload_start, ou asset_upload dans le paquet local. |
| `upload.too_large` | Le fichier dépasse la taille donnée par le message. L'alléger, puis le renvoyer avec upload_start, ou asset_upload dans le paquet local. |
| `upload.not_found` | Cet envoi n'existe pas ou a été nettoyé. Recommencer avec upload_start, ou asset_upload dans le paquet local. |
| `upload.incomplete` | Il manque des parties. Envoyer chaque partie à son adresse, puis rappeler upload_finish avec le même upload_id. Dans le paquet local : rappeler asset_upload. |
| `upload.not_pending` | Cet envoi est déjà terminé ou refusé. Chercher son import avec job_list avant d'envoyer de nouveau le fichier. |
| `upload.content_refused` | Le contenu du fichier ne correspond pas à son type, et l'envoi a été supprimé. Vérifier le fichier, puis recommencer avec upload_start, ou asset_upload dans le paquet local. |
| `transfer.failed` | Le fichier n'a pas servi : aucun asset n'a été créé, et rien n'a été écrit sur le poste. Vérifier la connexion à internet, puis rappeler avec les mêmes arguments. |
| `asset.not_found` | Cet asset n'existe pas dans l'espace de cette clé. Lire son asset_id avec asset_search, puis rappeler. |
| `asset.category_not_found` | Utiliser une catégorie du site, comme 3d, texture, sky, hud, animation, image ou sound. |
| `asset.kind_category` | Utiliser un type principal de cette catégorie, ou ne pas donner « kind ». |
| `asset.format_to_convert` | Cette catégorie ne prend pas ce format. Envoyer un fichier dans un format donné par le message, ou choisir la catégorie qui convient au fichier. |
| `disk_usage.over` | Le stockage du compte dépasse sa limite. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `disk_usage.quota_exceeded` | Il ne reste pas assez de stockage pour ce fichier. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans la page Compte de https://gripforge.ai. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Ce service n'est pas disponible pour le moment et rien n'a été débité. Le dire à l'utilisateur et réessayer plus tard. |

## Exemples

### Créer un asset

Appel :

```json
{
  "name": "asset_upload",
  "arguments": {
    "file_path": "/projects/castle/well.glb",
    "category": "3d",
    "name": "Stone well"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "import",
    "status": "$any",
    "progress": "$any",
    "cost": 0
  },
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Ajouter une version

Appel :

```json
{
  "name": "asset_upload",
  "arguments": {
    "file_path": "/projects/castle/well.glb",
    "asset_id": "$fixture.asset3d",
    "notes": "Lighter roof"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "import",
    "status": "$any",
    "progress": "$any",
    "cost": 0
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
