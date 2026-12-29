// The command `gripforge`, started as a person or a script starts it.
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { text } from 'node:stream/consumers'
import { installProgram } from '#support/mcp-client.mjs'

/** @returns {string} path of an empty folder, removed at the end of the test */
export function emptyFolder(t) {
	const folder = mkdtempSync(join(tmpdir(), 'gripforge-cli-'))
	t.after(() => rmSync(folder, { recursive: true, force: true }))
	return folder
}

/**
 * Runs the command to its end, in a home of its own: nothing of the computer is read nor changed.
 * @param {import('node:test').TestContext} t
 * @param {string[]} args
 * @param {{ env?: Record<string, string>, input?: string, command?: string, home?: string }} [options]
 * @returns {Promise<{ code: number | null, out: string, err: string }>}
 */
export async function gripforge(
	t,
	args,
	{ env = {}, input = '', command = installProgram(t), home = emptyFolder(t) } = {}
) {
	const child = spawn(process.execPath, [command, ...args], {
		cwd: home,
		env: {
			NODE_OPTIONS: process.env.NODE_OPTIONS,
			SYSTEMROOT: process.env.SYSTEMROOT,
			PATH: '',
			HOME: home,
			USERPROFILE: home,
			LOCALAPPDATA: join(home, 'AppData'),
			LANG: 'C',
			...env
		},
		stdio: ['pipe', 'pipe', 'pipe']
	})
	t.after(() => child.kill('SIGKILL'))
	child.stdin.on('error', () => {}).end(input)
	const ended = new Promise((resolve) => child.once('close', resolve))
	const [out, err, code] = await Promise.all([text(child.stdout), text(child.stderr), ended])
	return { code, out, err }
}

/** Why a test that needs a terminal is left out, or false. */
export const NO_TERMINAL =
	(process.platform !== 'linux' || spawnSync('script', ['--version']).status !== 0) &&
	'needs the "script" of util-linux'

/**
 * The same, in a terminal, made by the command `script` of Linux.
 * @param {{ env?: Record<string, string>, replies?: [RegExp, string][], input?: string }} [options] `input`: a file to read
 * instead of the terminal. `replies`: what to type once a text is shown
 */
export async function terminal(t, args, { env = {}, replies = [], input } = {}) {
	const home = emptyFolder(t)
	const quoted = [process.execPath, installProgram(t), ...args].map((arg) => `'${arg}'`).join(' ')
	// exec: the shell of "script" would otherwise receive Ctrl+C too, and answer in place of the command.
	const command = `exec ${quoted}${input === undefined ? '' : ` < '${input}'`}`
	const child = spawn('script', ['--quiet', '--return', '--command', command, '/dev/null'], {
		cwd: home,
		env: {
			NODE_OPTIONS: process.env.NODE_OPTIONS,
			PATH: process.env.PATH,
			HOME: home,
			LANG: 'C',
			...env
		},
		stdio: ['pipe', 'pipe', 'inherit']
	})
	t.after(() => child.kill('SIGKILL'))
	let out = ''
	const left = [...replies]
	child.stdout.setEncoding('utf8').on('data', (chunk) => {
		out += chunk
		if (left[0]?.[0].test(out)) child.stdin.write(left.shift()[1])
	})
	const code = await new Promise((resolve) => child.once('close', resolve))
	return { code, out }
}
