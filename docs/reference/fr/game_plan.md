# game_plan

[Référence des outils](README.md) / [Jeu (utilisateurs avancés)](game.md)

**Préparer le plan d'un jeu**

> **Aperçu.** Pas encore ouvert à tous : cet outil ne marche que s'il figure dans votre liste. Il peut encore changer.

Prépare un jeu avant de le faire : propose des templates et des kits, puis compose le plan avec vos choix. Rend un travail : job_get. Questions et plans calculés sont gratuits ; avec l'abonnement, ne rien demander. Si des crédits ou une création incluse paieraient, rien ne part : dire le coût, obtenir un oui clair de l'utilisateur, rappeler avec confirm. Recette : mcp/guides/game.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `spend` |
| Coût | Rien à confirmer tant que l'usage de la semaine de l'abonnement paie. Si des crédits ou une création incluse paieraient, le coût est annoncé et rien ne part avant `confirm` |
| Réponse | Un travail, tout de suite : il continue après la réponse. Ou un coût à confirmer : rien n'a été lancé. |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Même effet qu'une fois |
| Depuis la version | 1.0.0 |
| Besoin auquel il répond | Faire d'une idée de jeu un plan qui se suit étape par étape. Connaître le coût d'une génération avant qu'elle soit payée. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `prompt` | `string` | oui | Le jeu avec les mots de l'utilisateur, en entier. Avec scope docs : le sujet. |
| `scope` | `"all" \| "templates" \| "kits" \| "templates+kits" \| "docs"` | non | all par défaut. Une partie seule : des suggestions, gratuites. |
| `mode` | `"full" \| "step"` | non | step : toujours gratuit, avec scope all seulement. full par défaut. |
| `answers` | `object[]` | non | Tous les choix déjà faits. kits : une entrée par kit. Sans view, rien ne peut coûter. |
| `answers[].question_id` | `"engine" \| "view" \| "template" \| "kits" \| "platforms"` | oui | Une question, ou votre propre choix. engine : seul gripforge est ouvert ; godot, unreal, unity : très prochainement, gratuit. |
| `answers[].choice` | `string` | oui | choice d'une option, id d'une suggestion, ou none. |
| `plan` | `string` | non | Son plan, ou celui qu'il a accepté, entier : gardé, jamais réécrit. |
| `assets` | `("generation" \| "community")[]` | non | Absent : les siens et les gratuits de la communauté. \[\] : les officiels seuls. generation : seulement s'il le demande. |
| `sources` | `object` | non | Ce où l'utilisateur permet de puiser. Jamais modifié. |
| `sources.games` | `string[]` | non | game_id de ses jeux. |
| `sources.assets` | `string[]` | non | asset_id de ses assets. |
| `sdk_version` | `string` | non | Comme dans sdk_list ; pour une branche, son build courant. La version courante par défaut. |
| `language` | `string` | non | Langue du plan : deux lettres, en par défaut. |
| `calculated_only` | `boolean` | non | true : toujours gratuit, moins détaillé. |
| `confirm` | `string` | non | Comme dans generation_start : seulement après un oui clair de l'utilisateur au coût de confirmation. |
| `idempotency_key` | `string` | oui | Chaîne unique : nouvelle à chaque demande, à chaque réponse et après un travail en échec ; la même pour confirmer, ou après une erreur sans travail. |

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
| `game.not_a_game` | Aucun plan n'a été fait, et c'est gratuit : la demande ne décrit pas un jeu. Demander à l'utilisateur à quoi il veut jouer, puis rappeler avec une nouvelle idempotency_key. Pour un asset seul, voir generator_list. |
| `game.forbidden_content` | Aucun plan n'a été fait : une partie de la demande réclame un contenu interdit. Le message dit laquelle. Le dire à l'utilisateur, et rappeler sans elle, avec une nouvelle idempotency_key. |
| `game.unknown_choice` | Aucun plan n'a été fait, et c'est gratuit : une réponse n'est pas un des choix. message la nomme et donne ceux qui valent. La corriger, puis rappeler avec une nouvelle idempotency_key. |
| `game.choice_conflict` | Aucun plan n'a été fait, et c'est gratuit : deux choix s'excluent, message dit lesquels. Demander à l'utilisateur lequel garder, puis rappeler avec une nouvelle idempotency_key. |
| `game.sdk_version_unknown` | Aucun plan n'a été fait, et c'est gratuit : cette version du SDK n'existe pas. Ne pas donner sdk_version pour avoir la courante, ou en donner une que montre sdk_list, avec une nouvelle idempotency_key. |
| `game.sdk_unavailable` | Aucun plan n'a été fait, et c'est gratuit : le serveur ne peut pas lire le SDK pour le moment. Réessayer plus tard : même idempotency_key s'il n'y a pas eu de travail, une nouvelle si un travail a échoué. Ou faire le jeu sans plan : doc_get mcp/guides/game. |
| `game.sdk_publishing` | Aucun plan n'a été fait, et c'est gratuit : une version du SDK est en cours de publication. Rappeler dans quelques minutes : même idempotency_key s'il n'y a pas eu de travail, une nouvelle si un travail a échoué. |
| `game.plan_failed` | Dire à l'utilisateur que ce plan n'a pas pu être écrit et qu'il n'est débité de rien. Ne pas relancer de soi-même : proposer un plan calculé, gratuit (calculated_only), ou un autre essai, une nouvelle demande avec une nouvelle idempotency_key. |
| `game_project.git_unavailable` | Donner message à l'utilisateur. S'il dit que les jeux ne sont pas encore ouverts, s'arrêter là : réessayer n'y change rien. Sinon, lire game_list avant de réessayer plus tard : le changement a pu être fait. |
| `game.simpler` | Rien n'est bloqué. Dire à l'utilisateur ce que liste message : les parties du jeu plus simples, ou remises à plus tard. Puis continuer, sans rien demander. |
| `credits.cannot_pay` | Rien n'a été lancé. Donner à l'utilisateur le message et le lien de « url » pour débloquer le compte, puis rappeler avec les mêmes arguments. |
| `credits.payment_changed` | Rien n'a été lancé ni débité : ce qui devait payer a changé pendant le lancement. Rappeler avec les mêmes arguments et la même idempotency_key, sans confirm. S'il y a un coût à confirmer, la réponse l'annonce : le dire à l'utilisateur, et confirmer seulement après son accord. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a, dans la page « Clés d'API » de son compte. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack, projet, jeu ou équipe changés, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list, game_list, member_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Premier appel : des suggestions et ce qu'il faut demander, gratuit

