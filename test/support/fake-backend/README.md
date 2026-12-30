# Fake backend

The hosted server as the contract describes it, for the tests of a client. It listens on the loopback only.

```js
const backend = await startFakeBackend({ planned: true })
// backend.url: address of the MCP server
await backend.close()
```

It answers a call with the example of the manifest that has the same input. `$any` becomes a value that the
schema accepts, and `$fixture.name` takes the value received in the call. `inputOf(tool, example)`, in
`examples.mjs`, gives the arguments to send. When two examples only differ by their test data, these arguments
get the right one; any other value gets the first example that fits. When they have the very same arguments (an account
read by a subscriber, then without a subscription), `backend.use(given)` says which data the account holds for the calls
that follow, as the option `given` does from the start: the example of that `given` answers, or else the first one.

| Option     | Effect                                                                                                   |
| ---------- | -------------------------------------------------------------------------------------------------------- |
| `manifest` | Another manifest than `generated/manifest.json`.                                                         |
| `planned`  | Also serves the planned tools. The real server does not: without it, they are absent.                    |
| `failures` | Error to give instead of an example: `{ account_get: { code: 'rate.limited', … } }`.                     |
| `answers`  | Function that gives the result of a tool, or `{ error }`, in place of an example. The result is checked. |

`keys` gives the scopes of each key: `{ keys: { [key]: ['read'] } }`. The key is then checked as the real server
does: none or an unknown one gives HTTP 401 with `{ code, message }` (`auth.missing`, `auth.invalid`), before MCP; a
scope that is missing gives the error `auth.scope` as a result. Without this option, no key is asked for.
`backend.requests` holds the headers of each request received.

- Every result is checked against the whole form of the contract, not the short one that `tools/list` sends.
- The `server` and `estimate` of a game, open in the contract, are held against their shape, `server` of `contract/shapes`, too.
- Arguments outside the schema give `validation.failed`. A tool of the computer gives `tool.local_only`.
- Valid arguments that no example has are a protocol error: add an example, or fix the test.
- It keeps nothing else between two calls. The text of its errors is its own, and it builds its answers without the code
  of `packages/`: it stands for another program, and a mistake of the client must not appear on both sides.

**Français.** Le serveur hébergé tel que le contrat le décrit, pour les tests d'un client. Il n'écoute que
sur la boucle locale. Il répond à un appel par l'exemple du manifeste qui a la même entrée : `$any` devient
une valeur acceptée par le schéma, `$fixture.nom` prend la valeur reçue. Quand deux exemples ne diffèrent que par leurs données de test, les
arguments donnés par `inputOf` obtiennent le bon ; toute autre valeur obtient le premier qui convient. Quand ils ont exactement les mêmes arguments (un compte lu par un abonné, puis sans abonnement), `backend.use(given)` dit quelles données le compte détient pour les appels suivants, comme l'option `given` au départ : l'exemple de ce `given` répond, sinon le premier. Options : `manifest` (un autre
manifeste), `planned` (sert aussi les outils prévus, ce que le vrai serveur ne fait pas), `failures` (erreur
à rendre à la place d'un exemple), `answers` (fonction qui donne le résultat d'un outil, ou `{ error }`, vérifié comme
un exemple). Tout résultat est comparé à la forme complète du contrat, et non à la forme courte envoyée par `tools/list` ; `server` et `estimate` d'un jeu, ouverts dans le contrat, sont comparés aussi à leur forme. Des arguments hors schéma rendent `validation.failed`, un outil du poste
`tool.local_only` ; des arguments valides sans exemple sont une erreur de protocole. `keys` donne
les portées de chaque clé : sans clé ou avec une clé inconnue, HTTP 401 avec `{ code, message }`, avant MCP ; portée
absente, erreur `auth.scope` comme résultat. Sans cette option, aucune clé n'est demandée. `backend.requests` garde
les en-têtes de chaque demande reçue ; rien d'autre n'est retenu entre deux appels. Le texte de ses erreurs est le sien, et il
fait ses réponses sans le code de `packages/` : il tient lieu d'un autre programme, et une faute du client ne doit pas se
trouver des deux côtés.
