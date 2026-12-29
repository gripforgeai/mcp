// The tools of the MCP server, typed by hand or by a script.
import { CliError, EXIT, type Command } from './cli.js'

const soon = async (): Promise<number> => {
	throw new CliError(EXIT.failed, 'command.unavailable', {
		en: 'Not written yet.',
		fr: 'Pas encore écrite.'
	})
}

export const callCommands: Command[] = [
	{
		name: 'tools',
		usage: 'tools [tool]',
		summary: {
			en: 'List the tools, or describe one',
			fr: 'Lister les outils, ou en décrire un'
		},
		help: { en: '', fr: '' },
		run: soon
	},
	{
		name: 'call',
		usage: 'call <tool> [json] [--yes]',
		summary: { en: 'Call a tool', fr: 'Appeler un outil' },
		help: { en: '', fr: '' },
		run: soon
	}
]
