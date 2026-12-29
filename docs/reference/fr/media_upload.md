# media_upload

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Ajouter une image du poste à la fiche d'un asset**

Envoie une image du poste et l'ajoute à la fiche d'un asset de l'utilisateur, après celles déjà là : ce qu'on en voit dans « Mes assets » et, publié, dans la communauté. cover en fait l'image de sa carte. Rend toutes les images et vidéos de la fiche. Ordonner, légender, retirer, ajouter une vidéo : asset_update (media). Ce n'est pas un import : un fichier à travailler part avec asset_upload.

|  |  |
| --- | --- |
| Lieu d'exécution | Sur votre machine, dans le paquet npm |
| Portée de la clé | `write` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Page du site | Modifier un asset |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `file_path` | `string` | oui | Chemin absolu de l'image, par exemple un PNG, un JPEG ou un WebP. Un lien est refusé. |
| `asset_id` | `string` | oui | Asset de l'espace de cette clé dont la fiche reçoit l'image, lu dans asset_search. |
| `caption` | `string` | non | Légende montrée sous l'image, dans la langue du compte. |
| `cover` | `true` | non | En fait l'image de la carte de l'asset, à la place de celle d'avant. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | oui |  |
| `media` | `object[]` | oui | Toutes les images et vidéos de la fiche, dans leur ordre, la nouvelle image comprise. |
| `media[].media_id` | `string` | oui |  |
| `media[].kind` | `"image" \| "video"` | oui |  |
| `media[].url` | `string` | oui | Adresse de l'image, qui peut expirer, ou de la page de la vidéo. |
| `media[].caption` | `string \| null` | oui |  |
| `media[].cover` | `boolean` | oui | Vrai pour l'image montrée sur la carte de l'asset. Une au plus ; sans elle, la première image. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `upload.type_refused` | Ce type de fichier n'est pas accepté. Convertir le fichier dans un des types donnés par le message, puis l'envoyer avec upload_start, ou asset_upload dans le paquet local. Pour une image de fiche, ne rien importer : rappeler media_upload, ou upload_start avec use : media, avec une image PNG, JPEG ou WebP. |
| `upload.too_large` | Le fichier dépasse la taille donnée par le message. L'alléger, puis le renvoyer avec upload_start, ou asset_upload dans le paquet local. Pour une image de fiche, avec media_upload, ou upload_start avec use : media. |
| `upload.not_found` | Ne pas renvoyer le fichier tout de suite : cet envoi est peut-être déjà devenu un asset. Regarder d'abord avec job_list, puis asset_search. Seulement si rien n'y est, il a été nettoyé ou n'a jamais existé : recommencer avec upload_start, ou asset_upload dans le paquet local. Pour une image de fiche, regarder plutôt la fiche avec asset_get ; si elle n'y est pas, la renvoyer avec media_upload, ou upload_start avec use : media. |
| `upload.incomplete` | Il manque des parties. Envoyer chaque partie à son adresse, puis rappeler avec le même upload_id : upload_finish pour un fichier à importer, asset_update (media) pour une image de fiche. Dans le paquet local : rappeler asset_upload, ou media_upload pour une image de fiche. |
| `upload.not_pending` | Cet envoi est déjà terminé ou refusé. Chercher son import avec job_list, puis son asset avec asset_search, avant d'envoyer de nouveau le fichier. Pour une image de fiche, regarder plutôt la fiche avec asset_get ; si elle n'y est pas, la renvoyer avec media_upload, ou upload_start avec use : media. |
| `upload.content_refused` | Le contenu du fichier ne correspond pas à son type, et l'envoi a été supprimé. Vérifier le fichier, puis recommencer avec upload_start, ou asset_upload dans le paquet local. Pour une image de fiche, avec media_upload, ou upload_start avec use : media. |
| `upload.wrong_use` | Cet envoi a été commencé pour un autre usage. Une image de fiche commence par upload_start avec use « media », puis va dans asset_update (media), jamais dans upload_finish. Un fichier à importer commence sans use, puis va dans upload_finish. Commencer le bon envoi et renvoyer le fichier. |
| `transfer.failed` | Le fichier n'a pas servi : aucun asset n'a été créé, et rien n'a été écrit sur le poste. Vérifier la connexion à internet, puis rappeler avec les mêmes arguments. |
| `asset.not_found` | Cet asset n'existe pas dans l'espace de cette clé. Lire son asset_id avec asset_search, puis rappeler. |
| `asset.media_limit` | Rien n'a été changé : la fiche d'un asset contient 30 images et vidéos au plus. Demander à l'utilisateur lesquelles retirer, et les envoyer avec remove dans le même appel. |
| `disk_usage.over` | Le stockage du compte dépasse sa limite. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `disk_usage.quota_exceeded` | Il ne reste pas assez de stockage pour ce fichier. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack, projet, jeu ou équipe changés, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list, game_list, member_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Une capture du poste devient l'image de la carte

Appel :

```json
{
  "name": "media_upload",
  "arguments": {
    "file_path": "/projects/castle/well_preview.png",
    "asset_id": "$fixture.asset3d",
    "caption": "The well, at dusk",
    "cover": true
  }
}
```

Résultat :

```json
{
  "asset_id": "$fixture.asset3d",
  "media": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
