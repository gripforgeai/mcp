# schema

- [tool.schema.json](tool.schema.json): the form of a tool file, `gripforge.mcp-tool/1`. An editor that reads
  `$schema` checks the file while you write it.
- [lists.schema.json](lists.schema.json): the form of the closed lists, and of `guides.json`.
- [guide.schema.json](guide.schema.json): the form of a recipe, `gripforge.mcp-guide/1`: see
  [guides/](../guides/README.md).

An unknown key is refused everywhere, in the file of the addresses that the site writes too: `studioUrls` names every key it
may hold, with the form of its value. When the site adds a key, or a type of parameter, add it there first: this repository
is public, and only takes what it knows. A parameter of type `text` is free text, such as a request in words: it gives its
longest length in `max`. `studioUrlsAwaited` is the form of `studio-urls-awaited.json`: pages in the same
form, written here while the site does not write them.

What `tool.schema.json` says:

| Field            | Rule                                                                                                                                                                   |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`           | `<object>_<verb>`, 32 characters at most, without the name of the product                                                                                              |
| `availability`   | `stable`; `preview`: it may still change, and only a server that has opened it lists it; `planned`: documented as coming, not served                                   |
| `runs`           | `hosted`, or `local`: in the npm package                                                                                                                               |
| `reflects`       | at least one page of `studios.json` or need of `needs.json`                                                                                                            |
| `access.scope`   | what the key must allow: `read`, `write`, `spend`, `publish`, `delete`, `team`, `project_read` or `project_write`; `none` for a local tool that never calls the server |
| `cost`           | `free`, or `confirmed`: then the scope is `spend`, the string `confirm` is optional and the output is `spendResult`                                                    |
| `long`           | `none`, or `job`: then the output is `jobResult` of the shape `job`, `openResult` of `open` or `spendResult` of `spend`                                                |
| `annotations`    | the four hints, all written. A tool may say `destructiveHint` beyond its verb, when an argument deletes for good                                                       |
| `always_load`    | `true` for three tools at most                                                                                                                                         |
| `hides`, `relay` | local tools only: the hosted tools it replaces, the SDK command it relays                                                                                              |
| `deprecated`     | stable tools only: `since`, the version being prepared, and `replaced_by`, a stable tool                                                                               |
| `description`    | English and French, 400 characters at most each. Start with the words an agent would search                                                                            |
| `input`          | an object that refuses unknown arguments. Each one has `description` (English) and `x-fr`, 160 characters at most each                                                 |
| names of `input` | lower case with underscores; never `id` alone (`asset_id`), never `action`: `command`                                                                                  |
| `output`         | an object. A field may go without a description; if it has one, in both languages                                                                                      |
| `errors`         | codes of `errors.json`                                                                                                                                                 |
| `examples`       | at least one, valid against `input` and `output`                                                                                                                       |

`input` and `output` are JSON Schema 2020-12. An unknown keyword is refused, `format` included: use
`pattern`. A `$ref` leads to a shape, or to a list of the site (`../../studio-urls.json#/$defs/`, then `tab`, `settingName` or
`generator`), and may only add a description, in both languages.

A result that many tools repeat makes the list heavy. In an `output` or a shape, `x-short` gives its short form,
`{ "whole_in": "job_get", "schema": { … } }`. `tools/list` sends `schema` in its place, except in the tool `whole_in`,
which sends the whole form. The types, the reference and the check of the examples keep the whole form everywhere. The
short form has a description in both languages, which names `whole_in`, and holds no `$ref`. It goes without one only when
the instructions name its field and say how to read it, as for `warnings`; the check only looks for the name. `whole_in` is a tool whose own result has the
same whole form. The short form must refuse nothing that the whole one accepts: the check only plays the
examples of the tools against it, so read the rest yourself. A shape that has one cannot be described again by the `$ref` that uses it.

An `output` refuses the fields that it does not name (`additionalProperties: false`), and answers are checked against it.
`tools/list` leaves that keyword out of results: a client accepts a field added later. It stays in `input`.

Inside `input` and `output`, a description that is not required (an item of a list, an alternative) follows
the same limits when it is there: both languages, 160 characters at most each.

