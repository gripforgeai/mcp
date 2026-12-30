# contract

The single source of what the GripForge MCP tools are: data only, no code. The code that reads and checks it
is in [packages/contract](../packages/contract/README.md); `npm run guard:contract` applies every rule.
After any change here, `npm run gen` writes the files that come from it: see
[generated/](../generated/README.md).

| Path                                                 | Content                                                                                                           |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| [tools/](tools/README.md)                            | One file per tool.                                                                                                |
| [schema/](schema/README.md)                          | The form of a tool file and of the lists below.                                                                   |
| [shapes/](shapes/README.md)                          | Results that several tools share: job, error, warning, spend, asset, page.                                        |
| [categories.json](categories.json)                   | The 7 categories and the objects each one may name, in the order of the menu of the site.                         |
| [verbs.json](verbs.json)                             | The 16 verbs, and the annotations each one imposes.                                                               |
| [studios.json](studios.json)                         | The pages of the site that a tool may mirror. `availability: planned`: no server opens it yet.                    |
| [studio-urls.json](studio-urls.json)                 | What the addresses of the studios and of the creation pages accept. Written by the site: never edited here.       |
| [studio-urls-awaited.json](studio-urls-awaited.json) | Pages that the site does not write yet, which a tool already offers. Emptied when the site writes them.           |
| [needs.json](needs.json)                             | The needs of an agent that helps to build a game. A need is what may justify a tool, not a promise of a tool.     |
| [errors.json](errors.json)                           | The stable codes of errors, warnings and failed jobs, and what to do about each one.                              |
| [guides/](guides/README.md)                          | The recipes: one file per task that takes several tools. `doc_get` serves them, and a skill is written from each. |
| [guides.json](guides.json)                           | The page that lists the recipes, and what an agent cannot do.                                                     |
| [instructions.en.md](instructions.en.md)             | The text an agent receives when it connects, sent as it is.                                                       |
| [released.json](released.json)                       | The stable tools of the last published version, to compare with. Empty before the first one.                      |

The lists are closed: a name that is not there is refused. Adding an entry is a change of its own, to be
explained in the pull request.

- **Errors.** `how_to_fix` may hold values in braces (`{scope}`), the same ones in both languages. The text of
  the error itself comes from GripForge. It is written here (`message`) only for the codes that the local
  package may give itself, without an answer from GripForge or when that answer has no text.
- **After the action.** What fails before it starts says so (`Nothing was started`). Once an action may have taken
  place, the code is `tool.outcome_unknown`, and a job that ends badly carries its own code (`job.…`, `asset.…`), or
  `job.failed` when it has none here. None of them tells the agent to start again: it could pay twice.
- **Addresses.** The server alone writes the address of a page, from the arguments of `studio_open` and
  `generation_open`. Their closed lists (tabs, settings, generators) are read in `studio-urls.json`, and never written
  in a tool file: it points to them with a `$ref`, see [schema/](schema/README.md). `npm run gen` writes them
  in `generated/`, with a page of the documentation for each page. When the site changes that file, copy it again with
  `npm run copy:urls -- <file>`, never by hand: see [tools/](../tools/README.md). A new page still has to be added to
  `studios.json` and to the `reflects` of its tool: the check says so.
  A page that the site does not write yet waits in `studio-urls-awaited.json`, in the form the site will give it: its tabs
  and settings join the lists, the reference marks it as coming, and no version is published while one is there. When the
  copy brings the page, the check asks to take it out of that file. A page that is shown alone, without signing in, is
  a page of `studios.json` too: a studio names it in `embed`, several studios may share it, and a page that only exists
  alone names itself.
- **Instructions.** They may only name stable tools. While the tools are being built, the names that are
  still waited for are listed in [tools/contract-awaited.json](../tools/contract-awaited.json); no version
  can be published until that list is empty. They may also name an argument, or a field of a result.
- **Recipes.** The instructions are short: the detail of a task is in a recipe of [guides/](guides/README.md), which an
  agent reads with `doc_get`. The instructions, or the description of a tool, name every recipe by its `doc_id`
  (`mcp/guides/<id>`); one that is named and does not exist is refused. A description that names a recipe stays short. Neither the instructions nor a recipe tells a price.
