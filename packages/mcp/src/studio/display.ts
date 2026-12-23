// Whether this computer can show a window at all. No window is opened to know it.
import { connect, type NetConnectOpts } from 'node:net'
import { isAbsolute, join } from 'node:path'
import type { StudioWindow } from './program.js'

type Env = Record<string, string | undefined>

/** In milliseconds, for a display server to accept a connection. */
const LIMIT = 1000

/**
 * On Linux, the rule of display.rs in apps/studio-window: an X11 or a Wayland server answers, and nothing is started.
 * Windows and macOS only tell a native program: the one of the window is asked. When it is not there, or does not
 * answer, only a remote shell counts as no session.
 */
export async function hasGraphicalSession(
	env: Env,
	window: Pick<StudioWindow, 'findsSession'> | null,
	platform: NodeJS.Platform = process.platform
): Promise<boolean> {
	if (platform === 'win32' || platform === 'darwin')
		return !env.SSH_CONNECTION && (await window?.findsSession()) !== false
	const answers = await Promise.all([xServerAnswers(env.DISPLAY), waylandAnswers(env)])
	return answers.includes(true)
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
