// The Chrome of the computer, driven through its debugging protocol. No package: Node.js has the WebSocket client.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'

const NAMES = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']

/** @returns {string | null} the first browser found in the folders of PATH */
export function findChrome() {
	for (const folder of (process.env.PATH ?? '').split(delimiter))
		for (const name of NAMES) if (existsSync(join(folder, name))) return join(folder, name)
	return null
}

/**
 * Starts a browser without a window and opens one page.
 *
 * @param {string} program
 * @returns {Promise<{ send: (method: string, params?: object, sessionId?: string) => Promise<any>,
 *   on: (listener: (message: any) => void) => void, sessionId: string, close: () => Promise<void> }>}
 */
export async function startChrome(program) {
	const profile = mkdtempSync(join(tmpdir(), 'gfx-chrome-'))
	const child = spawn(
		program,
		[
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
		{ stdio: 'ignore' }
	)
	const portFile = join(profile, 'DevToolsActivePort')
	for (let i = 0; i < 200 && !existsSync(portFile); i++) await wait(100)
	const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n')
	const socket = new WebSocket(`ws://127.0.0.1:${port}${path}`)
	await new Promise((resolve, reject) => {
		socket.addEventListener('open', resolve)
		socket.addEventListener('error', reject)
	})
	let next = 0
	const pending = new Map()
	const listeners = []
	socket.addEventListener('message', ({ data }) => {
		const message = JSON.parse(data)
		if (message.id && pending.has(message.id)) {
			const { resolve, reject } = pending.get(message.id)
			pending.delete(message.id)
			if (message.error) reject(new Error(message.error.message))
			else resolve(message.result)
		} else for (const listener of listeners) listener(message)
	})
	const send = (method, params = {}, sessionId) =>
		new Promise((resolve, reject) => {
			const id = ++next
			pending.set(id, { resolve, reject })
			socket.send(JSON.stringify({ id, method, params, sessionId }))
		})
	const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
	const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
	return {
		send,
		on: (listener) => listeners.push(listener),
		sessionId,
		async close() {
			socket.close()
			child.kill()
			await new Promise((resolve) => child.once('exit', resolve))
			rmSync(profile, { recursive: true, force: true, maxRetries: 5 })
		}
	}
}
