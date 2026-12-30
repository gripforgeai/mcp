# @gripforgeai/mcp-core

The code shared by the programs of this repository. Not published on its own.

- `readSettings(env)` reads the address, the key, the place of the studio window and its graphics card, where the SDK of games is published and installed: the variables of
  [packages/mcp](../mcp/README.md#settings). It throws a `SettingsError` for an address that would expose the key.
- `createHttpClient(settings, userAgent)` gives **the only HTTP client**. `fetch` adds the key for the configured
  origin and for nothing else, and follows no redirect by itself. `fetchSigned` is for the signed addresses that the hosted server gives: it never adds
  the key, even on that origin, and refuses with an `UnsafeAddressError` one that is not encrypted (plain `http://` is
  accepted between two servers of this computer). `fetchPublic` is for a public file, such as the SDK: never the key either. `hideKey(value)` replaces the key in a value.
- `contractFailure(manifest, failure)` gives an error in the form of the contract, as the result of a tool. The
  instruction of the server comes first, then the one of the contract. Without either, the error becomes the one
  given in `otherwise`, `service.no_answer` by default. `contractWarning` makes a warning from the same texts.

Never call `fetch` directly in a package: the rule about the key would no longer be in one place.

**Français.** Le code commun aux programmes de ce dépôt. Non publié seul. `readSettings(env)` lit l'adresse, la
clé, la place de la fenêtre de studio et sa carte graphique, où le SDK de jeux est publié et installé : les variables de [packages/mcp](../mcp/README.md#settings), et lève une `SettingsError` pour une adresse
qui exposerait la clé. `createHttpClient(réglages, userAgent)` donne **le seul client HTTP** : `fetch` ajoute la
clé pour l'origine configurée et pour rien d'autre, et ne suit aucune redirection de lui-même ; `fetchSigned` sert aux adresses signées rendues par
le serveur hébergé : jamais de clé, même sur cette origine, et une `UnsafeAddressError` pour une adresse non chiffrée
(`http://` n'est accepté qu'entre deux serveurs de ce poste) ; `fetchPublic` sert à un fichier public, comme le SDK : jamais de clé non plus ; `hideKey(valeur)`
remplace la clé dans une valeur. `contractFailure(manifeste, échec)` donne une erreur dans la forme du contrat,
comme résultat d'outil : la consigne du serveur d'abord, sinon celle du contrat ; sans aucune des deux, l'erreur
devient celle donnée dans `otherwise`, `service.no_answer` par défaut. `contractWarning` fait un avertissement avec les mêmes textes. Ne jamais appeler `fetch` directement dans
un paquet : la règle sur la clé ne serait plus à un seul endroit.
