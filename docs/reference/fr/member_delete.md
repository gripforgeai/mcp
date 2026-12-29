# member_delete

[Référence des outils](README.md) / [Espace](space.md)

**Retirer un membre ou annuler une invitation**

Retire un membre de l'espace de cette clé : il en perd l'accès aussitôt. Ou annule une invitation : son lien ne marche plus. Deux temps : sans confirm, rien n'est fait et la réponse dit qui serait retiré. La montrer, obtenir un oui clair de l'utilisateur, puis rappeler avec son confirm. À chaque fois. Le propriétaire n'est jamais retiré. Recette : mcp/guides/team.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `team` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Supprime ou arrête quelque chose |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Page du site | Équipe |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `member_id` | `string` | non | Membre à retirer, lu dans member_list. Jamais le propriétaire, ni le compte de cette clé. Pas avec invitation_id. |
| `invitation_id` | `string` | non | Invitation à annuler, en attente ou expirée, lue dans member_list. Pas avec member_id. |
| `confirm` | `string` | non | Absent : un aperçu. Pour retirer : le confirm de l'aperçu accepté par l'utilisateur, de 10 minutes au plus, avec les mêmes arguments. Vide : refusé. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `deleted` | `boolean` | oui | false : un aperçu, rien n'a été retiré. true : le membre est sorti de l'espace, ou l'invitation est annulée. |
| `member` | `object \| null` | oui | Le membre retiré, ou qui le serait. Null pour une invitation. |
| `member.member_id` | `string` | oui |  |
| `member.email` | `string` | oui |  |
| `member.name` | `string \| null` | oui |  |
| `member.role` | `"owner" \| "admin" \| "member"` | oui | owner : un par espace, il le paie. admin : gère le nom, les membres et les invitations. member : utilise l'espace. |
| `invitation` | `object \| null` | oui | L'invitation annulée, ou qui le serait. Null pour un membre. |
| `invitation.invitation_id` | `string` | oui |  |
| `invitation.email` | `string` | oui |  |
| `invitation.role` | `"admin" \| "member"` | oui | Rôle que la personne reçoit quand elle accepte. |
| `invitation.status` | `"pending" \| "expired"` | oui | expired : son lien ne marche plus. member_save avec invitation_id en envoie un nouveau. |
| `invitation.expires_at` | `string` | oui | Quand son lien cesse de marcher (ISO 8601) : 7 jours après son envoi. |
| `confirm` | `string \| null` | oui | Aperçu : ce qu'il faut renvoyer pour retirer exactement cela. Null une fois que c'est fait. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `workspace.forbidden` | Rien n'a été changé : seul le propriétaire ou un admin de l'espace gère son équipe, et une autre clé n'y changerait rien. member_list le dit dans can_manage. Dire à l'utilisateur de demander à l'un d'eux. |
| `workspace.member_not_found` | Ce membre n'existe pas dans l'espace de cette clé. Lire member_id avec member_list, puis rappeler. |
| `workspace.invitation_not_found` | Cette invitation n'existe pas dans l'espace de cette clé. Lire invitation_id avec member_list, puis rappeler. |
| `workspace.invitation_closed` | Cette invitation a déjà été acceptée ou annulée : rien n'a été changé. Lire member_list : la personne est peut-être membre. Pour inviter à nouveau, appeler member_save avec l'adresse e-mail. |
| `workspace.owner_locked` | Rien n'a été changé : le propriétaire d'un espace garde son rôle et ne peut pas être retiré. Donner l'espace à un autre membre se fait par le propriétaire seul, sur le site : https://gripforge.ai/fr/account/team/. Un agent ne le fait jamais. |
| `workspace.member_self` | Rien n'a été changé : un agent ne change pas le rôle du compte de sa propre clé, et ne lui fait pas quitter l'espace, car la clé cesserait de marcher. L'utilisateur le fait sur le site : https://gripforge.ai/fr/account/team/. |
| `workspace.team_changed` | Cet appel n'a rien changé : le confirm a plus de 10 minutes, a déjà servi, ou l'équipe ou les arguments ne sont plus ce que l'utilisateur a accepté. Lire l'équipe avec member_list : le changement est peut-être déjà fait. Sinon, rappeler sans confirm, montrer le nouvel aperçu à l'utilisateur, et obtenir un nouveau oui clair. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack, projet, jeu ou équipe changés, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list, game_list, member_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Aperçu : qui serait retiré de l'espace

Appel :

```json
{
  "name": "member_delete",
  "arguments": {
    "member_id": "$fixture.member"
  }
}
```

Résultat :

```json
{
  "deleted": false,
  "member": {
    "member_id": "$fixture.member",
    "email": "$any",
    "name": "$any",
    "role": "member"
  },
  "invitation": null,
  "confirm": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Retirer le membre, une fois que l'utilisateur a dit oui à cet aperçu

Appel :

```json
{
  "name": "member_delete",
  "arguments": {
    "member_id": "$fixture.member",
    "confirm": "$fixture.removeConfirm"
  }
}
```

Résultat :

```json
{
  "deleted": true,
  "member": {
    "member_id": "$fixture.member",
    "email": "$any",
    "name": "$any",
    "role": "member"
  },
  "invitation": null,
  "confirm": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Aperçu : l'invitation qui serait annulée

Appel :

```json
{
  "name": "member_delete",
  "arguments": {
    "invitation_id": "$fixture.invitation"
  }
}
```

Résultat :

```json
{
  "deleted": false,
  "member": null,
  "invitation": {
    "invitation_id": "$fixture.invitation",
    "email": "$any",
    "role": "member",
    "status": "pending",
    "expires_at": "$any"
  },
  "confirm": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
