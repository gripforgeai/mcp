// Says what is ready on this computer, and what to do about the rest.
import { CliError, EXIT, type Command } from './cli.js'

export const doctorCommand: Command = {
	name: 'doctor',
	usage: 'doctor',
	summary: {
		en: 'Check the key, its rights, the SDK and this computer',
		fr: 'Vérifier la clé, ses droits, le SDK et ce poste'
	},
	help: { en: '', fr: '' },
	async run() {
		throw new CliError(EXIT.failed, 'command.unavailable', {
			en: 'Not written yet.',
			fr: 'Pas encore écrite.'
		})
	}
}
