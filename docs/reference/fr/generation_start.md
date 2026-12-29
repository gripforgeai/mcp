# generation_start

[Référence des outils](README.md) / [Créer](create.md)

**Lancer une génération**

Lance une génération ou un traitement de generator_list. Part aussitôt si cela ne coûte rien ou si l'usage de la semaine de l'abonnement paie : ne rien demander. Si des crédits ou une création incluse paieraient, rien ne part : dire le coût de confirmation, obtenir un oui clair de l'utilisateur, rappeler avec confirm. Recette : mcp/guides/generate.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `spend` |
| Coût | Rien à confirmer tant que l'usage de la semaine de l'abonnement paie. Si des crédits ou une création incluse paieraient, le coût est annoncé et rien ne part avant `confirm` |
| Réponse | Un travail, tout de suite : il continue après la réponse. Ou un coût à confirmer : rien n'a été lancé. |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Même effet qu'une fois |
| Depuis la version | 1.0.0 |
| Page du site | Créer un modèle 3D, Créer une texture ou un ciel, Créer une animation, Créer un HUD, Studio Modèle 3D, Studio Texture et ciel, Studio Animation, Studio HUD, Studio Thème de HUD |
| Besoin auquel il répond | Connaître le coût d'une génération avant qu'elle soit payée. Lancer une génération et la suivre. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `generator` | `string` | oui | Identifiant du générateur, lu dans generator_list. Exemple : model3d.generate. |
| `params` | `object` | oui | Paramètres de ce générateur : generator_get donne leur schéma. versionId prend un version_id d'asset_get ; absent : la dernière version prête. |
| `confirm` | `string` | non | Seulement après une réponse qui porte confirmation, et un oui clair de l'utilisateur à ce coût : sa valeur confirm. Un oui vaut un lancement, une heure. |
| `idempotency_key` | `string` | oui | Une chaîne unique, la même dans l'appel qui confirme. Même clé = même travail, jamais débité deux fois. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `job` | `object \| null` | oui | Null : rien de lancé, voir confirmation. cost, charged : en crédits, null si l'abonnement paie ; échec non débité. next : le prochain appel, outil et args. |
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
| `confirmation` | `object \| null` | oui | Un coût à annoncer à l'utilisateur avant tout lancement. Null quand le travail a été lancé. |
| `confirmation.pays` | `"credits" \| "included"` | oui | credits : les crédits achetés. included : une création donnée par l'abonnement ou achetée dans un pack. |
| `confirmation.credits` | `number \| null` | oui | Crédits achetés que cela coûte, jamais débité au-delà : dire « N crédits ». Null si une création incluse paie. |
| `confirmation.units` | `object \| null` | oui | Créations incluses que cela coûte : dire « 1 modèle, reste 4 sur 5 ». Null si les crédits paient. |
| `confirmation.units.kind` | `string` | oui | models, concepts (un par image), textures, animations, vfx, huds… |
| `confirmation.units.count` | `integer` | oui | Combien cela en prend. |
| `confirmation.units.left` | `integer` | oui | Restantes maintenant, avant ce lancement. |
| `confirmation.units.total` | `integer` | oui | Sur combien. |
| `confirmation.out_of_pack` | `string[]` | oui | Options demandées qui empêchent une création incluse de payer. |
| `confirmation.confirm` | `string` | oui | Après un oui clair de l'utilisateur à ce coût, rappeler avec les mêmes arguments et cette valeur. |
| `confirmation.parts` | `object[]` | non | Le prix de chaque chose, quand plusieurs se paient à la fois. |
| `confirmation.parts[].part` | `string` | oui |  |
| `confirmation.parts[].credits` | `number` | oui |  |
| `confirmation.notes` | `object` | non | Ce que le jeu n'aura pas comme demandé. Le dire avant le oui. |
| `confirmation.notes.simplified` | `string[]` | oui |  |
| `confirmation.notes.postponed` | `string[]` | oui |  |
| `confirmation.notes.assumed` | `string[]` | oui |  |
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
| `generation.category_unavailable` | Rien n'a été lancé : la catégorie qui doit recevoir le résultat n'est pas disponible pour le moment. Le dire à l'utilisateur, et réessayer plus tard. |
| `game.simpler` | Rien n'est bloqué, et le travail est lancé. Dire à l'utilisateur ce que liste message : les parties du jeu plus simples, ou remises à plus tard. Puis continuer, sans rien demander. |
| `credits.cannot_pay` | Rien n'a été lancé. Donner à l'utilisateur le message et le lien de « url » pour débloquer le compte, puis rappeler avec les mêmes arguments. |
| `credits.payment_changed` | Rien n'a été lancé ni débité : ce qui devait payer a changé pendant le lancement. Rappeler avec les mêmes arguments et la même idempotency_key, sans confirm. S'il y a un coût à confirmer, la réponse l'annonce : le dire à l'utilisateur, et confirmer seulement après son accord. |
| `disk_usage.over` | Le stockage du compte dépasse sa limite. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a, dans la page « Clés d'API » de son compte. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack, projet, jeu ou équipe changés, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list, game_list, member_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Mettre un modèle au format jeu : gratuit, il part tout de suite

Appel :

```json
{
  "name": "generation_start",
  "arguments": {
    "generator": "model3d.etalon",
    "params": {
      "assetId": "$fixture.asset3d"
    },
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
  "confirmation": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Un abonné : l'usage de la semaine paie, il part tout de suite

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
    "idempotency_key": "doc-well-usage-1"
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
    "title": "$any",
    "cost": null,
    "charged": null,
    "poll_after_s": 20,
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
  "confirmation": null,
  "warnings": "$any"
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Des crédits paieraient : le coût est annoncé, rien ne part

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
    "idempotency_key": "doc-well-1"
  }
}
```

Résultat :

```json
{
  "job": null,
  "confirmation": {
    "pays": "credits",
    "credits": 10,
    "units": null,
    "out_of_pack": [],
    "confirm": "$any"
  },
  "warnings": "$any"
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### L'utilisateur a dit oui à 10 crédits : le même appel, avec confirm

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
    "confirm": "$fixture.confirmCredits",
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
    "title": "$any",
    "cost": 10,
    "charged": 0,
    "poll_after_s": 20,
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
  "confirmation": null,
  "warnings": "$any"
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Un modèle acheté dans un pack paierait : 1 modèle, reste 5 sur 5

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
    "idempotency_key": "doc-well-pack-1"
  }
}
```

Résultat :

```json
{
  "job": null,
  "confirmation": {
    "pays": "included",
    "credits": null,
    "units": {
      "kind": "models",
      "count": 1,
      "left": 5,
      "total": 5
    },
    "out_of_pack": [],
    "confirm": "$any"
  },
  "warnings": "$any"
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Une option que le pack ne couvre pas : des crédits paieraient

Appel :

```json
{
  "name": "generation_start",
  "arguments": {
    "generator": "model3d.generate",
    "params": {
      "image": "$fixture.concept",
      "type": "object",
      "profil": "standard",
      "options": [
        "finesse=ultra"
      ]
    },
    "idempotency_key": "doc-well-pack-2"
  }
}
```

Résultat :

```json
{
  "job": null,
  "confirmation": {
    "pays": "credits",
    "credits": 13,
    "units": null,
    "out_of_pack": [
      "finesse=ultra"
    ],
    "confirm": "$any"
  },
  "warnings": "$any"
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
