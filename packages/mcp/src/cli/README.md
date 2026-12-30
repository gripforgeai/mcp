# cli

The command `gripforge`, for a person or a script. It has no tool of its own: everything goes through the code of the program
that an agent starts.

- `main.ts`: finds the command, gives it what it needs, and words what went wrong.
- `cli.ts`: the form of a command, its texts, its exit codes, and what `main` gives it.
- `language.ts`: French or English, as the computer is set.
- `signals.ts`: what a program started in this terminal receives when somebody stops it.
- [agents/](agents/README.md): `connect`, `disconnect`, `claude`, `codex`.
- `sdk.ts`: `sdk`. `doctor.ts`: `doctor`. `call.ts`: `tools` and `call`.

**Français.** La commande `gripforge`, pour une personne ou un script. Elle n'a aucun outil à elle : tout passe par le code du
programme qu'un agent lance. `main.ts` trouve la commande, lui donne ce qu'il faut et met les erreurs en mots. `cli.ts` porte la
forme d'une commande, ses textes et ses codes de sortie. `language.ts` choisit le français ou l'anglais, selon le poste.
`signals.ts` : ce que reçoit un programme lancé dans ce terminal quand on l'arrête. [agents/](agents/README.md) : `connect`,
`disconnect`, `claude`, `codex`. `sdk.ts` : `sdk`. `doctor.ts` : `doctor`. `call.ts` : `tools` et `call`.
