// Whether this computer can show a window at all. No window is opened to know it.
import { execFile } from 'node:child_process'
import { connect, type NetConnectOpts } from 'node:net'
import { isAbsolute, join, win32 } from 'node:path'
import { promisify } from 'node:util'
import type { StudioWindow } from './program.js'

type Env = Record<string, string | undefined>

/** In milliseconds, for a display server to accept a connection. */
const LIMIT = 1000

/** In milliseconds, for a command of the system: the client is waiting for the list of the tools. */
const LOOK = 5000

/** Runs a command, and gives what it writes. */
type Run = (command: string, args: string[]) => Promise<string>
const run: Run = async (command, args) =>
	(await promisify(execFile)(command, args, { timeout: LOOK, windowsHide: true })).stdout

/**
 * On Linux, the rule of display.rs in apps/studio-window: an X11 or a Wayland server answers, and nothing is started.
 * On Windows and macOS the program of the window is asked, then the system when that program is turned off, is not there
 * or does not answer. When nobody can tell, the tools stay: a call says why there is no window.
 */
export async function hasGraphicalSession(
	env: Env,
	window: Pick<StudioWindow, 'findsSession'> | null,
	platform: NodeJS.Platform = process.platform,
	ask: Run = run
): Promise<boolean> {
	if (platform === 'win32' || platform === 'darwin')
		return (
			!env.SSH_CONNECTION &&
			((await window?.findsSession()) ?? (await systemFindsSession(env, platform, ask))) !==
				false
		)
	const answers = await Promise.all([xServerAnswers(env.DISPLAY), waylandAnswers(env)])
	return answers.includes(true)
}

/** Whether the system says that this process is in the session of a user with a screen, or null when it does not say. */
export async function systemFindsSession(
	env: Env,
	platform: NodeJS.Platform,
	ask: Run = run
): Promise<boolean | null> {
	try {
		if (platform === 'darwin') {
			// Aqua is the graphical session. A service is in System, a remote shell in Background.
			const name = (await ask('/bin/launchctl', ['managername'])).trim()
			return name ? name === 'Aqua' : null
		}
		if (!env.SYSTEMROOT) return null
		// "node.exe","4242","Console","1","50,000 K". Services and remote shells are in the session 0, without a desktop.
		const line = await ask(win32.join(env.SYSTEMROOT, 'System32', 'tasklist.exe'), [
			...['/FI', `PID eq ${process.pid}`],
			...['/FO', 'CSV', '/NH']
		])
		const session = /^"[^"]*","\d+","[^"]*","(\d+)"/m.exec(line)?.[1]
		return session === undefined ? null : session !== '0'
	} catch {
		return null
	}
}

/**
 * `:0` and `unix:0` are local. Another name is a server reached by the network, such as the one of a remote shell, which
 * may be long gone. The part before a `/` is a protocol, or the name of this computer.
 */
async function xServerAnswers(name = ''): Promise<boolean> {
	const [, host, number] = /^(?:.*\/)?(.*):(\d+)(?:\.\d+)?$/.exec(name) ?? []
	if (host === undefined) return false
	if (host !== '' && host !== 'unix') {
		const port = 6000 + Number(number)
		return port < 65_536 && accepts({ host: host.replace(/^\[(.*)\]$/, '$1'), port })
	}
	const path = `/tmp/.X11-unix/X${number}`
	// Some servers only have the abstract name, which starts with a zero byte and only exists on Linux.
	return (await accepts({ path })) || accepts({ path: `\0${path}` })
}

async function waylandAnswers({ WAYLAND_DISPLAY: name, XDG_RUNTIME_DIR: folder }: Env) {
	if (name && isAbsolute(name)) return accepts({ path: name })
	return folder && isAbsolute(folder)
		? accepts({ path: join(folder, name || 'wayland-0') })
		: false
}

function accepts(server: NetConnectOpts): Promise<boolean> {
	return new Promise((resolve) => {
		const socket = connect(server)
		const answer = (value: boolean) => {
			socket.destroy()
			resolve(value)
		}
		socket.setTimeout(LIMIT, () => answer(false))
		socket.once('connect', () => answer(true)).once('error', () => answer(false))
	})
}
