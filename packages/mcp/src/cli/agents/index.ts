// The agents of this computer: connecting them to GripForge, and starting them connected.
import { CliError, EXIT, type Command } from '../cli.js'

const soon = async (): Promise<number> => {
	throw new CliError(EXIT.failed, 'command.unavailable', {
		en: 'Not written yet.',
		fr: 'Pas encore écrite.'
	})
}

export const agentCommands: Command[] = [
	{
		name: 'connect',
		usage: 'connect <claude|codex> [--yes]',
		summary: {
			en: 'Connect an agent to GripForge',
			fr: 'Relier un agent à GripForge'
		},
		help: { en: '', fr: '' },
		run: soon
	},
	{
		name: 'disconnect',
		usage: 'disconnect <claude|codex> [--yes]',
		summary: { en: 'Undo connect', fr: 'Défaire connect' },
		help: { en: '', fr: '' },
		run: soon
	},
	{
		name: 'claude',
		usage: 'claude [arguments]',
		summary: {
			en: 'Start Claude Code with GripForge',
			fr: 'Lancer Claude Code avec GripForge'
		},
		help: { en: '', fr: '' },
		raw: true,
		run: soon
	},
	{
		name: 'codex',
		usage: 'codex [arguments]',
		summary: { en: 'Start Codex with GripForge', fr: 'Lancer Codex avec GripForge' },
		help: { en: '', fr: '' },
		raw: true,
		run: soon
	}
]
