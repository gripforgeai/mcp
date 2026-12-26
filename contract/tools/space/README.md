# space

- [account_get](account_get.tool.json): account, space, credits, subscription usage and storage of the key.
  Available from version 1.0.0, which is not out yet.

The local package announces its version in the header `User-Agent: gripforge-mcp/<version>` of its requests: `client` comes
from it, and says whether a newer one exists. The server compares it with the version of the contract it serves. A program
that is newer than the server gets its own version in `latest`, and `outdated` is false: it is never told to go back.
Another client, or a version that cannot be read, gives null.

`key.scopes` is an open list: a key may have a scope that this version of the contract does not know, and is still read.

**Français.** [account_get](account_get.tool.json) : compte, espace, crédits, usage de l'abonnement et stockage de
la clé. Disponible à partir de la version 1.0.0, qui n'est pas encore sortie. Le paquet local annonce sa version
dans l'en-tête `User-Agent: gripforge-mcp/<version>` de ses requêtes : `client` en vient, et dit s'il en existe une
plus récente. Le serveur la compare à la version du contrat qu'il sert. Un programme plus récent que le serveur
reçoit sa propre version dans `latest`, et `outdated` vaut false : il n'est jamais invité à reculer. Un autre
client, ou une version illisible, donne null. `key.scopes` est une liste ouverte : une clé peut avoir une portée que cette
version du contrat ne connaît pas, et se lit quand même.
