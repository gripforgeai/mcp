# studio_open

[Référence des outils](README.md) / [Studios](studios.md)

**Ouvrir un studio**

Ouvre un asset à la main : modèle 3D, texture, ciel, animation, HUD, thème, effet visuel. Donner url à l'utilisateur sauf si opened = window. Certains s'ouvrent sans connexion : job_get dit ce qui est enregistré ou montré. Onglet place : il montre un endroit (image, texture, modèle). Onglet face : personnage ; animation : riggé. Squelette, taille, LOD sans la main ou sans écran : generator_list.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `write` |
| Coût | Gratuit |
| Réponse | Un travail, tout de suite. Il continue après la réponse. |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Page du site | Studio seul dans sa page, Studio pour montrer un endroit, Studio Modèle 3D, Studio Texture et ciel, Studio Animation, Studio HUD, Studio Thème de HUD, Studio VFX |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | oui | Asset de l'espace de cette clé, lu dans asset_search. |
| `tab` | `"preview" \| "mesh" \| "texture" \| "rig" \| "face" \| "dressing" \| "animation" \| "export" \| "pinceau" \| "cartes" \| "phrase" \| "edit" \| "request" \| "settings" \| "code" \| "colors" \| "shapes" \| "texts" \| "icons" \| "editor" \| "source" \| "place"` | non | Onglet à montrer en premier, du studio de cet asset : doc_search « réglages du studio ». place : l'utilisateur montre un endroit. |
| `version` | `integer` | non | Version à ouvrir. Absent : la plus récente, la seule que dressing et edit ouvrent : une autre rend validation.failed. |
| `settings` | `object` | non | Vue et réglages déjà en place. Leurs valeurs, par studio et onglet : doc_search « réglages du studio ». Exemple : {"light": "sunset"}. |
| `settings.*` | `string \| number \| boolean \| any[] \| object` | non |  |

### Réglages de chaque page

- [Studio Modèle 3D : réglages](settings-studio-3d.md)
- [Studio Texture et ciel : réglages](settings-studio-texture.md)
- [Studio Animation : réglages](settings-studio-animation.md)
- [Studio HUD : réglages](settings-studio-hud.md)
- [Studio Thème de HUD : réglages](settings-studio-theme.md)
- [Studio VFX : réglages](settings-studio-vfx.md)
- [Studio pour montrer un endroit : réglages](settings-studio-place.md)

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `job` | `object \| null` | oui | Suit ce que fait l'utilisateur. Null quand GripForge ne peut pas suivre cette page. |
| `job.id` | `string` | oui | À passer dans job_id. |
| `job.kind` | `"generation" \| "import" \| "studio"` | oui |  |
| `job.status` | `"queued" \| "running" \| "waiting_user" \| "succeeded" \| "failed" \| "cancelled"` | oui |  |
| `job.progress` | `number \| null` | oui |  |
| `job.title` | `string \| null` | non | Nom pour l'utilisateur. |
| `job.cost` | `number \| null` | non | Coût en crédits. Null quand le compte ne voit pas de coût. |
| `job.charged` | `number \| null` | non | Crédits réellement débités, rien pour un échec. Null quand l'abonnement paie. |
| `job.poll_after_s` | `number \| null` | non | Secondes à attendre avant job_get. Null quand le travail est fini. |
| `job.created_at` | `string` | non | Quand il a été demandé : ISO 8601, UTC. |
| `job.result` | `object \| null` | non |  |
| `job.result.assets` | `object[]` | oui |  |
| `job.result.assets[].asset_id` | `string` | oui |  |
| `job.result.assets[].version` | `integer \| null` | non |  |
| `job.result.assets[].name` | `string` | oui |  |
| `job.result.assets[].category` | `string` | oui | 3d, texture, sky, hud, animation… |
| `job.result.assets[].studio_url` | `string \| null` | non |  |
| `job.result.assets[].proposal` | `boolean` | non | Vrai pour une image générée qui n'est pas encore gardée. |
| `job.result.values` | `object` | non | Ce qui a été fait ou trouvé à la place d'un asset, ou montré par l'utilisateur. Exemple : un thème de HUD, les conseils d'une analyse, un endroit montré. |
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
| `url` | `string` | oui | Page à ouvrir, pour l'utilisateur. GripForge l'écrit : ne jamais en fabriquer ni en changer une. |
| `opened` | `"link" \| "window"` | oui | window : déjà à l'écran de l'utilisateur. link : donner url à l'utilisateur. |
| `expires_at` | `string \| null` | oui | Quand url cesse de marcher (ISO 8601). Null pour une page normale du site. |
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
| `asset.version_not_ready` | Cette version est encore en préparation, ou sa préparation a échoué. Lire son état avec asset_get, puis utiliser une version prête. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |

## Exemples

### Laisser l'utilisateur peindre un modèle

Appel :

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "tab": "texture",
    "settings": {
      "light": "sunset"
    }
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "studio",
    "status": "waiting_user",
    "progress": null,
    "poll_after_s": 30
  },
  "url": "$any",
  "opened": "link",
  "expires_at": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Montrer un modèle et ses mouvements

Appel :

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "tab": "preview"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "studio",
    "status": "waiting_user",
    "progress": null,
    "poll_after_s": 30
  },
  "url": "$any",
  "opened": "link",
  "expires_at": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Laisser l'utilisateur modifier les mouvements d'une animation

Appel :

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.animation",
    "tab": "edit"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "studio",
    "status": "waiting_user",
    "progress": null,
    "poll_after_s": 30
  },
  "url": "$any",
  "opened": "link",
  "expires_at": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Demander à l'utilisateur de montrer un endroit d'un modèle

Appel :

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "tab": "place"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "studio",
    "status": "waiting_user",
    "progress": null,
    "poll_after_s": 30
  },
  "url": "$any",
  "opened": "link",
  "expires_at": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Montrer comment une texture se répète

Appel :

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.texture",
    "version": 1,
    "settings": {
      "seamless": true,
      "tile": 2
    }
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "studio",
    "status": "waiting_user",
    "progress": null,
    "poll_after_s": 30
  },
  "url": "$any",
  "opened": "link",
  "expires_at": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Un HUD, sans onglet : la page normale du site, sur la demande, et aucun travail

Appel :

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.hud"
  }
}
```

Résultat :

```json
{
  "job": null,
  "url": "$any",
  "opened": "link",
  "expires_at": null,
  "warnings": [
    {
      "code": "page.login_required",
      "message": "$any",
      "how_to_fix": "$any"
    }
  ]
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Laisser l'utilisateur modifier un effet visuel

Appel :

```json
{
  "name": "studio_open",
  "arguments": {
    "asset_id": "$fixture.vfx",
    "tab": "editor"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "studio",
    "status": "waiting_user",
    "progress": null,
    "poll_after_s": 30
  },
  "url": "$any",
  "opened": "link",
  "expires_at": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
