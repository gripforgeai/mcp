// The program of apps/studio-window, started to show one page. It says what happens on its standard output, one
// JSON object per line, described by its schema/output.schema.json.
import { execFile, spawn, type ChildProcess } from 'node:child_process'
import { isAbsolute } from 'node:path'
import { createInterface } from 'node:readline'
import { promisify } from 'node:util'
import { isLocalPage } from '@gripforgeai/mcp-core'
import type { DeliveredWindow } from '../delivered-window.js'

/** `ended` settles when the window is gone, whoever closed it. */
export type Opening = { inWindow: true; ended: Promise<void> } | NotOpened
export interface NotOpened {
	inWindow: false
	/** Why, as the program says it (`browser.missing`), or one of `MISSING` and `STOPPED`. */
	reason: string
	detail?: string | undefined
	/** What the program says to do. */
	advice?: string | undefined
}

/** The program is not there. */
export const MISSING = 'program.missing'
/** It did not run, was too slow, or ended without a word. */
export const STOPPED = 'program.stopped'
/** Said by the program: the card asked for cannot be used here. */
export const CARD = 'gpu.unavailable'

/** The only settings that this package passes on without having read them. */
const MISUSED =
	'GRIPFORGE_STUDIO_HEADERS holds one "Name: value" per line, and none of the headers that a browser writes itself'

/** What the program accepts after `--gpu`. */
const CARDS = ['auto', 'nvidia', 'integrated', 'default']

/** Why the delivered window is not started. */
const REFUSALS = {
	missing: 'it was removed',
	unknown: 'this version came without a studio window for this system',
	different:
		'the studio window is not the one of this version: unzip both archives of the same version again'
}

export interface StudioWindow {
	/** Whether the program finds a graphical session, or null when it cannot be asked. No window opens. */
	findsSession(): Promise<boolean | null>
	/**
	 * In milliseconds, `limit` is how long to wait for the page once the window is there, and `start`, the same when it is
	 * left out, how long to wait for the window.
	 */
	open(url: URL, limit: number, signal: AbortSignal, start?: number): Promise<Opening>
	/** Closes every window, for good. */
	close(): void
}

export interface WindowOptions {
	program: string
	/** Given to the program as `--gpu`, which it takes as a wish of the user. Null: nothing is said. */
	gpu?: string | null
	env: Record<string, string | undefined>
	/** The configured server runs on this computer: its pages may too. */
	allowLocal: boolean
	/** Origin of the pages of another server, chosen by the user: never read in an answer or in a page. */
	origin?: string | null
	/** Where the files that the user asks for are saved. Null: they are refused. */
	downloads?: string | null
	/** For the window delivered with this version: asked before each start. */
	refusal?: DeliveredWindow['refusal'] | undefined
}

/**
 * For the program to end by itself, in milliseconds. Then it is killed, and its profile stays on the disk, with the
 * address and its token in the history. So this is longer than all that it may need, in launch.rs of
 * apps/studio-window: twice GRACE (5 s) for the browser, then 2 s to delete the profile.
 */
const GRACE = 15_000

/** In milliseconds, for the program to look at the computer: the client is waiting for the list of the tools. */
const LOOK = 5000

