# generation_start

[Référence des outils](README.md) / [Créer](create.md)

**Lancer une génération**

> **Prévu.** Cet outil n'est pas encore disponible.

Lance une génération ou un traitement d'asset (modèle 3D, texture, ciel, animation, HUD, rig, LOD). Peut coûter des crédits : passer le max_cost rendu par generation_quote. Rend un travail tout de suite ; le lire avec job_get.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `spend` |
| Coût | Peut coûter des crédits, jamais plus que `max_cost` |
| Réponse | Un travail, tout de suite. Il continue après la réponse. |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Même effet qu'une fois |
| Depuis la version | 1.0.0 |
| Page du site | Créer un modèle 3D, Créer une texture ou un ciel, Créer une animation, Créer un HUD, Studio Modèle 3D, Studio Texture et ciel, Studio Animation, Studio HUD, Studio Thème de HUD |
| Besoin auquel il répond | Lancer une génération et la suivre. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `generator` | `string` | oui | Identifiant du générateur, lu dans generator_list. Exemple : model3d.generate. |
| `params` | `object` | oui | Paramètres de ce générateur. Leur schéma vient de generator_get. |
| `max_cost` | `number` | oui | Coût maximal accepté, en crédits : recopier max_cost de generation_quote. Rien ne démarre au-dessus. |
| `idempotency_key` | `string` | oui | Une chaîne unique. Même clé = même travail, jamais débité deux fois. |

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
| `generation.unknown_option` | Ce générateur n'existe pas. Lire les identifiants avec generator_list. |
| `generation.invalid_params` | Corriger les paramètres listés dans « fields ». generator_get donne le schéma exact de ce générateur. |
| `generation.option_inactive` | Ce générateur n'est pas disponible pour le moment. En choisir un autre avec generator_list. |
| `generation.category_unavailable` | Rien n'a été lancé : la catégorie qui doit recevoir le résultat n'est pas disponible pour le moment. Le dire à l'utilisateur, et réessayer plus tard. |
| `cost.over_max` | Rien n'a été lancé. Montrer à l'utilisateur le coût donné dans le message et obtenir son accord, puis rappeler avec max_cost : {max_cost}. |
| `credits.cannot_pay` | Rien n'a été lancé. Donner à l'utilisateur le message et le lien de « url » pour débloquer le compte, puis rappeler avec les mêmes arguments. |
| `disk_usage.over` | Le stockage du compte dépasse sa limite. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans la page Compte de https://gripforge.ai. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Ce service n'est pas disponible pour le moment et rien n'a été débité. Le dire à l'utilisateur et réessayer plus tard. |

## Exemples

### Mettre un modèle au format jeu (gratuit)

Appel :

```json
{
  "name": "generation_start",
  "arguments": {
    "generator": "model3d.etalon",
    "params": {
      "assetId": "$fixture.asset3d"
    },
    "max_cost": 0,
    "idempotency_key": "doc-etalon-1"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "generation",
    "status": "queued",
    "progress": 0,
    "cost": 0
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Un modèle 3D depuis une image de concept

Appel :

```json
{
  "name": "generation_start",
  "arguments": {
    "generator": "model3d.generate",
    "params": {
      "image": "$fixture.concept",
      "type": "object",
      "profil": "standard"
    },
    "max_cost": 10,
    "idempotency_key": "doc-well-1"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "generation",
    "status": "queued",
    "progress": 0,
    "cost": 10,
    "charged": 0
  },
  "warnings": "$any"
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