- **Releases.** The change that prepares a version writes its number and its stable tools in `released.json`.
  A published stable tool may then only leave after one minor version as `deprecated`, counted from the
  version that announces it.

**Français.** La source unique de ce que sont les outils MCP de GripForge : des données, aucun code. Le code
qui les lit et les vérifie est dans [packages/contract](../packages/contract/README.md) ;
`npm run guard:contract` applique toutes les règles. Après un changement ici, `npm run gen` écrit les fichiers qui en
viennent : voir [generated/](../generated/README.md). Un fichier par outil dans `tools/`, leur forme dans
`schema/`, les résultats partagés dans `shapes/`.

Les listes sont fermées : un nom absent est refusé, et ajouter une entrée s'explique dans la PR.
`studios.json` liste les pages du site qu'un outil peut refléter, et dit d'une page qu'aucun serveur ne l'ouvre encore (`availability: planned`).
`needs.json` liste les besoins d'un agent qui aide à créer un jeu : un besoin peut justifier un outil, il
n'en promet pas un.

- **Erreurs.** `how_to_fix` peut contenir des valeurs entre accolades (`{scope}`), les mêmes dans les deux
  langues. Le texte de l'erreur vient de GripForge ; il n'est écrit ici (`message`) que pour les codes que
  le paquet local peut donner lui-même, sans réponse de GripForge ou quand cette réponse n'a pas de texte.
- **Après l'action.** Ce qui échoue avant de commencer le dit (« Rien n'a été lancé »). Dès qu'une action a pu avoir
  lieu, le code est `tool.outcome_unknown`, et un travail qui finit mal porte le sien (`job.…`, `asset.…`), ou
  `job.failed` quand il n'en a pas ici. Aucun ne dit à l'agent de relancer : il pourrait payer deux fois.
  `errors.json` contient donc les codes des erreurs, des avertissements et des travaux en échec.
- **Adresses.** Seul le serveur écrit l'adresse d'une page, depuis les arguments de `studio_open` et de
  `generation_open`. Leurs listes fermées (onglets, réglages, générateurs) sont lues dans
  [studio-urls.json](studio-urls.json), écrit par le site et jamais modifié ici ; un fichier d'outil ne les écrit pas, il y mène
  par un `$ref`, voir [schema/](schema/README.md). `npm run gen` les écrit dans `generated/`, avec une page de
  documentation par studio et par page Créer. Quand le site change ce fichier, le recopier par
  `npm run copy:urls -- <fichier>`, jamais à la main : voir [tools/](../tools/README.md). Une page nouvelle s'ajoute encore à
  `studios.json` et au `reflects` de son outil : le contrôle le dit.
  Une page que le site n'écrit pas encore attend dans [studio-urls-awaited.json](studio-urls-awaited.json), sous la forme que
  le site lui donnera : ses onglets et réglages rejoignent les listes, la référence la marque « à venir », et aucune version
  n'est publiée tant qu'il en reste une. Quand la recopie apporte la page, le contrôle demande de la retirer de ce fichier.
  Une page montrée seule, sans connexion, est aussi une page de `studios.json` : un studio la nomme dans `embed`, plusieurs
  studios peuvent la partager, et une page qui n'existe que seule se nomme elle-même.
- **Instructions.** Elles ne nomment que des outils stables. Pendant la construction, les noms encore attendus
  sont dans [tools/contract-awaited.json](../tools/contract-awaited.json) ; aucune version ne peut être
  publiée tant que cette liste n'est pas vide. Elles peuvent aussi nommer un argument ou un champ de résultat.
- **Recettes.** Les consignes sont courtes : le détail d'une tâche est dans une recette de [guides/](guides/README.md), qu'un
  agent lit par `doc_get`. Les consignes, ou la description d'un outil, nomment chaque recette par son `doc_id`
  (`mcp/guides/<id>`) ; une recette nommée qui n'existe pas est refusée. Une description qui nomme une recette reste courte. Ni les consignes ni une recette ne disent un prix.
- **Versions.** Le changement qui prépare une version écrit son numéro et ses outils stables dans
  `released.json`. Un outil stable publié ne peut ensuite partir qu'après une version mineure en `deprecated`,
  comptée depuis la version qui l'annonce.