Appel :

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A small castle to explore on foot: find three keys, open the gate, avoid the guard.",
    "calculated_only": true,
    "idempotency_key": "doc-castle-1"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "generation",
    "status": "succeeded",
    "progress": 100,
    "title": "$any",
    "cost": 0,
    "charged": 0,
    "poll_after_s": null,
    "result": {
      "assets": [],
      "values": {
        "schema": "gripforge.game-planned/1",
        "status": "question",
        "engine": "gripforge",
        "plan": {
          "schema": "gripforge.game-plan/2",
          "engine": "gripforge",
          "writtenBy": "calculated",
          "suggestions": {
            "templates": [
              {
                "id": "exploration",
                "title": "$any",
                "why": "$any"
              }
            ],
            "kits": [
              {
                "id": "game.inventory",
                "title": "$any",
                "why": "$any"
              },
              {
                "id": "ai.patrol",
                "title": "$any",
                "why": "$any"
              }
            ]
          },
          "warnings": "$any",
          "unverified": "$any"
        },
        "summary": null,
        "file": {
          "name": "game-plan.json",
          "url": "$any",
          "url_expires_at": "$any",
          "size_bytes": "$any",
          "sha256": "9f2c4be07a1d5386c0e47b92f15d3a688be0c71d24f9a5360b7e81cd45a2f619"
        },
        "question": {
          "question_id": "view",
          "question": "How is the game seen?",
          "options": [
            {
              "choice": "third_person",
              "title": "Behind the character",
              "why": "The user sees their character walk.",
              "recommended": false
            },
            {
              "choice": "first_person",
              "title": "Through their eyes",
              "why": "Closer to the walls and to the guard.",
              "recommended": false
            },
            {
              "choice": "pointer",
              "title": "From above",
              "why": "The user points where to go.",
              "recommended": false
            },
            {
              "choice": "vehicle",
              "title": "In a vehicle",
              "why": "The user drives.",
              "recommended": false
            },
            {
              "choice": "none",
              "title": "No character",
              "why": "Cards, quiz, chess.",
              "recommended": false
            }
          ],
          "remaining": 2
        },
        "questions": [],
        "assumptions": [],
        "later": [],
        "coming_soon": null
      }
    },
    "error": null,
    "studio_url": null,
    "next": null
  },
  "confirmation": null,
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Les choix sont faits : le plan et ses étapes, gratuit

