# test/cli

The command `gripforge`, installed as npm does and started in an empty home folder, in front of the
[fake backend](../support/fake-backend/README.md).

- `main.test.mjs`: help, languages, unknown commands, `--json`, exit codes.
- `call.test.mjs`: `tools` and `call`: arguments, refusals, what waits for a yes, and the key that does not get out.
- `sdk*.test.mjs`, `doctor*.test.mjs`, `agents*.test.mjs`: the other families.

**Français.** La commande `gripforge`, installée comme le fait npm et lancée dans un dossier personnel vide, face au
[faux backend](../support/fake-backend/README.md). `main.test.mjs` : aide, langues, commandes inconnues, `--json`, codes de sortie.
`call.test.mjs` : `tools` et `call`, leurs arguments, les refus, ce qui attend un oui, et la clé qui ne sort pas.
`sdk*.test.mjs`, `doctor*.test.mjs` et `agents*.test.mjs` : les autres familles.
