# asset_upload

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Envoyer un fichier**

Envoyer un fichier de ce poste : il devient un asset (donner category et name) ou une nouvelle version (donner asset_id). Un fichier par appel : pour les cartes séparées d'une texture ou les six faces d'un ciel, envoyer l'utilisateur à la page Importer. Rend un travail de type import ; le lire avec job_get. Après un transfert raté, rappeler avec le même fichier : ce qui est envoyé est gardé.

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
| `asset_id` | `string` | non | Asset qui reçoit une nouvelle version, qui ne devient pas la courante. Absent : un nouvel asset. |
| `category` | `string` | non | Nécessaire pour un nouvel asset, sauf pack. Exemple : 3d, texture, sky, hud, animation, image, sound. |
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
| `job.progress` | `number \| null` | oui |  |
| `job.title` | `string \| null` | non | Nom pour l'utilisateur, dans la langue de la requête. |
| `job.cost` | `number \| null` | non | Coût en crédits. Null quand le compte ne voit pas de coût. |
| `job.charged` | `number \| null` | non | Crédits réellement débités. Un échec ne débite rien. |
| `job.poll_after_s` | `number \| null` | non | Secondes à attendre avant job_get. Null quand le travail est fini. |
| `job.result` | `object \| null` | non |  |
| `job.result.assets` | `object[]` | oui |  |
| `job.result.assets[].asset_id` | `string` | oui |  |
| `job.result.assets[].version` | `integer \| null` | non |  |
| `job.result.assets[].name` | `string` | oui |  |
| `job.result.assets[].category` | `string` | oui | 3d, texture, sky, hud, animation… |
| `job.result.assets[].studio_url` | `string \| null` | non |  |
| `job.result.assets[].proposal` | `boolean` | non | Vrai pour une image générée qui n'est pas encore gardée. |
| `job.result.values` | `object` | non | Ce qui a été fait à la place d'un asset. Exemple : un thème de HUD. |
| `job.error` | `object \| null` | non |  |
| `job.error.code` | `string` | oui |  |
| `job.error.message` | `string` | oui |  |
| `job.error.how_to_fix` | `string` | oui |  |
| `job.error.url` | `string \| null` | non | Page à donner à l'utilisateur. |
| `job.error.fields` | `object \| null` | non | Messages par chemin de l'argument fautif. Exemple de chemin : /params/type. |
| `job.error.fields.*` | `string[]` | non |  |
| `job.error.retry_after_s` | `number \| null` | non | Secondes à attendre avant de rappeler. |
| `job.studio_url` | `string \| null` | non |  |
| `job.next` | `object \| null` | non | L'appel suivant, prêt à envoyer. |
| `job.next.tool` | `string` | oui |  |
| `job.next.args` | `object` | oui |  |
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
| `upload.not_found` | Ne pas renvoyer le fichier tout de suite : cet envoi est peut-être déjà devenu un asset. Regarder d'abord avec job_list, puis asset_search. Seulement si rien n'y est, il a été nettoyé ou n'a jamais existé : recommencer avec upload_start, ou asset_upload dans le paquet local. |
| `upload.incomplete` | Il manque des parties. Envoyer chaque partie à son adresse, puis rappeler upload_finish avec le même upload_id. Dans le paquet local : rappeler asset_upload. |
| `upload.not_pending` | Cet envoi est déjà terminé ou refusé. Chercher son import avec job_list, puis son asset avec asset_search, avant d'envoyer de nouveau le fichier. |
| `upload.content_refused` | Le contenu du fichier ne correspond pas à son type, et l'envoi a été supprimé. Vérifier le fichier, puis recommencer avec upload_start, ou asset_upload dans le paquet local. |
| `transfer.failed` | Le fichier n'a pas servi : aucun asset n'a été créé, et rien n'a été écrit sur le poste. Vérifier la connexion à internet, puis rappeler avec les mêmes arguments. |
| `asset.not_found` | Cet asset n'existe pas dans l'espace de cette clé. Lire son asset_id avec asset_search, puis rappeler. |
| `asset.category_not_found` | Utiliser une catégorie du site, comme 3d, texture, sky, hud, animation, image ou sound. |
| `asset.kind_category` | Utiliser un type principal de cette catégorie, ou ne pas donner « kind ». |
| `asset.format_to_convert` | Cette catégorie ne prend pas ce format. Envoyer un fichier dans un format donné par le message, ou choisir la catégorie qui convient au fichier. |
| `asset.pack_route` | Un pack se fait sur le site à partir d'assets, pas d'un fichier. Utiliser la catégorie qui convient au fichier. |
| `asset.hud_image` | Rien n'a été créé : un HUD est un ZIP, pas une image. Pour garder cette image comme concept de HUD, terminer le même envoi (ou rappeler asset_upload) en un nouvel asset, avec category : image et tags : \["hud"\], sans asset_id. |
| `asset.vfx_invalid` | Rien n'a été créé. Corriger dans le fichier ce que liste le message, puis envoyer le fichier corrigé dans un nouvel envoi. |
| `asset.conversion_unavailable` | Ne pas renvoyer le fichier tout de suite : la conversion est indisponible pour le moment. Regarder d'abord avec job_list et asset_search si l'asset a été créé, le dire à l'utilisateur, et réessayer plus tard. |
| `asset.conversion_failed` | Ne pas renvoyer le fichier de soi-même. L'asset est peut-être là, avec une version en échec : regarder avec asset_search. Dire à l'utilisateur ce que dit le message. Pour réessayer plus tard, ou avec un fichier corrigé, donner l'asset_id de cet asset : il reçoit une nouvelle version, pas un double. |
| `disk_usage.over` | Le stockage du compte dépasse sa limite. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `disk_usage.quota_exceeded` | Il ne reste pas assez de stockage pour ce fichier. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu, être débitée ou créer un asset. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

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
    "status": "running",
    "progress": null,
    "title": "Stone well",
    "cost": 0,
    "charged": 0,
    "poll_after_s": 10,
    "result": null,
    "error": null,
    "studio_url": null,
    "next": {
      "tool": "job_get",
      "args": {
        "job_id": "$any"
      }
    }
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
    "status": "running",
    "progress": null,
    "title": "$any",
    "cost": 0,
    "charged": 0,
    "poll_after_s": 10,
    "result": null,
    "error": null,
    "studio_url": null,
    "next": {
      "tool": "job_get",
      "args": {
        "job_id": "$any"
      }
    }
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
