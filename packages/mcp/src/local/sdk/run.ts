// Running `bin/sdk` of an installed version. What it answers is passed on as it is: the rules of a project are in the
// SDK, never here. docs of its format: tools/workbench/schema/sdk-output.schema.json, in each version.
import { spawn, type ChildProcess } from 'node:child_process'
import { once } from 'node:events'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { LocalFailure } from '../tool.js'
import type { Installed } from './store.js'

/** The answer of the SDK, `{ schema, command, ok, … }`. */
export type Answer = Record<string, unknown> & { ok: boolean }

export interface Demo {
	project: string
	version: string
	answer: Answer
}

/** In milliseconds. The compiler reads a whole project; a server only has to give its address. */
const LONGEST = { command: 10 * 60_000, demo: 60_000 }
/** Between asking a process to stop and stopping it. */
const GRACE = 3000
const LARGEST_ANSWER = 16 * 1024 * 1024

/**
 * Loaded before the command: it stops with this program, even when this one is killed at once. The channel between the two
 * closes then, and carries nothing else.
 */
const FOLLOW = `data:text/javascript,${encodeURIComponent(
	"process.once('disconnect',()=>process.kill(process.pid,'SIGTERM'));process.channel?.unref()"
)}`

export type Runner = ReturnType<typeof createRunner>

export function createRunner(env: NodeJS.ProcessEnv) {
	const children = new Set<ChildProcess>()
	const demos = new Map<string, Demo & { child: ChildProcess }>()

	function launch({ path }: Installed, args: string[]) {
		// The key is for the server of GripForge only.
		const others = { ...env, GRIPFORGE_API_KEY: undefined }
		const child = spawn(
			process.execPath,
			['--import', FOLLOW, join(path, 'bin', 'sdk'), ...args, '--json'],
			{ cwd: path, env: others, stdio: ['ignore', 'pipe', 'pipe', 'ipc'], windowsHide: true }
		)
		children.add(child)
		child.once('close', () => children.delete(child))
		return child
	}

	/** Reads the answer of a command: at its end, or for a server as soon as a whole line gives it. */
	async function answerOf(child: ChildProcess, isServer: boolean, signal: AbortSignal) {
		let out = ''
		let said = ''
		child
			.stderr!.setEncoding('utf8')
			.on('data', (text) => (said = `${said}${text}`.slice(-2000)))
		const limit = isServer ? LONGEST.demo : LONGEST.command
		const late = AbortSignal.any([signal, AbortSignal.timeout(limit)])
		let resolve!: (answer: Answer | null) => void
		let reject!: (reason: unknown) => void
		const promise = new Promise<Answer | null>((...ends) => ([resolve, reject] = ends))
		child.stdout!.setEncoding('utf8').on('data', (text) => {
			if (out.length < LARGEST_ANSWER) out += text
			const [line, rest] = out.split('\n', 2)
			if (isServer && rest !== undefined) {
				const answer = readAnswer(line!)
				if (answer) resolve(answer)
			}
		})
		child.once('error', () => resolve(null))
		child.once('close', () => resolve(readAnswer(out)))
		const stopped = () => reject(late.reason)
		late.addEventListener('abort', stopped, { once: true })
		if (late.aborted) stopped()
		try {
			const answer = await promise
			if (answer) return answer
			const last = said.trim().split('\n').at(-1)?.slice(0, 300)
			throw failed(last || `exit code ${child.exitCode ?? 'unknown'}`)
		} catch (error) {
			void stop(child)
			if (signal.aborted || error instanceof LocalFailure) throw error
			throw failed(`no answer after ${limit / 1000} seconds`)
		} finally {
			late.removeEventListener('abort', stopped)
		}
	}

	async function stop(child: ChildProcess) {
		if (child.exitCode !== null || child.signalCode !== null) return
		const closed = once(child, 'close').catch(() => {})
		child.kill('SIGTERM')
		await Promise.race([closed, wait(GRACE, undefined, { ref: true })])
		if (child.exitCode === null && child.signalCode === null) {
			child.kill('SIGKILL')
			await closed
		}
	}

	return {
		run: (version: Installed, args: string[], signal: AbortSignal) =>
			answerOf(launch(version, args), false, signal),

		/** Serves a project, until it is stopped. The one that is served already is given again. */
		async play(version: Installed, project: string, args: string[], signal: AbortSignal) {
			const known = demos.get(project)
			if (known) return known
			const child = launch(version, args)
			const answer = await answerOf(child, true, signal)
			const demo = { project, version: version.id, answer, child }
			// Asked for twice at once: one server is enough.
			const other = demos.get(project)
			if (other) {
				await stop(child)
				return other
			}
			if (answer.ok && child.exitCode === null && child.signalCode === null) {
				demos.set(project, demo)
				child.once('close', () => demos.get(project) === demo && demos.delete(project))
			}
			return demo
		},

		demos: (): Demo[] => [...demos.values()],

		/** Stops the demo of a project, or all of them. Gives those that were running. */
		async stop(project?: string): Promise<Demo[]> {
			const chosen = [...demos.values()].filter(
				(demo) => project === undefined || demo.project === project
			)
			for (const { project: name } of chosen) demos.delete(name)
			await Promise.all(chosen.map(({ child }) => stop(child)))
			return chosen
		},

		close() {
			for (const child of children) void stop(child)
		}
	}
}

const failed = (detail: string) => new LocalFailure({ code: 'sdk.command_failed', detail })

function readAnswer(text: string): Answer | null {
	try {
		const value = JSON.parse(text)
		return typeof value?.ok === 'boolean' ? value : null
	} catch {
		return null
	}
}