export function createStudioWindow({
	program,
	gpu = null,
	env,
	allowLocal,
	origin = null,
	downloads = null,
	refusal = async () => null
}: WindowOptions): StudioWindow {
	const running = new Set<ChildProcess>()
	let closed = false
	// The browser would inherit it.
	const withoutKey = Object.fromEntries(
		Object.entries(env).filter(([name]) => name.toUpperCase() !== 'GRIPFORGE_API_KEY')
	)

	/** A file that was unzipped or copied often loses the right to run. */
	const cannotRun = (code: string | undefined) =>
		failed(
			STOPPED,
			code !== 'EACCES'
				? code
				: process.platform === 'win32'
					? `this computer does not let "${program}" run`
					: `"${program}" is not allowed to run. In a terminal: chmod +x "${program}"`
		)

	/** The window closes with the standard input of the program. */
	function stop(child: ChildProcess) {
		child.stdin?.end()
		const timer = setTimeout(() => child.kill('SIGKILL'), GRACE).unref()
		child.once('exit', () => clearTimeout(timer))
	}

	/** The address holds a token: other users of the computer can read the arguments, so it is not one. */
	function start(url: URL) {
		const child = spawn(
			program,
			[
				'open',
				'--url-stdin',
				'--close-with-stdin',
				'--json',
				...(gpu ? ['--gpu', gpu] : []),
				...(allowLocal && isLocalPage(url) ? ['--allow-local-origin', url.origin] : []),
				...(origin ? ['--allow-origin', origin] : []),
				...(downloads ? ['--download-dir', downloads] : [])
			],
			// What it writes elsewhere is not ours, and might quote anything.
			{ env: withoutKey, stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true }
		)
		// It may stop without reading: its output, or its end, says why.
		child.stdin.on('error', () => {})
		child.stdin.write(`${url.href}\n`)
		return child
	}

	return {
		async findsSession() {
			if (!isAbsolute(program) || (await refusal())) return null
			try {
				const { stdout } = await promisify(execFile)(program, ['doctor', '--json'], {
					env: withoutKey,
					timeout: LOOK,
					windowsHide: true
				})
				const { available } = Object(parse(stdout).display)
				return typeof available === 'boolean' ? available : null
			} catch {
				return null
			}
		},
		async open(url, limit, signal, patience = limit) {
			if (!isAbsolute(program))
				return failed(MISSING, 'GRIPFORGE_STUDIO_WINDOW must be a complete path')
			if (gpu && !CARDS.includes(gpu))
				return failed(STOPPED, `GRIPFORGE_STUDIO_GPU must be ${CARDS.join(', ')}`)
			const refused = await refusal()
			if (refused) return failed(refused === 'missing' ? MISSING : STOPPED, REFUSALS[refused])
			if (closed || signal.aborted) return failed(STOPPED)
			let child: ReturnType<typeof start>
			try {
				child = start(url)
			} catch (error) {
				return cannotRun(codeOf(error))
			}
			running.add(child)
			child.once('close', () => running.delete(child))

			return new Promise((resolve) => {
				const shown = {
					inWindow: true as const,
					ended: new Promise<void>((end) => child.once('close', () => end()))
				}
				let answered = false
				const answer = (opening: Opening) => {
					answered = true
					clearTimeout(timer)
					signal.removeEventListener('abort', giveUp)
					resolve(opening)
				}
				const abandon = (detail: string) => {
					stop(child)
					answer(failed(STOPPED, detail))
				}
				const giveUp = () => abandon('cancelled')
				let timer = setTimeout(
					() =>
						abandon(
							`the browser had not started after ${Math.round(patience / 1000)} seconds`
						),
					patience
				)
				signal.addEventListener('abort', giveUp)

				child.once('error', (error) => {
					running.delete(child)
					const code = codeOf(error)
					answer(code === 'ENOENT' ? failed(MISSING, program) : cannotRun(code))
				})
				child.once('close', () => answer(failed(STOPPED, 'closed too early')))
				// Read until the end, even once the answer is given: a full pipe would freeze the program.
				createInterface({ input: child.stdout }).on('line', (line) => {
					const { type, http_status: status, code, how_to_fix: advice } = parse(line)
					if (type === 'opened' && !answered) {
						clearTimeout(timer)
						// A page that is slow to come is still in a window.
						timer = setTimeout(() => answer(shown), limit)
					} else if (type === 'loaded' && typeof status === 'number' && status >= 400)
						abandon(`HTTP ${status}`)
					else if (type === 'loaded') answer(shown)
					else if (type === 'error' && typeof code === 'string')
						answer({
							...failed(code, code === 'usage.invalid' ? MISUSED : undefined),
							...(typeof advice === 'string' && { advice })
						})
				})
			})
		},
		close() {
			closed = true
			for (const child of running) stop(child)
		}
	}
}

const failed = (reason: string, detail?: string): NotOpened => ({ inWindow: false, reason, detail })

/** Its message is not used: it may quote anything. */
const codeOf = (error: unknown) => (error as NodeJS.ErrnoException).code

function parse(line: string): Record<string, unknown> {
	try {
		return Object(JSON.parse(line))
	} catch {
		return {}
	}
}
