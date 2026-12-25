# schema

- [tool.schema.json](tool.schema.json): the form of a tool file, `gripforge.mcp-tool/1`. An editor that reads
  `$schema` checks the file while you write it.
- [lists.schema.json](lists.schema.json): the form of the closed lists.

An unknown key is refused everywhere. What `tool.schema.json` says:

| Field            | Rule                                                                                                                        |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `name`           | `<object>_<verb>`, 32 characters at most, without the name of the product                                                   |
| `availability`   | `stable`, `preview`, or `planned`: documented as coming, not served                                                         |
| `runs`           | `hosted`, or `local`: in the npm package                                                                                    |
| `reflects`       | at least one page of `studios.json` or need of `needs.json`                                                                 |
| `access.scope`   | what the key must allow: `read`, `write`, `spend` or `publish`                                                              |
| `cost`           | `free`, or `quoted`: then the scope is `spend` and the number `max_cost` is required                                        |
| `long`           | `none`, or `job`: then the output is `startedResult` or `jobResult` of the shape `job`, or `openResult` of the shape `open` |
| `annotations`    | the four hints, all written                                                                                                 |
| `always_load`    | `true` for three tools at most                                                                                              |
| `hides`, `relay` | local tools only: the hosted tools it replaces, the SDK command it relays                                                   |
| `deprecated`     | stable tools only: `since`, the version being prepared, and `replaced_by`, a stable tool                                    |
| `description`    | English and French, 400 characters at most each. Start with the words an agent would search                                 |
| `input`          | an object that refuses unknown arguments. Each one has `description` (English) and `x-fr`, 160 characters at most each      |
| names of `input` | lower case with underscores; never `id` alone (`asset_id`), never `action`                                                  |
| `output`         | an object. A field may go without a description; if it has one, in both languages                                           |
| `errors`         | codes of `errors.json`                                                                                                      |
| `examples`       | at least one, valid against `input` and `output`                                                                            |

A field that a served tool does not return yet carries `"x-planned": true` in `output`, and an example that shows it
carries `"planned": true`. Both stay out of `tools/list`: the manifest keeps them apart, in `planned`, and the reference
marks them. They already count in the size of `tools/list`. The change that makes the server return them removes both marks,
and adds the field to the other examples if it is required. An argument is never planned.

`input` and `output` are JSON Schema 2020-12. An unknown keyword is refused, `format` included: use
`pattern`. A `$ref` leads to a shape, and may only add a description, in both languages.

Inside `input` and `output`, a description that is not required (an item of a list, an alternative) follows
the same limits when it is there: both languages, 160 characters at most each.

In an example, `$fixture.name` stands for a value of the test data and `$any`, in an output only, for any value.
A list is compared whole: when its length depends on what the site holds (pages found, recommended settings), write
`$any` for the list. The reference shows the form of its items, from `output`.

**Français.** `tool.schema.json` donne la forme d'un fichier d'outil et `lists.schema.json` celle des listes
fermées. Toute clé inconnue est refusée. Les règles sont dans le tableau ci-dessus ; en bref : un nom
`<objet>_<verbe>`, un besoin prouvé (`reflects`), les quatre annotations écrites, l'anglais et le français
partout, 400 caractères au plus pour un outil et 160 pour un paramètre, au moins un exemple valide. Un outil
payant (`quoted`) demande la portée `spend` et `max_cost` ; un outil long (`job`) rend `startedResult` ou `jobResult`, ou `openResult` pour une page à ouvrir.

Un champ qu'un outil servi ne rend pas encore porte `"x-planned": true` dans `output`, et un exemple qui le montre
`"planned": true`. Les deux restent hors de `tools/list` : le manifeste les range à part, dans `planned`, et la référence les
signale. Ils comptent déjà dans la taille de `tools/list`. Le changement qui les fait rendre par le serveur retire les deux
marques, et ajoute le champ aux autres exemples s'il est obligatoire. Un argument n'est jamais prévu.

`input` et `output` sont du JSON Schema 2020-12. Un mot-clé inconnu est refusé, `format` compris : utiliser
`pattern`. Un `$ref` mène à une forme et ne peut ajouter qu'une description, dans les deux langues. Dans
`input` et `output`, une description facultative (élément de liste, alternative) suit les mêmes limites
quand elle est là : deux langues, 160 caractères au plus chacune. `deprecated.since` est la version en
préparation. Dans un exemple, `$fixture.nom` remplace une valeur des données de test et `$any`, en sortie
seulement, n'importe quelle valeur. Une liste est comparée en entier : quand sa longueur dépend de ce que contient le
site (pages trouvées, réglages conseillés), écrire `$any` pour la liste. La référence montre la forme de ses éléments,
d'après `output`.
