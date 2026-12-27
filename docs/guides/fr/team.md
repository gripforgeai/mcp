# Gérer l'équipe d'un espace

[Recettes](README.md)

[English version](../en/team.md)

Généré depuis le contrat par `npm run gen` : [ne pas modifier](../README.md). Un agent lit cette page avec `doc_get` : son `doc_id` est `mcp/guides/team`.

Lire l'équipe, puis inviter, changer un rôle ou retirer quelqu'un : un aperçu d'abord, puis un oui clair à chaque fois.

> **Prévu.** Pas encore disponible : `member_delete`, `member_list`, `member_save`. Une étape qui en appelle un ne se fait qu'une fois l'outil dans votre liste.

Un espace a un propriétaire, des admins qui gèrent ses membres, et des membres qui l'utilisent. Quiconque est dans l'espace peut utiliser tous ses assets. Changer une équipe seulement quand l'utilisateur le demande, un changement à la fois : `member_save` et `member_delete` marchent en deux temps, et chaque changement attend son propre oui. La clé doit avoir la portée `team`.

## Étapes

1. Lire l'équipe : `members` avec leur rôle, et `invitations` encore ouvertes. `can_manage` dit si le compte de la clé peut changer l'équipe : s'il est faux, le dire et ne rien changer. La réponse porte les adresses e-mail d'autres personnes : ne s'en servir que pour ce que l'utilisateur demande. Les espaces de l'utilisateur sont dans `account_get`.

   ```json
   {
     "tool": "member_list",
     "arguments": {}
   }
   ```

2. Demander à l'utilisateur qui, et quel rôle : `admin` gère le nom, les membres et les invitations de l'espace, `member` l'utilise. Ne jamais deviner une adresse e-mail : une adresse fausse ouvre l'espace à un inconnu.

3. Inviter, premier temps : sans `confirm` rien n'est fait et aucun e-mail ne part. La réponse dit ce qui changerait, et donne un `confirm`.

   ```json
   {
     "tool": "member_save",
     "arguments": {
       "email": "$fixture.guestEmail",
       "role": "member"
     }
   }
   ```

4. **Seulement après un oui clair de l'utilisateur, pour cette action précise.** Montrer cet aperçu à l'utilisateur. Puis rappeler avec les mêmes arguments et ce `confirm` : un vrai e-mail part, avec un lien valable 7 jours. Un oui couvre un seul changement.

   ```json
   {
     "tool": "member_save",
     "arguments": {
       "email": "$fixture.guestEmail",
       "role": "member",
       "confirm": "$fixture.inviteConfirm"
     }
   }
   ```

5. Retirer un membre, premier temps : la réponse dit qui serait retiré. Rien n'est fait.

   ```json
   {
     "tool": "member_delete",
     "arguments": {
       "member_id": "$fixture.member"
     }
   }
   ```

6. **Seulement après un oui clair de l'utilisateur, pour cette action précise.** Le montrer à l'utilisateur, puis rappeler avec ce `confirm`. Le membre perd l'accès à l'espace aussitôt.

   ```json
   {
     "tool": "member_delete",
     "arguments": {
       "member_id": "$fixture.member",
       "confirm": "$fixture.removeConfirm"
     }
   }
   ```

7. Si l'équipe a changé entre l'aperçu et le oui, rien n'est fait (`workspace.team_changed`) : un nouvel aperçu, un nouveau oui. Après une réponse perdue (`tool.outcome_unknown`), lire l'équipe avant toute autre chose : l'e-mail est peut-être parti.

   ```json
   {
     "tool": "member_list",
     "arguments": {}
   }
   ```

`$fixture.…` remplace une valeur lue dans une réponse d'avant, comme un identifiant, ou donnée par l'utilisateur : jamais une valeur à deviner.

## Ce qui reste sur le site

Quitter un espace, ou le donner à quelqu'un d'autre, et changer son propre rôle se font par l'utilisateur, sur le site : les refus `workspace.owner_locked` et `workspace.member_self` donnent l'adresse de la page. Le propriétaire n'est jamais retiré. Une clé n'a la portée `team` que si son propriétaire l'a cochée : sans elle la réponse est `auth.scope`, et les clés se gèrent sur le site, par l'utilisateur.

## Autres changements

Chacun est un aperçu, puis le même appel avec `confirm` après un oui clair.

| Pour | Appel |
| --- | --- |
| changer un rôle | `member_save` avec `member_id` et `role` |
| renvoyer une invitation | `member_save` avec `invitation_id` : un nouveau lien part, l'ancien ne marche plus |
| annuler une invitation | `member_delete` avec `invitation_id` |

Un changement par appel : `email`, `member_id` et `invitation_id` ne vont jamais ensemble. Seul le propriétaire ou un admin change l'équipe : sinon la réponse est `workspace.forbidden`, quelle que soit la clé.