Appel :

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A small castle to explore on foot: find three keys, open the gate, avoid the guard.",
    "answers": [
      {
        "question_id": "view",
        "choice": "third_person"
      },
      {
        "question_id": "template",
        "choice": "exploration"
      },
      {
        "question_id": "kits",
        "choice": "game.inventory"
      },
      {
        "question_id": "kits",
        "choice": "ai.patrol"
      },
      {
        "question_id": "platforms",
        "choice": "web"
      }
    ],
    "calculated_only": true,
    "idempotency_key": "doc-castle-4"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "generation",
    "status": "succeeded",
    "progress": 100,
    "title": "$any",
    "cost": 0,
    "charged": 0,
    "poll_after_s": null,
    "result": {
      "assets": [],
      "values": {
        "schema": "gripforge.game-planned/1",
        "status": "planned",
        "engine": "gripforge",
        "plan": {
          "schema": "gripforge.game-plan/2",
          "engine": "gripforge",
          "writtenBy": "calculated",
          "suggestions": "$any",
          "content": [
            {
              "id": "key",
              "name": "$any",
              "at": "game.items"
            }
          ],
          "steps": [
            {
              "id": "base",
              "title": "$any",
              "goal": "$any",
              "status": "todo",
              "after": [],
              "read": "$any",
              "files": [
                {
                  "path": "project.gripforge",
                  "action": "edit"
                }
              ],
              "done": "$any",
              "install": [
                "core.input"
              ],
              "content": [],
              "project": "$any"
            },
            {
              "id": "keys",
              "title": "$any",
              "goal": "$any",
              "status": "todo",
              "after": [
                "base"
              ],
              "read": "$any",
              "files": [
                {
                  "path": "project.gripforge",
                  "action": "edit"
                }
              ],
              "done": "$any",
              "install": [
                "game.inventory"
              ],
              "content": [
                "key"
              ]
            }
          ],
          "warnings": "$any",
          "unverified": "$any",
          "request": {
            "prompt": "A small castle to explore on foot: find three keys, open the gate, avoid the guard."
          }
        },
        "summary": null,
        "file": {
          "name": "game-plan.json",
          "url": "$any",
          "url_expires_at": "$any",
          "size_bytes": "$any",
          "sha256": "9f2c4be07a1d5386c0e47b92f15d3a688be0c71d24f9a5360b7e81cd45a2f619"
        },
        "question": null,
        "questions": [],
        "assumptions": [
          {
            "id": "platforms",
            "choice": "web",
            "text": "$any"
          }
        ],
        "later": [
          {
            "title": "$any",
            "what": "$any",
            "simpler": false,
            "step": null
          }
        ],
        "coming_soon": null
      }
    },
    "error": null,
    "studio_url": null,
    "next": null
  },
  "confirmation": null,
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Le moteur n'est pas clair : la question vient avant les autres, gratuite

