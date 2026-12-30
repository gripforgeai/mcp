// Plays the part of the program of apps/studio-window: it reads an address, says the lines it was given, and writes
// down what it received. Its lines are checked against the schema of the real one.
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { createValidator, problemsOf } from '@gripforgeai/mcp-contract'

const schema = JSON.parse(
	readFileSync(
		fileURLToPath(import.meta.resolve('#studio-window/schema/output.schema.json')),
		'utf8'
	)
)
const isLine = createValidator().compile(schema)
const line = (event) => {
	const value = { schema: 'gripforge.studio-window/1', ...event }
	const problems = problemsOf(isLine, value)
	if (problems.length > 0) throw new Error(`Fake studio window: ${problems.join('; ')}`)
	return `${JSON.stringify(value)}\n`
}

export const OPENED = {
	type: 'opened',
	browser: { source: 'installed', version: null, process: 1 },
	gpu: { requested: 'auto', applied: 'default', offload: false, reason: 'One card' }
}
export const loaded = (http_status = 200) => ({
	type: 'loaded',
	origin: 'https://embed.gripforge.ai',
	http_status,
	adapter: { webgpu: null, webgl: null, browser: null, nvidia: false }
})
export const failure = (code, how_to_fix = 'Do this.') => ({
	type: 'error',
	code,
	message: 'Said by the program.',
	how_to_fix
})

/** What `doctor` says of a computer. */
export const examined = (available) => ({
	type: 'doctor',
	version: '0.1.0',
	ready: false,
	display: { available, kind: available ? 'windows' : null, reason: 'Said by the program.' },
	browser: { selected: null, reason: 'None', seen: [] },
	install: { available: false, reason: null },
	gpu: {
		cards: [],
		nvidia_driver: null,
		offload: { possible: false, reason: 'None' },
		nvidia_option: { available: false, option: '--gpu nvidia', reason: 'None' },
		plan: { requested: 'auto', applied: 'default', offload: false, reason: 'None' }
	},
	probe: null
})

/** What it does, in a file of its own: it is started by its path alone, as the real one is. */
const PROGRAM = `
const { appendFileSync } = require('node:fs')
const { lines, stays, deaf, cleaning, starting } = SCENARIO
const tell = (event) => appendFileSync(__filename + '.log', JSON.stringify(event) + '\\n')
if (process.argv[2] === 'doctor') {
	tell({ args: process.argv.slice(2), env: process.env, pid: process.pid })
	for (const line of lines) process.stdout.write(line)
	if (!stays) process.exit()
}
let input = ''
process.stderr.write('A complaint that quotes token=SECRET\\n')
if (deaf) setInterval(() => {}, 1000)
process.stdin.setEncoding('utf8').on('data', (chunk) => {
	const isFirst = !input.includes('\\n')
	input += chunk
	if (!isFirst || !input.includes('\\n')) return
	tell({ args: process.argv.slice(2), env: process.env, input, pid: process.pid })
	setTimeout(() => { for (const line of lines) process.stdout.write(line) }, starting)
	if (!stays && !deaf) process.exitCode = 1, process.stdin.destroy()
})
process.stdin.on('end', () => {
	tell({ ended: true })
	if (cleaning) setTimeout(() => tell({ cleaned: true }), cleaning)
})
`

/**
 * @param {import('node:test').TestContext} t
 * @param {object} scenario
 * @param {object[]} scenario.lines what it says once it has the address
 * @param {boolean} [scenario.stays] it goes on until its input is closed, like a window
 * @param {boolean} [scenario.deaf] it goes on even then
 * @param {number} [scenario.cleaning] milliseconds it then needs to end, as the real one does to delete its profile
 * @param {number} [scenario.starting] milliseconds before it says anything, as a browser that starts slowly
 * @returns {{ path: string, journal: () => any[], until: (is: (event: any) => boolean) => Promise<any> }}
 */
export function fakeStudioWindow(
	t,
	{ lines, stays = false, deaf = false, cleaning = 0, starting = 0 }
) {
	const folder = mkdtempSync(join(tmpdir(), 'studio-window-'))
	const path = join(folder, 'gripforge-studio-window')
	const scenario = JSON.stringify({ lines: lines.map(line), stays, deaf, cleaning, starting })
	writeFileSync(path, `#!${process.execPath}${PROGRAM.replace('SCENARIO', () => scenario)}`)
	chmodSync(path, 0o755)
	writeFileSync(`${path}.log`, '')
	const journal = () =>
		readFileSync(`${path}.log`, 'utf8')
			.split('\n')
			.filter(Boolean)
			.map((text) => JSON.parse(text))
	t.after(() => {
		try {
			for (const { pid } of journal()) if (pid) stop(pid)
		} finally {
			rmSync(folder, { recursive: true, force: true })
		}
	})
	return {
		path,
		journal,
		async until(is) {
			for (let i = 0; i < 200; i++) {
				const found = journal().find(is)
				if (found) return found
				await setTimeout(50)
			}
			throw new Error('Fake studio window: this never happened')
		}
	}
}

/** It may end by itself at any moment, so nothing is asked before: "no such process" is what is wanted. */
function stop(pid) {
	try {
		process.kill(pid, 'SIGKILL')
	} catch (error) {
		if (error.code !== 'ESRCH') throw error
	}
}

export function isRunning(pid) {
	try {
		process.kill(pid, 0)
		return true
	} catch {
		return false
	}
}
