# asset_delete

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Supprimer des versions d'un asset**

> **Prévu.** Cet outil n'est pas encore disponible.

Supprime définitivement une version d'un asset, ses anciennes versions, ou l'original d'une version. Deux temps : sans confirm, rien n'est supprimé et la réponse liste ce qui partirait. La montrer, obtenir un oui clair de l'utilisateur, puis rappeler avec son confirm. Jamais la version courante, publiée ou utilisée. Asset entier : target asset donne le lien. Recette : doc_get mcp/guides/versions.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `delete` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Supprime ou arrête quelque chose |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Page du site | Fiche d'un asset |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | oui | Asset de l'espace de cette clé, lu dans asset_search. |
| `target` | `"version" \| "old_versions" \| "original" \| "asset"` | oui | version : une version. old_versions : plusieurs, avec keep_last ou before. original : le fichier d'origine seul. asset : rien n'est supprimé, voir url. |
| `version` | `integer` | non | Avec version ou original : le numéro de la version, lu dans asset_get. Jamais avec old_versions. |
| `keep_last` | `integer` | non | Avec old_versions : garde ce nombre de versions parmi les plus récentes. Donner keep_last ou before, pas les deux. |
| `before` | `integer` | non | Avec old_versions : supprime les versions de numéro inférieur. Donner keep_last ou before, pas les deux. |
| `confirm` | `string` | non | Absent : un aperçu. Pour supprimer : le confirm de l'aperçu que l'utilisateur a accepté, avec les mêmes arguments. Vide : refusé. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `deleted` | `boolean` | oui | false : un aperçu, rien n'a été supprimé. true : removed est supprimé définitivement. |
| `removed` | `object[]` | oui | Ce qui est supprimé, ou le serait : une version entière, ou seulement son fichier d'origine. |
| `removed[].version` | `integer` | oui |  |
| `removed[].version_id` | `string` | oui |  |
| `removed[].size_bytes` | `integer` | oui | Place qu'elle libère. |
| `removed[].notes` | `string \| null` | oui |  |
| `removed[].files` | `string[]` | oui | Noms des fichiers supprimés. |
| `kept` | `object[]` | oui | Les versions qui restent, et pourquoi. |
| `kept[].version` | `integer` | oui |  |
| `kept[].reasons` | `string[]` | oui | current, published, used, processing, busy (un travail la lit), not_targeted. Toute autre valeur : plus récente que cette liste. |
| `kept[].used_by` | `object[]` | oui |  |
| `kept[].used_by[].kind` | `string` | oui | pack, hud… |
| `kept[].used_by[].name` | `string \| null` | oui | Null s'il est dans un autre espace. |
| `lost` | `string[]` | oui | Ce qui ne sera plus possible ensuite, en phrases : les dire à l'utilisateur avant son oui. |
| `freed_bytes` | `integer` | oui |  |
| `confirm` | `string \| null` | oui | Aperçu : ce qu'il faut renvoyer pour supprimer exactement cela. Null si rien ne peut être supprimé, ou une fois que c'est fait. |
| `url` | `string \| null` | oui | Avec target asset : la page où l'utilisateur supprime l'asset entier. Null sinon. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `asset.not_found` | Cet asset n'existe pas dans l'espace de cette clé. Lire son asset_id avec asset_search, puis rappeler. |
| `asset.version_not_found` | Cette version n'existe pas, ou n'est plus publiée. Lire les versions avec asset_get, ou un community_id actuel avec asset_search. |
| `asset.version_current` | Rien n'a été supprimé : c'est la version courante. Si l'utilisateur veut la supprimer, rendre courante une autre version prête avec asset_update (current_version), puis relire un aperçu. |
| `asset.version_published` | Rien n'a été supprimé : cette version est publiée. Avec l'accord de l'utilisateur, la retirer avec asset_publish, puis relire un aperçu. Les copies déjà ajoutées ailleurs restent. |
| `asset.version_in_use` | Rien n'a été supprimé : un pack ou un HUD utilise cette version. L'aperçu les nomme dans kept (used_by). Le dire à l'utilisateur. Un pack : pack_save écrit son contenu sans cette version, ou avec une autre ; quand l'utilisateur accepte, asset_update fait de cette nouvelle version du pack la courante (current_version) ; puis asset_delete, sur le pack, retire ses versions qui la contiennent encore. Un HUD : l'utilisateur le change d'abord, sur le site. |
| `asset.version_processing` | Rien n'a été supprimé : cette version est encore en préparation, ou une génération la lit. Suivre le travail avec job_list, puis relire un aperçu quand il est terminé. |
| `asset.original_not_found` | Rien n'a été supprimé : cette version n'a pas de fichier d'origine, ou il est déjà supprimé (original_removed dans asset_get). Il n'y a rien à libérer ici. |
| `asset.original_busy` | Rien n'a été supprimé : un travail lit ce fichier d'origine. Le suivre avec job_list, puis relire un aperçu quand il est terminé. |
| `asset.original_only_file` | Rien n'a été supprimé : le fichier d'origine est le seul fichier de cette version, qui resterait vide. Pour libérer sa place, supprimer la version elle-même (target version), si l'utilisateur est d'accord. |
| `asset.delete_changed` | Rien n'a été supprimé : ce qui serait supprimé n'est plus ce que l'utilisateur a accepté. Rappeler sans confirm, montrer le nouvel aperçu à l'utilisateur, et obtenir un nouveau oui clair. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack, projet ou équipe changés, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list, member_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Aperçu : ce que supprimerait la suppression d'une version

