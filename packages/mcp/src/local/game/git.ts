// Running Git, the one that the user has. What it needs to reach GripForge is given by its environment for one command:
// the arguments of a process are seen by every user of the computer, and a file would stay.
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import { delimiter, isAbsolute, join } from 'node:path'
import { LocalFailure } from '../tool.js'
import type { GitAccess } from './access.js'

export interface Answer {
	ok: boolean
	out: string
	/** What Git said, without any secret. */
	said: string
}

export type Git = ReturnType<typeof createGit>

/** In milliseconds. A game may hold a lot of models. */
const LONGEST = 10 * 60_000
/** Between asking Git to stop and stopping it. */
const GRACE = 3000
const LARGEST_OUTPUT = 1024 * 1024
/** The first version that reads its settings from the environment (GIT_CONFIG_COUNT). */
const OLDEST = [2, 31] as const

const HAS_GROUPS = process.platform !== 'win32'

/** Variables of Git that say where a repository is, or that write what goes through: only these ones are kept. */
const KEPT =
	/^GIT_(?:SSL_\w+|EXEC_PATH|(?:AUTHOR|COMMITTER)_\w+|CONFIG_(?:GLOBAL|SYSTEM|NOSYSTEM))$/i

export function createGit(env: NodeJS.ProcessEnv) {
	const base = Object.fromEntries(
		Object.entries(env).filter(
			// The key is for the server of GripForge only.
			([name]) => name !== 'GRIPFORGE_API_KEY' && (!/^GIT_/i.test(name) || KEPT.test(name))
		)
	)

	/** Runs one command in `folder`. With `access`, it may reach the repository of the game, and nothing else. */
	async function run(
		folder: string,
		args: string[],
		{
			signal,
			access,
			most = LARGEST_OUTPUT,
			input
		}: {
			signal: AbortSignal
			access?: GitAccess
			most?: number | undefined
			/** What the command reads. */
			input?: string
		}
	): Promise<Answer> {
		signal.throwIfAborted()
		const child = spawn(programOf(base), ['-C', folder, ...args], {
			env: { ...base, ...settingsOf(access) },
			stdio: ['pipe', 'pipe', 'pipe'],
			detached: HAS_GROUPS,
			windowsHide: true
		})
		// A command that ends without reading it says why by itself.
		child.stdin.on('error', () => {}).end(input)
		const text = { out: '', said: '' }
		child.stdout.setEncoding('utf8').on('data', (chunk) => {
			if (text.out.length < most) text.out += chunk
		})
		child.stderr.setEncoding('utf8').on('data', (chunk) => {
			text.said = `${text.said}${chunk}`.slice(-LARGEST_OUTPUT)
		})
		const late = AbortSignal.any([signal, AbortSignal.timeout(LONGEST)])
		const stop = () => {
			kill(child, 'SIGTERM')
			setTimeout(() => kill(child, 'SIGKILL'), GRACE).unref()
		}
		late.addEventListener('abort', stop, { once: true })
		try {
			const code = await new Promise<number | null>((resolve, reject) => {
				child.once('error', reject)
				child.once('close', resolve)
			})
			signal.throwIfAborted()
			if (late.aborted) throw gitFailed(`no end after ${LONGEST / 60_000} minutes`)
			return { ok: code === 0, out: text.out, said: withoutSecret(text.said, access) }
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw missing('Git')
			throw error
		} finally {
			late.removeEventListener('abort', stop)
		}
	}

	return {
		run,

		/** The same, for a command that must work. @returns its output, without the last end of line */
		async must(...[folder, args, options]: Parameters<typeof run>): Promise<string> {
			const { ok, out, said } = await run(folder, args, options)
			if (!ok) throw gitFailed(lastWords(said))
			return out.trimEnd()
		},

		async assertReady(folder: string, signal: AbortSignal) {
			const { out } = await run(folder, ['version'], { signal })
			const [major = 0, minor = 0] = (/(\d+)\.(\d+)/.exec(out)?.slice(1) ?? []).map(Number)
			if (major < OLDEST[0] || (major === OLDEST[0] && minor < OLDEST[1]))
				throw missing(`Git ${OLDEST.join('.')} or later`)
		},

		hasLfs: async (folder: string, signal: AbortSignal) =>
			(await run(folder, ['lfs', 'version'], { signal })).ok
	}
}

