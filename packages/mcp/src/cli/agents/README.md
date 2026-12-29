# agents

The agents of this computer: connecting them to GripForge, undoing it, and starting them connected.

- `agents.ts`: one description per agent: its settings file, the entry it expects, what it takes on the command line. A new
  agent is added here.
- `connect.ts`: `connect` and `disconnect`. `launch.ts`: `claude` and `codex`. `prompt.ts`: the text given at the start,
  made of sentences of the contract. `state.ts`: which agents are there and connected, for `doctor`.
- `formats.ts`: changing one entry of a JSON or TOML file. `settings-file.ts`: reading and replacing that file.
- `find.ts`: the program in the PATH. `start.ts`: starting it. `host.ts`: the computer, which a test replaces.

An entry names the variable `GRIPFORGE_API_KEY`, and never holds the key. Claude Code changes its settings itself, with its
own commands, because it writes the same file while it is open. The other files are edited here: the result is read again
before it is written, and the file is left alone when anything else would change.

**Français.** Les agents de ce poste : les relier à GripForge, le défaire, et les lancer déjà reliés. `agents.ts` décrit chaque
agent : son fichier de réglages, l'entrée attendue, ce qu'il prend en ligne de commande ; un nouvel agent s'ajoute là.
`connect.ts` porte `connect` et `disconnect`, `launch.ts` porte `claude` et `codex`, `prompt.ts` le texte donné au lancement, fait
de phrases du contrat, `state.ts` les agents présents et reliés, pour `doctor`. `formats.ts` change une entrée d'un fichier JSON ou TOML, `settings-file.ts` lit et remplace ce fichier.
`find.ts` cherche le programme dans le PATH, `start.ts` le lance, `host.ts` est le poste, qu'un essai remplace. Une entrée nomme la
variable `GRIPFORGE_API_KEY` et ne contient jamais la clé. Claude Code change ses réglages lui-même, avec ses commandes, car il
écrit le même fichier quand il est ouvert. Les autres fichiers sont modifiés ici : le résultat est relu avant d'être écrit, et le
fichier est laissé tel quel si autre chose devait changer.