Appel :

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A card duel like the ones made in Unity.",
    "calculated_only": true,
    "idempotency_key": "doc-cards-1"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "generation",
    "status": "succeeded",
    "progress": 100,
    "title": "$any",
    "cost": 0,
    "charged": 0,
    "poll_after_s": null,
    "result": {
      "assets": [],
      "values": {
        "schema": "gripforge.game-planned/1",
        "status": "question",
        "engine": "gripforge",
        "plan": {
          "schema": "gripforge.game-plan/2",
          "engine": "gripforge",
          "writtenBy": "calculated",
          "suggestions": {
            "templates": [],
            "kits": []
          },
          "warnings": "$any",
          "unverified": "$any"
        },
        "summary": null,
        "file": {
          "name": "game-plan.json",
          "url": "$any",
          "url_expires_at": "$any",
          "size_bytes": "$any",
          "sha256": "9f2c4be07a1d5386c0e47b92f15d3a688be0c71d24f9a5360b7e81cd45a2f619"
        },
        "question": {
          "question_id": "engine",
          "question": "Which engine is this game for?",
          "options": [
            {
              "choice": "gripforge",
              "title": "GripForge",
              "why": "Available: this plan is made for it.",
              "recommended": true
            },
            {
              "choice": "unity",
              "title": "Unity",
              "why": "Coming very soon: no plan is possible today.",
              "recommended": false
            }
          ],
          "remaining": 3
        },
        "questions": [],
        "assumptions": [],
        "later": [],
        "coming_soon": null
      }
    },
    "error": null,
    "studio_url": null,
    "next": null
  },
  "confirmation": null,
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Pas à pas : la vue est connue, le plan tient, il reste une question

Appel :

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A little farm game, calm, with animals to feed.",
    "mode": "step",
    "answers": [
      {
        "question_id": "view",
        "choice": "pointer"
      },
      {
        "question_id": "kits",
        "choice": "none"
      }
    ],
    "idempotency_key": "doc-farm-2"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "generation",
    "status": "succeeded",
    "progress": 100,
    "title": "$any",
    "cost": 0,
    "charged": 0,
    "poll_after_s": null,
    "result": {
      "assets": [],
      "values": {
        "schema": "gripforge.game-planned/1",
        "status": "planned",
        "engine": "gripforge",
        "plan": {
          "schema": "gripforge.game-plan/2",
          "engine": "gripforge",
          "writtenBy": "calculated",
          "steps": [
            {
              "id": "base",
              "title": "$any",
              "goal": "$any",
              "status": "todo",
              "after": [],
              "read": "$any",
              "files": [
                {
                  "path": "project.gripforge",
                  "action": "edit"
                }
              ],
              "done": "$any"
            }
          ],
          "warnings": "$any",
          "unverified": "$any",
          "suggestions": "$any"
        },
        "summary": null,
        "file": {
          "name": "game-plan.json",
          "url": "$any",
          "url_expires_at": "$any",
          "size_bytes": "$any",
          "sha256": "9f2c4be07a1d5386c0e47b92f15d3a688be0c71d24f9a5360b7e81cd45a2f619"
        },
        "question": null,
        "questions": [
          {
            "question_id": "platforms",
            "question": "Where is it played?",
            "options": [
              {
                "choice": "web",
                "title": "In the browser",
                "why": "Nothing to install.",
                "recommended": true
              },
              {
                "choice": "web+mobile",
                "title": "Browser and phone",
                "why": "Bigger buttons, lighter scenes.",
                "recommended": false
              }
            ]
          }
        ],
        "assumptions": [],
        "later": [],
        "coming_soon": null
      }
    },
    "error": null,
    "studio_url": null,
    "next": null
  },
  "confirmation": null,
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Le plan rédigé pour ce jeu, une option : le coût est annoncé, rien ne part

