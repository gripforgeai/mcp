// The agents of this computer: connecting them to GripForge, and starting them connected.
import type { Command } from '../cli.js'
import { AGENT_NAMES, connect, disconnect } from './connect.js'
import { launch, NO_PROMPT } from './launch.js'

export { findProgram } from './find.js'
export { agentStates, type AgentState } from './state.js'

export const agentCommands: Command[] = [
	{
		name: 'connect',
		usage: `connect <${AGENT_NAMES}> [--yes] [--replace]`,
		summary: {
			en: 'Connect an agent to GripForge',
			fr: 'Relier un agent à GripForge'
		},
		help: {
			en: `Adds GripForge to the settings of the agent, for every folder. What will be written is shown first, and the rest of the
file is kept. Your key is not written there: the agent reads GRIPFORGE_API_KEY each time it starts.

--yes      does not ask before writing
--replace  takes the place of an entry "gripforge" that this command did not write`,
			fr: `Ajoute GripForge aux réglages de l'agent, pour tous les dossiers. Ce qui sera écrit est montré d'abord, et le reste du
fichier est gardé. Votre clé n'y est pas écrite : l'agent lit GRIPFORGE_API_KEY à chaque lancement.

--yes      ne demande pas avant d'écrire
--replace  prend la place d'une entrée « gripforge » que cette commande n'a pas écrite`
		},
		run: (args, cli) => connect(args, cli)
	},
	{
		name: 'disconnect',
		usage: `disconnect <${AGENT_NAMES}> [--yes]`,
		summary: { en: 'Undo connect', fr: 'Défaire connect' },
		help: {
			en: 'Takes out of the settings of the agent the entry that connect wrote. The rest is kept.',
			fr: "Retire des réglages de l'agent l'entrée que connect a écrite. Le reste est gardé."
		},
		run: (args, cli) => disconnect(args, cli)
	},
	starting('claude', 'Claude Code', {
		en: '',
		fr: ''
	}),
	starting('codex', 'Codex', {
		en: '\nIf your settings of Codex have "developer_instructions", yours are kept and this text is not added.',
		fr: '\nSi vos réglages de Codex ont « developer_instructions », les vôtres sont gardées et ce texte n’est pas ajouté.'
	})
]

function starting(id: string, name: string, more: Command['help']): Command {
	return {
		name: id,
		usage: `${id} [${NO_PROMPT}] [arguments of ${name}]`,
		summary: { en: `Start ${name} with GripForge`, fr: `Lancer ${name} avec GripForge` },
		help: {
			en: `Starts the ${name} of this computer, connected to GripForge for this time. Nothing is written in its settings, and
its arguments are passed on as they are.

A short text tells it what GripForge does, and when to ask you. ${NO_PROMPT}, just after "${id}", leaves it out.${more.en}`,
			fr: `Lance le ${name} de ce poste, relié à GripForge pour cette fois. Rien n'est écrit dans ses réglages, et ses arguments
sont transmis tels quels.

Un court texte lui dit ce que fait GripForge, et quand vous demander. ${NO_PROMPT}, juste après « ${id} », s'en passe.${more.fr}`
		},
		raw: true,
		run: (args, cli) => launch(id, args, cli)
	}
}
