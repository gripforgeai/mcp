# member_list

[Référence des outils](README.md) / [Espace](space.md)

**Lire l'équipe de l'espace**

> **Prévu.** Cet outil n'est pas encore disponible.

Équipe de l'espace de cette clé : ses membres avec leur rôle, et les invitations encore ouvertes. can_manage dit si le compte de la clé peut inviter, changer un rôle ou retirer quelqu'un. Donne les adresses e-mail d'autres personnes : ne s'en servir que pour ce que l'utilisateur demande. Ne change rien. Les espaces de l'utilisateur : account_get.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `team` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Lit seulement |
| Depuis la version | 1.0.0 |
| Page du site | Équipe |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `cursor` | `string` | non | next_cursor de la page précédente. À omettre pour la première. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `members` | `object[]` | oui | Membres de l'espace, le propriétaire d'abord. Une longue équipe vient page par page. |
| `members[].member_id` | `string` | oui |  |
| `members[].email` | `string` | oui |  |
| `members[].name` | `string \| null` | oui |  |
| `members[].role` | `"owner" \| "admin" \| "member"` | oui | owner : un par espace, il le paie. admin : gère le nom, les membres et les invitations. member : utilise l'espace. |
| `invitations` | `object[]` | oui | Invitations pas encore acceptées, en attente ou expirées, les plus récentes d'abord : 100 au plus, avec la première page seulement. Vide sans can_manage. |
| `invitations[].invitation_id` | `string` | oui |  |
| `invitations[].email` | `string` | oui |  |
| `invitations[].role` | `"admin" \| "member"` | oui | Rôle que la personne reçoit quand elle accepte. |
| `invitations[].status` | `"pending" \| "expired"` | oui | expired : son lien ne marche plus. member_save avec invitation_id en envoie un nouveau. |
| `invitations[].expires_at` | `string` | oui | Quand son lien cesse de marcher (ISO 8601) : 7 jours après son envoi. |
| `can_manage` | `boolean` | oui | Vrai quand le compte de la clé est propriétaire ou admin de l'espace : member_save et member_delete peuvent agir. |
| `next_cursor` | `string \| null` | oui | À passer dans cursor pour lire la suite. Null sur la dernière page. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |

## Exemples

### Les membres de l'espace, et une invitation encore ouverte

Appel :

```json
{
  "name": "member_list",
  "arguments": {}
}
```

Résultat :

```json
{
  "members": "$any",
  "invitations": [
    {
      "invitation_id": "$fixture.invitation",
      "email": "$any",
      "role": "member",
      "status": "pending",
      "expires_at": "$any"
    }
  ],
  "can_manage": true,
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