Appel :

```json
{
  "name": "asset_delete",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "target": "version",
    "version": 2
  }
}
```

Résultat :

```json
{
  "deleted": false,
  "removed": [
    {
      "version": 2,
      "version_id": "$any",
      "size_bytes": "$any",
      "notes": "$any",
      "files": "$any"
    }
  ],
  "kept": [],
  "lost": "$any",
  "freed_bytes": "$any",
  "confirm": "$any",
  "url": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### La supprimer, une fois que l'utilisateur a dit oui à cet aperçu

Appel :

```json
{
  "name": "asset_delete",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "target": "version",
    "version": 2,
    "confirm": "$fixture.deleteConfirm"
  }
}
```

Résultat :

```json
{
  "deleted": true,
  "removed": [
    {
      "version": 2,
      "version_id": "$any",
      "size_bytes": "$any",
      "notes": "$any",
      "files": "$any"
    }
  ],
  "kept": [],
  "lost": "$any",
  "freed_bytes": "$any",
  "confirm": null,
  "url": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Aperçu : garder les deux dernières versions

Appel :

```json
{
  "name": "asset_delete",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "target": "old_versions",
    "keep_last": 2
  }
}
```

Résultat :

```json
{
  "deleted": false,
  "removed": "$any",
  "kept": "$any",
  "lost": "$any",
  "freed_bytes": "$any",
  "confirm": "$any",
  "url": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Aperçu : les versions d'avant la troisième

Appel :

```json
{
  "name": "asset_delete",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "target": "old_versions",
    "before": 3
  }
}
```

Résultat :

```json
{
  "deleted": false,
  "removed": "$any",
  "kept": "$any",
  "lost": "$any",
  "freed_bytes": "$any",
  "confirm": "$any",
  "url": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Aperçu : seulement le fichier d'origine d'une version, même publiée

Appel :

```json
{
  "name": "asset_delete",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "target": "original",
    "version": 1
  }
}
```

Résultat :

```json
{
  "deleted": false,
  "removed": [
    {
      "version": 1,
      "version_id": "$any",
      "size_bytes": "$any",
      "notes": "$any",
      "files": "$any"
    }
  ],
  "kept": [],
  "lost": "$any",
  "freed_bytes": "$any",
  "confirm": "$any",
  "url": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Un asset entier : le lien à donner à l'utilisateur

Appel :

```json
{
  "name": "asset_delete",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "target": "asset"
  }
}
```

Résultat :

```json
{
  "deleted": false,
  "removed": [],
  "kept": [],
  "lost": [],
  "freed_bytes": 0,
  "confirm": null,
  "url": "$any",
  "warnings": [
    {
      "code": "asset.delete_on_site",
      "message": "$any",
      "how_to_fix": "$any"
    }
  ]
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
