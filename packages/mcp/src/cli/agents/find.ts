import { readFileSync, statSync } from 'node:fs'
import { posix, win32 } from 'node:path'
import { CliError, EXIT } from '../cli.js'
import type { Host } from './host.js'

/** What is really started: on Windows, a script of npm is replaced by the program that it calls. */
export interface Found {
	command: string
	before: string[]
}

/** The program of that name in the PATH, or null. Nothing is started to find it. */
export function findProgram(name: string, { env, platform }: Pick<Host, 'env' | 'platform'>) {
	const windows = platform === 'win32'
	const { delimiter, isAbsolute, join } = windows ? win32 : posix
	const path = Object.entries(env).find(([key]) => key.toUpperCase() === 'PATH')?.[1] ?? ''
	// A program of the current folder is not started in place of the agent.
	for (const folder of path.split(delimiter).filter((one) => isAbsolute(one))) {
		const file = join(folder, windows ? `${name}.exe` : name)
		if (windows ? isFile(file) : isProgram(file)) return { command: file, before: [] }
		const script = join(folder, `${name}.cmd`)
		if (windows && isFile(script))
			return behindScript(readFileSync(script, 'utf8'), folder, name)
	}
	return null
}

/**
 * Node.js starts a .cmd only through a shell, which would read the arguments of the user again. The script that npm
 * writes ends with the file to start: that file is started instead.
 */
export function behindScript(script: string, folder: string, name: string): Found {
	const target = /"%(?:~dp0|dp0%)\\([^"%]+)"\s+%\*/.exec(script)?.[1]
	if (!target)
		throw new CliError(
			EXIT.missing,
			'agent.not_startable',
			{
				en: `${name}.cmd was found, but not the program behind it.`,
				fr: `${name}.cmd a été trouvé, mais pas le programme qu'il lance.`
			},
			{
				en: `Install the version of ${name} that has a ${name}.exe.`,
				fr: `Installez la version de ${name} qui a un ${name}.exe.`
			}
		)
	const file = win32.join(folder, target)
	return /\.exe$/i.test(file)
		? { command: file, before: [] }
		: { command: process.execPath, before: [file] }
}

/** Null when it is not there, or in a folder that this user cannot open. */
function modeOf(path: string): number | null {
	try {
		const info = statSync(path)
		return info.isFile() ? info.mode : null
	} catch {
		return null
	}
}

const isFile = (path: string) => modeOf(path) !== null
const isProgram = (path: string) => ((modeOf(path) ?? 0) & 0o111) !== 0
