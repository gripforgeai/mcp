# game_publish

[Référence des outils](README.md) / [Jeu (utilisateurs avancés)](game.md)

**Publier un jeu**

> **Aperçu.** Pas encore ouvert à tous : cet outil ne marche que s'il figure dans votre liste. Il peut encore changer.

Publie un jeu tel qu'il est maintenant : une version numérotée, une seule archive avec les cibles demandées. Toujours en crédits : dire le coût, donné par cible, obtenir un oui clair de l'utilisateur, puis rappeler avec confirm. Puis job_get ; web prête : proposer game_save share, la mise en ligne, gratuite. Recette : mcp/guides/game.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `spend` |
| Coût | Rien à confirmer tant que l'usage de la semaine de l'abonnement paie. Si des crédits ou une création incluse paieraient, le coût est annoncé et rien ne part avant `confirm` |
| Réponse | Un travail, tout de suite : il continue après la réponse. Ou un coût à confirmer : rien n'a été lancé. |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Besoin auquel il répond | Publier le jeu et obtenir un lien. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `game_id` | `string` | oui | Lu dans game_list. |
| `targets` | `("web" \| "windows" \| "macos" \| "linux" \| "apk" \| "aab" \| "server")[]` | oui | Seulement celles que l'utilisateur demande, parmi les available de game_list. apk, aab : Android. server : son serveur en ligne. |
| `confirm` | `string` | non | Comme dans generation_start, pour 15 minutes : seulement après un oui clair de l'utilisateur au coût. |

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
| `game_project.not_found` | Aucun jeu n'a ce game_id dans l'espace de cette clé. Lire game_list, aussi avec trashed, et demander à l'utilisateur lequel il veut. |
| `game_project.trashed` | Ce jeu est à la corbeille. Demander à l'utilisateur s'il faut l'en sortir : game_save, commande restore. |
| `revision_stale` | Le jeu a changé depuis que l'utilisateur l'a vu. Le relire avec game_list, montrer ce qui est nouveau, et redemander avant de rappeler avec son nouveau head. |
| `game_project.git_unavailable` | Donner message à l'utilisateur. S'il dit que les jeux ne sont pas encore ouverts, s'arrêter là : réessayer n'y change rien. Sinon, lire game_list avant de réessayer plus tard : le changement a pu être fait. |
| `disk_usage.over` | Le stockage du compte dépasse sa limite. Demander à l'utilisateur de libérer de la place ou d'en prendre plus, puis rappeler. |
| `game.export_soon` | Cette cible arrive bientôt. Le dire à l'utilisateur, sans donner de date, et proposer celles qui sont available dans game_list. |
| `game.export_no_server` | Ce jeu n'a pas de serveur, il n'y a donc pas de serveur à construire, et rien n'a été lancé. Le dire à l'utilisateur ; les autres cibles n'en ont pas besoin. |
| `game.export_server_late` | La version web de ce jeu a été construite sans son serveur : les deux doivent être construits ensemble, et rien n'a été lancé ni débité. Le dire à l'utilisateur et, s'il le veut, rappeler game_publish avec web et server : le coût des deux est dit d'abord. |
| `game.export_not_online` | Ce jeu a un serveur, et une version à installer doit savoir où le joindre. Si sa construction avait commencé, ses crédits sont rendus. Mettre d'abord le jeu en ligne, par share de game_save si l'utilisateur est d'accord, puis redemander cette cible. |
| `game.export_no_price` | Cette cible n'a pas encore de prix, elle ne peut donc pas être demandée. Le dire à l'utilisateur : elle n'est pas gratuite, et il n'y a pas de date. Proposer celles qui sont available dans game_list. |
| `game.export_service_down` | Le service de construction est injoignable pour le moment. Le dire à l'utilisateur, et relire game_list plus tard : ne pas renvoyer la demande en boucle. |
| `credits.cannot_pay` | Rien n'a été lancé. Donner à l'utilisateur le message et le lien de « url » pour débloquer le compte, puis rappeler avec les mêmes arguments. |
| `credits.payment_changed` | Rien n'a été lancé ni débité : ce qui devait payer a changé pendant le lancement. Rappeler avec les mêmes arguments et la même idempotency_key, sans confirm. S'il y a un coût à confirmer, la réponse l'annonce : le dire à l'utilisateur, et confirmer seulement après son accord. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a, dans la page « Clés d'API » de son compte. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack, projet, jeu ou équipe changés, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list, game_list, member_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Le coût de deux cibles : rien n'est lancé

Appel :

```json
{
  "name": "game_publish",
  "arguments": {
    "game_id": "$fixture.game",
    "targets": [
      "web",
      "windows"
    ]
  }
}
```

Résultat :

```json
{
  "job": null,
  "confirmation": {
    "pays": "credits",
    "credits": "$any",
    "units": null,
    "out_of_pack": [],
    "parts": [
      {
        "part": "web",
        "credits": "$any"
      },
      {
        "part": "windows",
        "credits": "$any"
      }
    ],
    "confirm": "$any"
  },
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### L'utilisateur a dit oui

Appel :

```json
{
  "name": "game_publish",
  "arguments": {
    "game_id": "$fixture.game",
    "targets": [
      "web",
      "windows"
    ],
    "confirm": "$fixture.confirm"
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
    "cost": "$any",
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
