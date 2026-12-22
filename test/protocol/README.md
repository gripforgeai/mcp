# test/protocol

Tests that speak MCP, with the real client of the official SDK, in the revisions 2025-11-25 and 2026-07-28.

- `fake-backend.test.mjs`: the [fake backend](../support/fake-backend/README.md) lists the tools of the manifest,
  answers `account_get` and every other example, and gives its errors in the form of the contract.
- `received-schema.test.mjs`: publishing a tool again from the JSON Schema that was received. The answer is in
  [docs/design](../../docs/design/README.md), whose code must stay the same as here.

**Français.** Tests qui parlent MCP avec le vrai client du SDK officiel, dans les révisions 2025-11-25 et
2026-07-28. `fake-backend.test.mjs` : le [faux backend](../support/fake-backend/README.md) liste les outils du
manifeste, répond à `account_get` et à tous les autres exemples, et rend ses erreurs dans la forme du contrat.
`received-schema.test.mjs` : republier un outil depuis le JSON Schema reçu ; la réponse est dans
[docs/design](../../docs/design/README.md), dont le code doit rester le même qu'ici.
