# member_save

[Référence des outils](README.md) / [Espace](space.md)

**Inviter quelqu'un ou changer un rôle**

Invite quelqu'un dans l'espace de cette clé par e-mail, renvoie une invitation, ou change un rôle. Une invitation envoie un vrai e-mail, et qui l'accepte peut utiliser tous les assets de l'espace. Deux temps : sans confirm, rien n'est fait. Montrer ce que dit la réponse, obtenir un oui clair de l'utilisateur, puis rappeler avec son confirm. À chaque fois. Recette : mcp/guides/team.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `team` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Agit deux fois |
| Depuis la version | 1.0.0 |
| Page du site | Équipe |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `email` | `string` | non | Pour inviter : l'adresse donnée par l'utilisateur, jamais devinée. Avec role. Pas avec member_id ni invitation_id. Son lien marche 7 jours. |
| `member_id` | `string` | non | Pour changer un rôle : membre lu dans member_list. Avec role. Pas avec email ni invitation_id. Jamais le propriétaire, ni le compte de cette clé. |
| `invitation_id` | `string` | non | Pour renvoyer : invitation lue dans member_list. Pas avec email, member_id ni role. Un nouveau lien part pour 7 jours, et l'ancien ne marche plus. |
| `role` | `"admin" \| "member"` | non | admin gère le nom, les membres et les invitations de l'espace. member utilise l'espace. Choisi par l'utilisateur. Avec email ou member_id. |
| `confirm` | `string` | non | Absent : un aperçu. Pour le faire : le confirm de l'aperçu accepté par l'utilisateur, de 10 minutes au plus, avec les mêmes arguments. Vide : refusé. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `saved` | `boolean` | oui | false : un aperçu, aucun e-mail n'est parti et rien n'a changé. true : c'est fait. |
| `member` | `object \| null` | oui | Changement de rôle : le membre, avec le rôle demandé. Null pour une invitation. |
| `member.member_id` | `string` | oui |  |
| `member.email` | `string` | oui |  |
| `member.name` | `string \| null` | oui |  |
| `member.role` | `"owner" \| "admin" \| "member"` | oui | owner : un par espace, il le paie. admin : gère le nom, les membres et les invitations. member : utilise l'espace. |
| `invitation` | `object \| null` | oui | Invitation faite ou renvoyée. Quand saved vaut true, invitation_id et expires_at ne sont jamais null. Null pour un changement de rôle. |
| `invitation.invitation_id` | `string \| null` | oui | Null dans l'aperçu d'une nouvelle invitation seulement : elle n'existe pas encore. Renvoyer les mêmes email et role, avec confirm. |
| `invitation.email` | `string` | oui |  |
| `invitation.role` | `"admin" \| "member"` | oui | Rôle que la personne reçoit quand elle accepte. |
| `invitation.status` | `"pending" \| "expired"` | oui | expired : son lien ne marche plus. member_save avec invitation_id en envoie un nouveau. |
| `invitation.expires_at` | `string \| null` | oui | Null dans l'aperçu d'une nouvelle invitation seulement : ses 7 jours partent à l'envoi. Sinon quand son lien cesse de marcher (ISO 8601). |
| `previous_role` | `string \| null` | oui | Changement de rôle : le rôle d'avant, pour dire « de member à admin ». Null sinon. |
| `confirm` | `string \| null` | oui | Aperçu : ce qu'il faut renvoyer pour faire exactement cela. Null une fois que c'est fait. |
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
| `workspace.invitation_open` | Une invitation est déjà ouverte pour cette adresse : aucune autre n'a été faite. Lire son invitation_id avec member_list. Pour renvoyer son e-mail, appeler member_save avec invitation_id ; pour changer son rôle, l'annuler avec member_delete, puis inviter à nouveau. |
| `workspace.already_member` | Cette adresse est déjà membre de l'espace : aucune invitation n'est partie. Pour changer son rôle, lire member_id avec member_list, puis appeler member_save avec member_id et role. |
| `workspace.invitation_mail_failed` | L'e-mail n'a pas pu partir, et l'invitation est gardée : la personne n'a reçu aucun lien. Le dire à l'utilisateur. Plus tard, lire son invitation_id avec member_list et la renvoyer avec member_save, après un nouveau oui. |
| `workspace.owner_locked` | Rien n'a été changé : le propriétaire d'un espace garde son rôle et ne peut pas être retiré. Donner l'espace à un autre membre se fait par le propriétaire seul, sur le site : https://gripforge.ai/fr/account/team/. Un agent ne le fait jamais. |
| `workspace.member_self` | Rien n'a été changé : un agent ne change pas le rôle du compte de sa propre clé, et ne lui fait pas quitter l'espace, car la clé cesserait de marcher. L'utilisateur le fait sur le site : https://gripforge.ai/fr/account/team/. |
| `workspace.team_changed` | Cet appel n'a rien changé : le confirm a plus de 10 minutes, a déjà servi, ou l'équipe ou les arguments ne sont plus ce que l'utilisateur a accepté. Lire l'équipe avec member_list : le changement est peut-être déjà fait. Sinon, rappeler sans confirm, montrer le nouvel aperçu à l'utilisateur, et obtenir un nouveau oui clair. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |
| `tool.outcome_unknown` | L'action a pu avoir lieu : débit, asset créé, pack, projet, jeu ou équipe changés, ou versions supprimées. Ne pas rappeler avant de savoir : regarder avec job_list, asset_search, asset_get, project_list, game_list, member_list et account_get, et le dire à l'utilisateur. Pour relancer une génération, garder la même idempotency_key : elle n'est jamais débitée deux fois. |

## Exemples

### Aperçu : ce que ferait l'invitation de cette adresse

Appel :

```json
{
  "name": "member_save",
  "arguments": {
    "email": "$fixture.guestEmail",
    "role": "member"
  }
}
```

Résultat :

```json
{
  "saved": false,
  "member": null,
  "invitation": {
    "invitation_id": null,
    "email": "$fixture.guestEmail",
    "role": "member",
    "status": "pending",
    "expires_at": null
  },
  "previous_role": null,
  "confirm": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Inviter, une fois que l'utilisateur a dit oui à cet aperçu

Appel :

```json
{
  "name": "member_save",
  "arguments": {
    "email": "$fixture.guestEmail",
    "role": "member",
    "confirm": "$fixture.inviteConfirm"
  }
}
```

Résultat :

```json
{
  "saved": true,
  "member": null,
  "invitation": {
    "invitation_id": "$any",
    "email": "$fixture.guestEmail",
    "role": "member",
    "status": "pending",
    "expires_at": "$any"
  },
  "previous_role": null,
  "confirm": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Aperçu : un membre deviendrait admin

Appel :

```json
{
  "name": "member_save",
  "arguments": {
    "member_id": "$fixture.member",
    "role": "admin"
  }
}
```

Résultat :

```json
{
  "saved": false,
  "member": {
    "member_id": "$fixture.member",
    "email": "$any",
    "name": "$any",
    "role": "admin"
  },
  "invitation": null,
  "previous_role": "member",
  "confirm": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Renvoyer une invitation, une fois que l'utilisateur a dit oui

Appel :

```json
{
  "name": "member_save",
  "arguments": {
    "invitation_id": "$fixture.invitation",
    "confirm": "$fixture.resendConfirm"
  }
}
```

Résultat :

```json
{
  "saved": true,
  "member": null,
  "invitation": {
    "invitation_id": "$fixture.invitation",
    "email": "$any",
    "role": "member",
    "status": "pending",
    "expires_at": "$any"
  },
  "previous_role": null,
  "confirm": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