export const gitFailed = (detail: string) => new LocalFailure({ code: 'game.git_failed', detail })
export const missing = (detail: string) => new LocalFailure({ code: 'game.git_missing', detail })

/** The line that says why, among those that say what was being done. */
export function lastWords(said: string): string {
	const lines = said
		.split(/[\r\n]+/)
		.map((line) => line.trim())
		.filter(Boolean)
	const line = lines.findLast((text) => /^(?:fatal|error|remote):/i.test(text)) ?? lines.at(-1)
	return line?.slice(0, 300) ?? 'without a word'
}

const basic = (token: string) => Buffer.from(`gripforge:${token}`).toString('base64')

function withoutSecret(text: string, access: GitAccess | undefined): string {
	if (!access) return text
	return text.replaceAll(access.token, '[token]').replaceAll(basic(access.token), '[token]')
}

/** Settings of one command, over those of the user, of the computer and of the repository. */
function settingsOf(access: GitAccess | undefined): NodeJS.ProcessEnv {
	const settings: [name: string, value: string][] = [
		// Nothing is asked to the user nor to their store of passwords, and nothing stays there.
		['credential.helper', ''],
		// Whatever a repository says: one address, one protocol, no redirect.
		['protocol.allow', 'never'],
		['http.followRedirects', 'false'],
		['submodule.recurse', 'false'],
		['push.recurseSubmodules', 'no'],
		// No process goes on after the command, with its environment.
		['gc.auto', '0'],
		['maintenance.auto', 'false'],
		['core.fsmonitor', 'false']
	]
	if (access) {
		const { protocol } = new URL(access.url)
		settings.push(
			[`protocol.${protocol.slice(0, -1)}.allow`, 'always'],
			[`http.${access.url}.extraHeader`, `Authorization: Basic ${basic(access.token)}`],
			// Where Git LFS looks by itself, unless a file of the repository says otherwise.
			['lfs.url', `${access.url.replace(/(?:\.git)?\/?$/, '.git')}/info/lfs`],
			['lfs.locksverify', 'false']
		)
	}
	return {
		LC_ALL: 'C',
		GIT_TERMINAL_PROMPT: '0',
		GIT_ASKPASS: '',
		SSH_ASKPASS: '',
		// The big files are asked for once the folder is in place: a failure then leaves a clone that works.
		GIT_LFS_SKIP_SMUDGE: '1',
		GIT_CONFIG_COUNT: String(settings.length),
		...Object.fromEntries(
			settings.flatMap(([name, value], i) => [
				[`GIT_CONFIG_KEY_${i}`, name],
				[`GIT_CONFIG_VALUE_${i}`, value]
			])
		)
	}
}

/** On Windows, a name alone is first looked for in the current folder, which may be the one of a game. */
function programOf(env: NodeJS.ProcessEnv): string {
	if (HAS_GROUPS) return 'git'
	const path = Object.entries(env).find(([name]) => name.toLowerCase() === 'path')?.[1] ?? ''
	const found = path
		.split(delimiter)
		.filter(isAbsolute)
		.map((folder) => join(folder, 'git.exe'))
		.find((file) => existsSync(file))
	if (!found) throw missing('Git')
	return found
}

function kill(child: ChildProcess, signal: NodeJS.Signals) {
	if (!HAS_GROUPS || child.pid === undefined) child.kill(signal)
	else
		try {
			process.kill(-child.pid, signal)
		} catch {
			// Nobody is left.
		}
}
