// The SDK of games: installing it with the code of the tools, and running its commands.
import { CliError, EXIT, type Command } from './cli.js'

export const sdkCommand: Command = {
	name: 'sdk',
	usage: 'sdk <install|list|use|command of the SDK> [arguments]',
	summary: {
		en: 'Install the SDK of games and run its commands',
		fr: 'Installer le SDK de jeux et lancer ses commandes'
	},
	help: { en: '', fr: '' },
	raw: true,
	async run() {
		throw new CliError(EXIT.failed, 'command.unavailable', {
			en: 'Not written yet.',
			fr: 'Pas encore écrite.'
		})
	}
}
