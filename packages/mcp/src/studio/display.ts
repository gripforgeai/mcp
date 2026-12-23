// Whether this computer can show a window at all. Nothing is started to know it.
import { connect } from 'node:net'
import { isAbsolute, join } from 'node:path'

type Env = Record<string, string | undefined>

/** In milliseconds, for a display server of this computer to accept a connection. */
const LIMIT = 1000

/**
 * On Linux, the rule of display.rs in apps/studio-window: an X11 or a Wayland server answers. Elsewhere there is one,
 * except through a remote shell: only the program of the window can know more, and says it when it opens one.
 */
export async function hasGraphicalSession(
	env: Env,
	platform: NodeJS.Platform = process.platform
): Promise<boolean> {
	if (platform === 'win32' || platform === 'darwin') return !env.SSH_CONNECTION
	const answers = await Promise.all([xServerAnswers(env.DISPLAY), waylandAnswers(env)])
	return answers.includes(true)
}

/** `:0` and `unix:0` are local. Another name is a server reached by the network: the browser will tell. */
async function xServerAnswers(name = ''): Promise<boolean> {
	const [, host, number] = /^(.*):(\d+)(?:\.\d+)?$/.exec(name) ?? []
	if (host === undefined) return false
	if (host !== '' && host !== 'unix') return true
	const path = `/tmp/.X11-unix/X${number}`
	// Some servers only have the abstract name, which starts with a zero byte and only exists on Linux.
	return (await accepts(path)) || accepts(`\0${path}`)
}

async function waylandAnswers({ WAYLAND_DISPLAY: name, XDG_RUNTIME_DIR: folder }: Env) {
	if (name && isAbsolute(name)) return accepts(name)
	return folder && isAbsolute(folder) ? accepts(join(folder, name || 'wayland-0')) : false
}

function accepts(path: string): Promise<boolean> {
	return new Promise((resolve) => {
		const socket = connect(path)
		const answer = (value: boolean) => {
			socket.destroy()
			resolve(value)
		}
		socket.setTimeout(LIMIT, () => answer(false))
		socket.once('connect', () => answer(true)).once('error', () => answer(false))
	})
}
