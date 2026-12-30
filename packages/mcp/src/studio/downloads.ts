// Where the window saves the files that the user asks for in a studio. The program cleans their names, replaces nothing
// and opens nothing.
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { isAbsolute, join } from 'node:path'

/** A folder of our own in the downloads of this user, there or not. */
export const downloadsFolder = (env: Record<string, string | undefined>) =>
	join(
		(process.platform === 'linux' && declared(env)) || join(homedir(), 'Downloads'),
		'GripForge'
	)

/** On Linux, the folder has a name in the language of the user, written in a file of the desktop. */
function declared(env: Record<string, string | undefined>): string | null {
	const { XDG_CONFIG_HOME: config } = env
	const folder = config && isAbsolute(config) ? config : join(homedir(), '.config')
	try {
		const text = readFileSync(join(folder, 'user-dirs.dirs'), 'utf8')
		const [, value = ''] = /^XDG_DOWNLOAD_DIR="(.+)"$/m.exec(text) ?? []
		const path = value.replace(/^\$HOME(?=\/|$)/, homedir()).replace(/\/+$/, '')
		// The home folder itself means that there is none.
		return isAbsolute(path) && path !== homedir() ? path : null
	} catch {
		return null
	}
}