Appel :

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A small castle to explore on foot: find three keys, open the gate, avoid the guard.",
    "assets": [
      "community"
    ],
    "answers": [
      {
        "question_id": "view",
        "choice": "third_person"
      },
      {
        "question_id": "kits",
        "choice": "game.inventory"
      }
    ],
    "idempotency_key": "doc-castle-2",
    "sources": {
      "games": [
        "$fixture.game"
      ],
      "assets": [
        "$fixture.asset3d"
      ]
    }
  }
}
```

Résultat :

```json
{
  "job": null,
  "confirmation": {
    "pays": "credits",
    "credits": 3,
    "units": null,
    "out_of_pack": [],
    "confirm": "$any"
  },
  "warnings": [
    {
      "code": "game.platform_web",
      "message": "$any",
      "how_to_fix": "$any"
    }
  ]
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### L'utilisateur a dit oui : le même appel, avec confirm

Appel :

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A small castle to explore on foot: find three keys, open the gate, avoid the guard.",
    "assets": [
      "community"
    ],
    "answers": [
      {
        "question_id": "view",
        "choice": "third_person"
      },
      {
        "question_id": "kits",
        "choice": "game.inventory"
      }
    ],
    "confirm": "$fixture.confirmPlan",
    "idempotency_key": "doc-castle-2",
    "sources": {
      "games": [
        "$fixture.game"
      ],
      "assets": [
        "$fixture.asset3d"
      ]
    }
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
    "cost": 3,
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
  "warnings": [
    {
      "code": "game.platform_web",
      "message": "$any",
      "how_to_fix": "$any"
    }
  ]
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Un abonné donne son propre plan à compléter : l'usage de la semaine paie, il part tout de suite

Appel :

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "Complete my plan.",
    "plan": "1. A harbour at night. 2. A boat to repair. 3. The storm, then the end.",
    "assets": [
      "generation",
      "community"
    ],
    "language": "en",
    "answers": [
      {
        "question_id": "view",
        "choice": "third_person"
      },
      {
        "question_id": "platforms",
        "choice": "web+desktop"
      }
    ],
    "idempotency_key": "doc-harbour-1",
    "sources": {
      "games": [
        "$fixture.game"
      ],
      "assets": [
        "$fixture.asset3d"
      ]
    }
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
  "warnings": "$any"
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Les kits seulement, pour une version du SDK : trop long pour être rendu ici, un résumé et le fichier

Appel :

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A racing game with twelve cars, weather, a garage and four championships.",
    "scope": "kits",
    "sdk_version": "v1.2.0",
    "idempotency_key": "doc-race-1"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "generation",
    "status": "succeeded",
    "progress": 100,
    "title": "$any",
    "cost": 0,
    "charged": 0,
    "poll_after_s": null,
    "result": {
      "assets": [],
      "values": {
        "schema": "gripforge.game-planned/1",
        "status": "planned",
        "engine": "gripforge",
        "plan": null,
        "summary": {
          "title": "$any",
          "steps": [],
          "decisions": [],
          "templates": [],
          "kits": [],
          "optional_kits": [
            "$any"
          ],
          "suggestions": {
            "templates": [],
            "kits": [
              {
                "id": "$any",
                "title": "$any",
                "why": "$any"
              }
            ]
          },
          "warnings": [
            {
              "code": "$any",
              "message": "$any"
            }
          ]
        },
        "file": {
          "name": "game-plan.json",
          "url": "$any",
          "url_expires_at": "$any",
          "size_bytes": "$any",
          "sha256": "9f2c4be07a1d5386c0e47b92f15d3a688be0c71d24f9a5360b7e81cd45a2f619"
        },
        "question": null,
        "questions": [],
        "assumptions": [],
        "later": [],
        "coming_soon": null
      }
    },
    "error": null,
    "studio_url": null,
    "next": null
  },
  "confirmation": null,
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.

### Un autre moteur : très prochainement, gratuit

Appel :

```json
{
  "name": "game_plan",
  "arguments": {
    "prompt": "A small castle to explore on foot: find three keys, open the gate, avoid the guard.",
    "answers": [
      {
        "question_id": "engine",
        "choice": "unity"
      }
    ],
    "idempotency_key": "doc-castle-3"
  }
}
```

Résultat :

```json
{
  "job": {
    "id": "$any",
    "kind": "generation",
    "status": "succeeded",
    "progress": 100,
    "title": "$any",
    "cost": 0,
    "charged": 0,
    "poll_after_s": null,
    "result": {
      "assets": [],
      "values": {
        "schema": "gripforge.game-planned/1",
        "status": "coming_soon",
        "engine": "unity",
        "plan": null,
        "summary": null,
        "file": null,
        "question": null,
        "questions": [],
        "assumptions": [],
        "later": [],
        "coming_soon": {
          "message": "$any",
          "next": [
            {
              "id": "gamekits",
              "title": "$any",
              "engine": "gripforge"
            },
            {
              "id": "export_assets",
              "title": "$any"
            }
          ]
        }
      }
    },
    "error": null,
    "studio_url": null,
    "next": null
  },
  "confirmation": null,
  "warnings": []
}
```

`$any` remplace n'importe quelle valeur.
