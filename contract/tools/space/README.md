# space

- [account_get](account_get.tool.json): account, space and storage of the key, and what pays a generation.
  Available from version 1.0.0, which is not out yet.
- [account_update](account_update.tool.json): chooses what pays first, and from when to be warned.
- [member_list](member_list.tool.json), [member_save](member_save.tool.json) and [member_delete](member_delete.tool.json):
  the team of the space of the key. See "The team" below.

## What pays

Three reserves can pay a generation: the weekly usage of a subscription (`quota`), the included creations, by type
(`included`), and the purchased credits (`credits`). `credits.spend_first` says which one comes first:

| `spend_first`       | Order                                     |
| ------------------- | ----------------------------------------- |
| `quota`, by default | weekly usage, included creations, credits |
| `included`          | included creations, weekly usage, credits |
| `credits`           | credits, weekly usage, included creations |

- One reserve pays a generation, never two. The creations given for the month go before those bought once.
- `credits.pays` is the first reserve of that order that is not empty: what pays now. `included` only pays the types that
  `units` lists. `null`: nothing can pay.
- While `quota` pays, a start asks nothing. When `included` or `credits` pay, `generation_start` announces the cost and waits
  for a yes: see [create](../create/README.md).
- The weekly usage is read as a percentage, `usage_percent`, never as a number of credits. It starts again from 0 at
  `week_ends_at`.
- `units` counts the included creations by type: `left` out of `total`, to say "4 of 5 models left". `month_left` of them
  were given by the subscription and are lost at `month_ends_at`; the others were bought once and do not expire.
- From `alert_percent` of the weekly usage, 80 by default, `account_get` and `generation_start` carry the warning
  `credits.quota_near`, which gives the part used. It never blocks.
- `account_update` changes `spend_first` or `alert_percent`, with a key that has the scope `spend`. The setting is that of the
  account, in all its spaces, and a generation already started keeps the one it had. The user decides: an agent only changes
  what pays first when explicitly asked, never because a reserve is empty.
- An agent never buys: a subscription, credits or a pack are bought by the user, on the page that `buy_url` gives.

The local package announces its version in the header `User-Agent: gripforge-mcp/<version>` of its requests: `client` comes
from it, and says whether a newer one exists. The server compares it with the version of the contract it serves. A program
that is newer than the server gets its own version in `latest`, and `outdated` is false: it is never told to go back.
Another client, or a version that cannot be read, gives null.

`key.scopes` is an open list: a key may have a scope that this version of the contract does not know, and is still read.
The scopes of this version are `read`, `write`, `spend`, `publish`, `delete`, `team`, `project_read` and `project_write`. None holds
another one. `delete`, `team` and the two of games are never given by default.

## The team

A space has one owner, who pays for it, admins, who manage its name, its members and its invitations, and members, who use it.
Whoever is in the space can use every asset of it. The three tools work in the space of the key, and all of them need a key with
the scope `team`, which no key has unless its owner ticks it: reading the team gives the e-mail addresses of other people.

| To                              | Call                                                                     |
| ------------------------------- | ------------------------------------------------------------------------ |
| see the members and invitations | `member_list`; `can_manage` says whether the account may change the team |
| invite someone                  | `member_save` with `email` and `role`                                    |
| send an invitation again        | `member_save` with `invitation_id`, alone                                |
| change the role of a member     | `member_save` with `member_id` and `role`                                |
| remove a member                 | `member_delete` with `member_id`                                         |
| cancel an invitation            | `member_delete` with `invitation_id`                                     |

- **A clear yes, each time.** `member_save` and `member_delete` work in two steps. Without `confirm`, nothing is done: the
  answer says what would change, and gives a `confirm`. The agent shows it to the user, with the address and the role, gets a
  clear yes, then calls again with the same arguments and that `confirm`. One yes covers one change, once, and
  works 10 minutes after the preview. Later, or if the team changed in between, nothing is done either
  (`workspace.team_changed`): a new preview, a new yes.
- **One gesture per call.** The table above gives every set of arguments that is accepted, with or without `confirm`. Any
  other one is refused with `validation.failed`, and nothing is done: `confirm` alone, `role` alone, `email` without `role`,
  `role` with `invitation_id`, or two of `email`, `member_id` and `invitation_id` together. The schema of the arguments does
  not say it, here as in the other tools: the description of each argument says what it goes with, and the server checks it
  before anything else.
