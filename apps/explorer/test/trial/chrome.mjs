// The Chrome of the computer, driven through its debugging protocol. No package: Node.js has the WebSocket client.
// A browser that was started is always stopped: when it does not answer, when the trial fails or runs out of time,
// and when this program ends for any reason.
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { temporaryFolder } from '../temporary.mjs'

const NAMES = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']

/** @returns {string | null} the first browser found in the folders of PATH */
export function findChrome() {
	for (const folder of (process.env.PATH ?? '').split(delimiter))
		for (const name of NAMES) if (existsSync(join(folder, name))) return join(folder, name)
	return null
}

/** Stops a browser and the programs it started, at once. */
function kill(child) {
	if (child.exitCode !== null || child.signalCode !== null || !child.pid) return
	try {
		// Started as the head of its own group: the whole group goes.
		process.kill(-child.pid, 'SIGKILL')
	} catch {
		child.kill('SIGKILL')
	}
}

/**
 * Starts a browser without a window and opens one page.
 *
 * @param {string} program
 * @param {object} [options]
 * @param {number} [options.startTimeout] how long the browser has to say where it listens, in milliseconds
 * @param {string[]} [options.args] in place of the arguments of a browser, for the test of this file
 * @returns {Promise<{ send: (method: string, params?: object, sessionId?: string) => Promise<any>,
 *   on: (listener: (message: any) => void) => void, sessionId: string, close: () => Promise<void> }>}
 */
export async function startChrome(program, { startTimeout = 20_000, args } = {}) {
	const profile = temporaryFolder('gfx-chrome-')
	const child = spawn(
		program,
		args ?? [
			'--headless=new',
			'--remote-debugging-port=0',
			`--user-data-dir=${profile}`,
			'--no-first-run',
			'--no-default-browser-check',
			'--disable-background-networking',
			'--disable-component-update',
			'--disable-sync',
			'--disable-gpu',
			'--no-sandbox',
			'about:blank'
		],
		{ stdio: 'ignore', detached: process.platform !== 'win32' }
	)
	// Whatever ends this program, the browser does not outlive it, and its profile does not stay.
	const atExit = () => {
		kill(child)
		rmSync(profile, { recursive: true, force: true })
	}
	const onSignal = (signal) => {
		atExit()
		process.kill(process.pid, signal)
	}
	process.once('exit', atExit)
	for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, onSignal)
	const exited = new Promise((resolve) => {
		child.once('exit', resolve)
		child.once('error', resolve)
	})
	/** @type {WebSocket | undefined} */
	let socket
	let closed = false
	async function close() {
		if (closed) return
		closed = true
		socket?.close()
		kill(child)
		await exited
		process.off('exit', atExit)
		for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.off(signal, onSignal)
		rmSync(profile, { recursive: true, force: true, maxRetries: 5 })
	}

	try {
		const portFile = join(profile, 'DevToolsActivePort')
		const limit = Date.now() + startTimeout
		while (!existsSync(portFile)) {
			if (child.exitCode !== null || child.signalCode !== null)
				throw new Error(`${program} stopped before it listened`)
			if (Date.now() > limit) throw new Error(`${program} did not listen in time`)
			await wait(100)
		}
		const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n')
		const opened = new WebSocket(`ws://127.0.0.1:${port}${path}`)
		socket = opened
		await new Promise((resolve, reject) => {
			opened.addEventListener('open', resolve)
			opened.addEventListener('error', reject)
		})
		let next = 0
		const pending = new Map()
		const listeners = []
		opened.addEventListener('message', ({ data }) => {
			const message = JSON.parse(data)
			if (message.id && pending.has(message.id)) {
				const { resolve, reject } = pending.get(message.id)
				pending.delete(message.id)
				if (message.error) reject(new Error(message.error.message))
				else resolve(message.result)
			} else for (const listener of listeners) listener(message)
		})
		opened.addEventListener('close', () => {
			for (const { reject } of pending.values()) reject(new Error('The browser is closed'))
			pending.clear()
		})
		const send = (method, params = {}, sessionId) =>
			new Promise((resolve, reject) => {
				if (closed) return reject(new Error('The browser is closed'))
				const id = ++next
				pending.set(id, { resolve, reject })
				opened.send(JSON.stringify({ id, method, params, sessionId }))
			})
		const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
		const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
		return { send, on: (listener) => listeners.push(listener), sessionId, close }
	} catch (error) {
		await close()
		throw error
	}
}
