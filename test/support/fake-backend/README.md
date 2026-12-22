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
get the right one; any other value gets the first example that fits.

| Option     | Effect                                                                                |
| ---------- | ------------------------------------------------------------------------------------- |
| `manifest` | Another manifest than `generated/manifest.json`.                                      |
| `planned`  | Also serves the planned tools. The real server does not: without it, they are absent. |
| `failures` | Error to give instead of an example: `{ account_get: { code: 'rate.limited', … } }`.  |

- Arguments outside the schema give `validation.failed`. A tool of the computer gives `tool.local_only`.
- Valid arguments that no example has are a protocol error: add an example, or fix the test.
- It does not check the key, and keeps nothing between two calls. The text of its errors is its own.

**Français.** Le serveur hébergé tel que le contrat le décrit, pour les tests d'un client. Il n'écoute que
sur la boucle locale. Il répond à un appel par l'exemple du manifeste qui a la même entrée : `$any` devient
une valeur acceptée par le schéma, `$fixture.nom` prend la valeur reçue. Quand deux exemples ne diffèrent que par leurs données de test, les
arguments donnés par `inputOf` obtiennent le bon ; toute autre valeur obtient le premier qui convient. Options : `manifest` (un autre
manifeste), `planned` (sert aussi les outils prévus, ce que le vrai serveur ne fait pas), `failures` (erreur
à rendre à la place d'un exemple). Des arguments hors schéma rendent `validation.failed`, un outil du poste
`tool.local_only` ; des arguments valides sans exemple sont une erreur de protocole. Il ne vérifie pas la clé
et ne retient rien entre deux appels. Le texte de ses erreurs est le sien.