- **The preview of a new invitation has no identifier.** Nothing exists yet: `invitation_id` and `expires_at` are `null` in it,
  and the agent sends back the same `email` and `role`, with `confirm`: nothing else names it. Once `saved` is `true` they are
  never `null`, nor in the preview of an invitation that is sent again or cancelled, which exists. The schema of the result does
  not tie `null` to the preview: the server holds it.
- **An invitation sends a real e-mail** to the address, with a link that works 7 days. The address comes from the user, never
  from a guess: a wrong one opens the space to a stranger. An invitation already open for an address is not made twice
  (`workspace.invitation_open`); sending it again makes a new link, and the old one stops working. When the e-mail could not
  leave (`workspace.invitation_mail_failed`), the invitation is kept, to be sent again.
- **Roles.** An invitation or a change gives `admin` or `member`, never `owner`. Only the owner or an admin changes the team:
  otherwise the answer is `workspace.forbidden`, whatever the key.
- **What an agent never does**, and that the user does on the page Team of the site: giving the space to another member, and
  leaving the space or changing one's own role, since the key of the agent belongs to that account. The refusals
  `workspace.owner_locked` and `workspace.member_self` give the address of the page.
- **Who reads the invitations.** As on the site, only those who manage the team see them: for a simple member, `can_manage` is
  false and `invitations` is empty, whatever is open.
- After an answer that is lost (`tool.outcome_unknown`), read `member_list` before anything else: the e-mail may have left.

In the examples, `given: "team"` is a space with its owner, the account of the key, which manages it, the member
`$fixture.member`, and the invitation `$fixture.invitation`, still pending; `$fixture.guestEmail` is an address that is neither
a member nor invited.

**Français.** [account_get](account_get.tool.json) : compte, espace et stockage de la clé, et ce qui paie une génération.
Disponible à partir de la version 1.0.0, qui n'est pas encore sortie. Le paquet local annonce sa version
dans l'en-tête `User-Agent: gripforge-mcp/<version>` de ses requêtes : `client` en vient, et dit s'il en existe une
plus récente. Le serveur la compare à la version du contrat qu'il sert. Un programme plus récent que le serveur
reçoit sa propre version dans `latest`, et `outdated` vaut false : il n'est jamais invité à reculer. Un autre
client, ou une version illisible, donne null. `key.scopes` est une liste ouverte : une clé peut avoir une portée que cette
version du contrat ne connaît pas, et se lit quand même.

[account_update](account_update.tool.json) choisit ce qui paie d'abord, et à partir de quand prévenir. Trois réserves peuvent payer une génération : l'usage de la semaine d'un abonnement (`quota`, par défaut), les créations
incluses, par type (`included`), les crédits achetés (`credits`). `spend_first` donne l'ordre : `quota` : usage, créations,
crédits ; `included` : créations, usage, crédits ; `credits` : crédits, usage, créations. Une seule réserve paie une génération,
jamais deux ; les créations du mois passent avant celles achetées une fois. `credits.pays` est la première réserve de cet ordre
qui n'est pas vide, donc ce qui paie maintenant ; `included` ne paie que les types listés dans `units` ; `null` : rien ne peut
payer. Tant que `quota` paie, lancer ne demande rien ; quand `included` ou `credits` paient, `generation_start` annonce le coût
et attend un oui, voir [create](../create/README.md).

L'usage de la semaine se lit en pourcentage, `usage_percent`, jamais en nombre de crédits ; il repart de 0 à `week_ends_at`.
`units` compte les créations incluses par type : `left` sur `total`, pour dire « reste 4 modèles sur 5 ». `month_left` d'entre
elles viennent de l'abonnement et sont perdues à `month_ends_at` ; les autres, achetées une fois, n'expirent pas. À partir de
`alert_percent` de l'usage de la semaine, 80 par défaut, `account_get` et `generation_start` portent l'avertissement
`credits.quota_near`, qui donne la part consommée et ne bloque jamais. `account_update` change `spend_first` ou `alert_percent`,
avec une clé qui a la portée `spend`. Le réglage est celui du compte, dans tous ses espaces, et une génération déjà lancée garde
le sien. L'utilisateur décide : un agent ne change ce qui paie d'abord que sur demande explicite, jamais parce qu'une réserve est
vide. Un agent n'achète jamais : abonnement, crédits et packs s'achètent par l'utilisateur, sur la page que donne `buy_url`.

