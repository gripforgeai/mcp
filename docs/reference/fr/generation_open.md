# generation_open

[Référence des outils](README.md) / [Créer](create.md)

**Ouvrir une page Créer**

Ouvre la page du site qui crée un modèle, une texture, un ciel, une animation, un HUD, un thème de HUD ou un effet visuel, ses réglages déjà choisis. Rien n'est lancé ni débité : l'utilisateur vérifie, puis lance lui-même. Un texte n'est jamais mis dans l'adresse : un avertissement nomme ce qui reste à saisir. Pour lancer soi-même, prendre generation_start.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `read` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Même effet qu'une fois |
| Depuis la version | 1.0.0 |
| Page du site | Créer un modèle 3D, Créer une texture ou un ciel, Créer une animation, Créer un HUD, Créer un thème de HUD, Créer un VFX |
| Besoin auquel il répond | Ouvrir la page d'une génération avec ses réglages déjà remplis. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `generator` | `"model3d.generate" \| "image.generate" \| "texture.generate" \| "sky.generate" \| "hud.concept" \| "hud.detect" \| "hud.theme" \| "animation.generate" \| "vfx.generate"` | oui | Générateur dont la page est ouverte. |
| `params` | `object` | non | Réglages à choisir, nommés comme dans generator_get, ou listés pour sa page : doc_search « réglages créer ». Absent : ceux de la page. |
| `asset_id` | `string` | non | Image de départ (model3d.generate, hud.detect), ou asset dont reprendre les réglages (texture.generate, sky.generate). Autres : validation.failed. |
| `job_id` | `string` | non | Génération de ce générateur à revoir, donnée seule : model3d.generate, image.generate, hud.concept, hud.detect ou hud.theme. Autres : validation.failed. |

### Réglages de chaque page

- [Créer un modèle 3D : réglages](settings-create.md)
- [Créer une texture ou un ciel : réglages](settings-create-texture.md)
- [Créer un HUD : réglages](settings-create-hud.md)
- [Créer un thème de HUD : réglages](settings-create-theme.md)
- [Créer une animation : réglages](settings-create-animation.md)
- [Créer un VFX : réglages](settings-create-vfx.md)

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `url` | `string` | oui | Page à ouvrir, pour l'utilisateur. GripForge l'écrit : ne jamais en fabriquer ni en changer une. |
| `opened` | `"link" \| "window"` | oui | window : déjà à l'écran de l'utilisateur. link : donner url à l'utilisateur. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `generation.unknown_option` | Ce générateur n'existe pas. Lire les identifiants avec generator_list. |
| `generation.invalid_params` | Corriger les paramètres listés dans « fields », chacun par son chemin (exemple : /params/type). generator_get donne le schéma exact de ce générateur. |
| `generation.option_inactive` | Ce générateur n'est pas disponible pour le moment. En choisir un autre avec generator_list. |
| `asset.not_found` | Cet asset n'existe pas dans l'espace de cette clé. Lire son asset_id avec asset_search, puis rappeler. |
| `job.not_found` | Lire les identifiants actuels avec job_list, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |

## Exemples

### Un modèle 3D, prêt à lancer depuis une image

Appel :

```json
{
  "name": "generation_open",
  "arguments": {
    "generator": "model3d.generate",
    "params": {
      "type": "object",
      "profil": "standard"
    },
    "asset_id": "$fixture.concept"
  }
}
```

Résultat :

```json
{
  "url": "$any",
  "opened": "link",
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

### Un HUD : le texte reste à l'utilisateur

Appel :

```json
{
  "name": "generation_open",
  "arguments": {
    "generator": "hud.concept",
    "params": {
      "prompt": "A wooden health bar",
      "variantes": "3",
      "design": "free"
    }
  }
}
```

Résultat :

```json
{
  "url": "$any",
  "opened": "link",
  "warnings": [
    {
      "code": "page.login_required",
      "message": "$any",
      "how_to_fix": "$any"
    },
    {
      "code": "page.not_filled",
      "message": "$any",
      "how_to_fix": "$any"
    }
  ]
}
```

`$any` remplace n'importe quelle valeur.

### Un effet visuel : sa page ne prend aucun réglage, le texte reste à l'utilisateur

Appel :

```json
{
  "name": "generation_open",
  "arguments": {
    "generator": "vfx.generate",
    "params": {
      "prompt": "Blue sparks that burst from the ground"
    }
  }
}
```

Résultat :

```json
{
  "url": "$any",
  "opened": "link",
  "warnings": [
    {
      "code": "page.login_required",
      "message": "$any",
      "how_to_fix": "$any"
    },
    {
      "code": "page.not_filled",
      "message": "$any",
      "how_to_fix": "$any"
    }
  ]
}
```

`$any` remplace n'importe quelle valeur.

### Les éléments trouvés dans une image de HUD, revus dans leur page

Appel :

```json
{
  "name": "generation_open",
  "arguments": {
    "generator": "hud.detect",
    "job_id": "$fixture.detectGeneration"
  }
}
```

Résultat :

```json
{
  "url": "$any",
  "opened": "link",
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