In an example, `$fixture.name` stands for a value of the test data and `$any`, in an output only, for any value.
`given` names the set of test data. Each example is played alone, from a new start: it never sees what another wrote.
A list is compared whole: when its length depends on what the site holds (pages found, recommended settings), write
`$any` for the list. The reference shows the form of its items, from `output`.

The hosted server replays the examples of its tools: a hosted tool shows only what that server answers, never what the
local package adds.

**Français.** `guide.schema.json` donne la forme d'une recette, voir [guides/](../guides/README.md).
`tool.schema.json` donne la forme d'un fichier d'outil et `lists.schema.json` celle des listes
fermées. Toute clé inconnue est refusée, y compris dans le fichier des adresses que le site écrit : `studioUrls` nomme
chaque clé qu'il peut contenir et la forme de sa valeur. Quand le site ajoute une clé, ou un type de paramètre, l'ajouter
d'abord là : ce dépôt est public, et ne prend que ce qu'il connaît. Un paramètre de type `text` est un texte libre, comme
une demande en mots : il donne sa longueur maximale dans `max`. `studioUrlsAwaited` est la forme de
`studio-urls-awaited.json` : des pages de même forme, écrites ici tant que le site ne les écrit pas. Les règles sont dans le tableau ci-dessus ; en bref : un nom
`<objet>_<verbe>`, un besoin prouvé (`reflects`), les quatre annotations écrites (un outil peut annoncer `destructiveHint`
au-delà de son verbe, quand un argument supprime pour de bon), l'anglais et le français
partout, 400 caractères au plus pour un outil et 160 pour un paramètre, au moins un exemple valide. Un outil
payant (`confirmed`) demande la portée `spend`, un argument `confirm` facultatif et rend `spendResult` : un travail, ou un coût à
faire confirmer ; un outil long (`job`) rend `jobResult`, `spendResult`, ou `openResult` pour une page à ouvrir. `access.scope` dit ce que la clé doit
permettre : `read`, `write`, `spend`, `publish`, `delete`, `team`, `project_read` ou `project_write` ; `none` pour un outil local qui n'appelle jamais le serveur.

`input` et `output` sont du JSON Schema 2020-12. Un mot-clé inconnu est refusé, `format` compris : utiliser
`pattern`. Un `$ref` mène à une forme, ou à une liste du site (`../../studio-urls.json#/$defs/`, puis
`tab`, `settingName` ou `generator`), et ne peut ajouter qu'une description, dans les deux langues. Dans
`input` et `output`, une description facultative (élément de liste, alternative) suit les mêmes limites
quand elle est là : deux langues, 160 caractères au plus chacune. `x-short`, dans un `output` ou une forme, donne la
forme courte d'un résultat que beaucoup d'outils répètent : `tools/list` l'envoie à la place, sauf dans l'outil
`whole_in`, qui garde la forme complète. Les types, la référence et le contrôle des exemples gardent la forme complète
partout. La forme courte est décrite dans les deux langues, nomme `whole_in`, et n'a pas de `$ref` ; elle
n'est sans description que si les consignes nomment son champ et disent comment le lire, comme pour `warnings` (le contrôle ne cherche que le nom) ; `whole_in` est un outil dont le
résultat a la même forme complète. Elle ne doit rien refuser de ce que la forme complète accepte : le contrôle ne le vérifie que
sur les exemples des outils, le reste est à relire. Le `$ref` qui mène à une telle forme ne peut pas la décrire autrement. Un `output` refuse les champs qu'il ne nomme pas
(`additionalProperties: false`), et les réponses sont vérifiées ainsi ; `tools/list` retire ce mot-clé des résultats, pour qu'un
client accepte un champ ajouté plus tard, et le garde dans `input`. `deprecated.since` est la version en
préparation. Dans un exemple, `$fixture.nom` remplace une valeur des données de test et `$any`, en sortie
seulement, n'importe quelle valeur. `given` nomme le jeu de données de test ; chaque exemple est joué seul, depuis un
nouveau départ : il ne voit jamais ce qu'un autre a écrit. Une liste est comparée en entier : quand sa longueur dépend de ce que contient le
site (pages trouvées, réglages conseillés), écrire `$any` pour la liste. La référence montre la forme de ses éléments,
d'après `output`.
Le serveur hébergé rejoue les exemples de ses outils : un outil hébergé ne montre que ce que ce
serveur répond, jamais ce que le paquet local ajoute.
