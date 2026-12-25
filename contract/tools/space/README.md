# space

- [account_get](account_get.tool.json): account, space, credits, subscription usage and storage of the key.
  Available from version 1.0.0, which is not out yet.
- [account_update](account_update.tool.json): chooses what pays first. **Planned**: not served yet.

The credits of the account can be paid by three reserves: the weekly usage of a subscription (`quota`), the included creations,
by type (`included`), and the purchased credits (`credits`). `spend_first` says which one comes first:

| `spend_first`       | Order                                     |
| ------------------- | ----------------------------------------- |
| `quota`, by default | weekly usage, included creations, credits |
| `included`          | included creations, weekly usage, credits |
| `credits`           | credits, weekly usage, included creations |

- One source pays a generation, never two. The creations given for the month go before those bought once.
- The setting is that of the account, in all its spaces. A generation already started keeps the one it had.
- The user decides. An agent only changes it when explicitly asked, never because a reserve is empty.
- A subscriber gets a percentage of the weekly usage, never a number of credits: `balance` is then null. The included
  creations are counted for everyone.

The fields of `account_get` that say all this are planned too.

The local package announces its version in the header `User-Agent: gripforge-mcp/<version>` of its requests: `client` comes
from it, and says whether a newer one exists. The server compares it with the version of the contract it serves. A program
that is newer than the server gets its own version in `latest`, and `outdated` is false: it is never told to go back.
Another client, or a version that cannot be read, gives null.

**Français.** [account_get](account_get.tool.json) : compte, espace, crédits, usage de l'abonnement et stockage de
la clé. Disponible à partir de la version 1.0.0, qui n'est pas encore sortie. Le paquet local annonce sa version
dans l'en-tête `User-Agent: gripforge-mcp/<version>` de ses requêtes : `client` en vient, et dit s'il en existe une
plus récente. Le serveur la compare à la version du contrat qu'il sert. Un programme plus récent que le serveur
reçoit sa propre version dans `latest`, et `outdated` vaut false : il n'est jamais invité à reculer. Un autre
client, ou une version illisible, donne null.

[account_update](account_update.tool.json) choisit ce qui paie d'abord. **Prévu** : pas encore servi, comme les champs de
`account_get` qui le disent. Trois réserves peuvent payer : l'usage de la semaine d'un abonnement (`quota`, par défaut), les
créations incluses, par type (`included`), les crédits achetés (`credits`). `quota` : usage, créations, crédits ; `included` :
créations, usage, crédits ; `credits` : crédits, usage, créations. Une seule réserve paie une génération ; les créations du mois
passent avant celles achetées une fois. Le réglage est celui du compte, dans tous ses espaces, et une génération déjà lancée
garde le sien. L'utilisateur décide : un agent ne le change que sur demande explicite, jamais parce qu'une réserve est vide. Un
abonné reçoit un pourcentage de l'usage de la semaine, jamais un nombre de crédits : `balance` est alors null. Les créations
incluses sont comptées pour tous.
