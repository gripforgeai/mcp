import type { Language } from './cli.js'

/** The language of the computer: French when it is set to French, otherwise English. */
export function languageOf(
	env: NodeJS.ProcessEnv,
	system: () => string = () => Intl.DateTimeFormat().resolvedOptions().locale
): Language {
	// The order of the C library. Windows, and macOS outside a terminal, set none of them.
	const chosen = env.LC_ALL || env.LC_MESSAGES || env.LANG
	return /^fr(?:[_.@-]|$)/i.test(chosen || system()) ? 'fr' : 'en'
}