[member_list](member_list.tool.json), [member_save](member_save.tool.json) et [member_delete](member_delete.tool.json) lisent
et changent l'équipe de l'espace de la clé. Un espace a un propriétaire, qui le paie, des admins,
qui gèrent son nom, ses membres et ses invitations, et des membres, qui l'utilisent ; qui est dans l'espace peut utiliser tous
ses assets. Les trois outils demandent une clé qui a la portée `team`, qu'aucune clé n'a sans que son propriétaire la coche :
lire l'équipe donne les adresses e-mail d'autres personnes. Les portées de cette version sont `read`, `write`, `spend`,
`publish`, `delete`, `team`, `project_read` et `project_write`. Aucune n'en contient une autre. `delete`, `team` et les deux des
jeux ne sont jamais données par défaut.

- `member_list` rend les membres et les invitations encore ouvertes ; `can_manage` dit si le compte peut changer l'équipe.
- `member_save` invite (`email` et `role`), renvoie une invitation (`invitation_id` seul) ou change un rôle (`member_id` et
  `role`). `member_delete` retire un membre (`member_id`) ou annule une invitation (`invitation_id`).
- **Un oui clair, à chaque fois.** Ces deux outils agissent en deux temps. Sans `confirm`, rien n'est fait : la réponse dit ce
  qui changerait, et donne un `confirm`. L'agent la montre à l'utilisateur, avec l'adresse et le rôle, obtient un oui clair,
  puis rappelle avec les mêmes arguments et ce `confirm`. Un oui vaut pour un changement, une seule fois, et
  pendant 10 minutes après l'aperçu. Plus tard, ou si l'équipe a changé entre-temps, rien n'est fait non plus (`workspace.team_changed`) : nouvel aperçu, nouveau oui.
- **Un geste par appel.** Les jeux d'arguments acceptés, avec ou sans `confirm`, sont ceux de la ligne précédente. Tout autre
  est refusé par `validation.failed`, et rien n'est fait : `confirm` seul, `role` seul, `email` sans `role`, `role` avec
  `invitation_id`, ou deux parmi `email`, `member_id` et `invitation_id`. Le schéma des arguments ne le dit pas, ici comme
  dans les autres outils : la description de chaque argument dit avec quoi il va, et le serveur le vérifie avant tout.
- **L'aperçu d'une nouvelle invitation n'a pas d'identifiant.** Rien n'existe encore : `invitation_id` et `expires_at` y sont
  `null`, et l'agent renvoie les mêmes `email` et `role`, avec `confirm` : rien d'autre ne la nomme. Quand `saved` vaut `true`,
  ils ne sont jamais `null`, ni dans l'aperçu d'une invitation renvoyée ou annulée, qui existe. Le schéma du résultat ne lie pas
  `null` à l'aperçu : le serveur le tient.
- **Une invitation envoie un vrai e-mail** à l'adresse, avec un lien qui marche 7 jours. L'adresse vient de l'utilisateur,
  jamais d'une supposition : une erreur ouvre l'espace à un inconnu. Une invitation déjà ouverte pour une adresse n'est pas
  refaite (`workspace.invitation_open`) ; la renvoyer fait un nouveau lien, et l'ancien ne marche plus. Quand l'e-mail n'a pas pu
  partir (`workspace.invitation_mail_failed`), l'invitation est gardée, à renvoyer.
- **Rôles.** Une invitation ou un changement donne `admin` ou `member`, jamais `owner`. Seul le propriétaire ou un admin change
  l'équipe : sinon la réponse est `workspace.forbidden`, quelle que soit la clé.
- **Ce qu'un agent ne fait jamais**, et que l'utilisateur fait sur la page Équipe du site : donner l'espace à un autre membre,
  quitter l'espace, ou changer son propre rôle, car la clé de l'agent appartient à ce compte. Les refus
  `workspace.owner_locked` et `workspace.member_self` donnent l'adresse de la page.
- **Qui lit les invitations.** Comme sur le site, seuls ceux qui gèrent l'équipe les voient : pour un simple membre,
  `can_manage` est faux et `invitations` est vide, quoi qu'il y ait d'ouvert.
- Après une réponse perdue (`tool.outcome_unknown`), lire `member_list` avant tout : l'e-mail est peut-être parti.

Dans les exemples, `given: "team"` est un espace avec son propriétaire, le compte de la clé, qui le gère, le membre
`$fixture.member`, et l'invitation `$fixture.invitation`, encore en attente ; `$fixture.guestEmail` est une adresse qui n'est ni
membre ni invitée.
