# space

- [account_get](account_get.tool.json): account, space and storage of the key, and what pays a generation.
  Available from version 1.0.0, which is not out yet.
- [account_update](account_update.tool.json): chooses what pays first, and from when to be warned. **Planned**: not served yet.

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
The scopes of this version are `read`, `write`, `spend`, `publish` and `delete`; the last one is never given by default.

**Français.** [account_get](account_get.tool.json) : compte, espace et stockage de la clé, et ce qui paie une génération.
Disponible à partir de la version 1.0.0, qui n'est pas encore sortie. Le paquet local annonce sa version
dans l'en-tête `User-Agent: gripforge-mcp/<version>` de ses requêtes : `client` en vient, et dit s'il en existe une
plus récente. Le serveur la compare à la version du contrat qu'il sert. Un programme plus récent que le serveur
reçoit sa propre version dans `latest`, et `outdated` vaut false : il n'est jamais invité à reculer. Un autre
client, ou une version illisible, donne null. `key.scopes` est une liste ouverte : une clé peut avoir une portée que cette
version du contrat ne connaît pas, et se lit quand même.

[account_update](account_update.tool.json) choisit ce qui paie d'abord, et à partir de quand prévenir. **Prévu** : pas encore
servi. Trois réserves peuvent payer une génération : l'usage de la semaine d'un abonnement (`quota`, par défaut), les créations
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
