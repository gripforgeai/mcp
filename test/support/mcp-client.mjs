// A real MCP client: the one of the official SDK.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync
} from 'node:fs'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import { answerChecker } from './answers.mjs'
import { readManifest } from './fake-backend/index.mjs'

/** The two generations of the protocol: clients in use speak one or the other. */
export const REVISIONS = {
	'2025-11-25': 'legacy',
	'2026-07-28': { pin: '2026-07-28' }
}

const newClient = (revision) =>
	new Client(
		{ name: 'test-client', version: '1.0.0' },
		{ versionNegotiation: { mode: REVISIONS[revision] } }
	)

/**
 * Tools of a manifest that the program lists: those of the hosted server, then its own, which hide what they replace.
 * Without `opened`, as without a server: those in preview are not there.
 * @param {import('@gripforgeai/mcp-contract').Manifest} manifest
 * @param {{ opened?: boolean }} [options]
 */
export function toolsOfProgram({ tools }, { opened = false } = {}) {
	const served = tools.filter(
		({ availability }) => availability === 'stable' || (opened && availability === 'preview')
	)
	const own = served.filter(({ runs }) => runs === 'local')
	const hidden = own.flatMap(({ hides = [] }) => hides)
	const hosted = served.filter(({ name, runs }) => runs === 'hosted' && !hidden.includes(name))
	return [...hosted, ...own]
}

/**
 * Connects a client, closed at the end of the test.
 * @param {import('node:test').TestContext} t
 * @param {string | import('@modelcontextprotocol/server').McpHttpHandler} server its address, or its
 * handler, which is then called without any socket
 * @param {keyof typeof REVISIONS} [revision]
 */
export async function connectClient(t, server, revision = '2026-07-28') {
	const client = newClient(revision)
	const inMemory = typeof server !== 'string'
	await client.connect(
		new StreamableHTTPClientTransport(
			new URL(inMemory ? 'http://localhost/mcp' : server),
			inMemory ? { fetch: (url, init) => server.fetch(new Request(url, init)) } : {}
		)
	)
	t.after(() => client.close())
	return client
}

let screen
/** @returns {Promise<string>} the DISPLAY of a graphical session, as far as the program can tell: a server accepts */
export function fakeScreen() {
	screen ??= new Promise((resolve, reject) => {
		const server = createServer((socket) => socket.destroy())
			.on('error', reject)
			.listen(0, '127.0.0.1', () => resolve(`127.0.0.1:${server.address().port - 6000}.0`))
			.unref()
	})
	return screen
}

/**
 * Starts a program, by default the one of packages/mcp/bin as npm installs it, with its declared dependencies
 * and nothing else, and connects a client to it. Both are stopped at the end of the test. A result that is not
 * an error is refused when it is not in the whole form that the manifest gives it.
 * @param {import('node:test').TestContext} t
 * @param {object} options
 * @param {Record<string, string>} [options.env] variables given to the program
 * @param {object} [options.manifest] replaces the one of the package; with `program`, the one it was given
 * @param {string} [options.program] path of another program
 * @param {keyof typeof REVISIONS} [options.revision]
 * @returns {Promise<{ client: Client, journal: () => string }>} `journal`: its standard error so far
 */
export async function connectProgram(
	t,
	{ env = {}, manifest, program = installProgram(t, manifest), revision = '2026-07-28' }
) {
	const transport = new StdioClientTransport({
		command: process.execPath,
		args: [program],
		// On a computer with a screen, wherever the tests run.
		env: { NODE_OPTIONS: process.env.NODE_OPTIONS, DISPLAY: await fakeScreen(), ...env },
		stderr: 'pipe'
	})
	let journal = ''
	transport.stderr.on('data', (chunk) => (journal += chunk))
	const client = newClient(revision)
	const checkAnswer = answerChecker(manifest ?? readManifest())
	const callTool = client.callTool.bind(client)
	client.callTool = async (call, ...options) => {
		const result = await callTool(call, ...options)
		if (!result.isError) checkAnswer(call.name, result.structuredContent)
		return result
	}
	await client.connect(transport)
	t.after(() => client.close())
	return { client, journal: () => journal }
}

/**
 * Starts the program, sends it a call, and closes its input once `asked` is settled.
 * `limit`, in milliseconds, is how long it may take to end.
 * @returns {Promise<[number | null, string | null]>} how it ended: its exit code and its signal
 */
export async function leaveDuringCall(t, { env, manifest, call, asked, limit = 5000 }) {
	const program = spawn(process.execPath, [installProgram(t, manifest)], {
		env: { ...process.env, ...env },
		stdio: ['pipe', 'ignore', 'inherit']
	})
	t.after(() => program.kill('SIGKILL'))
	const params = {
		protocolVersion: '2025-11-25',
		capabilities: {},
		clientInfo: { name: 'test', version: '1.0.0' }
	}
	for (const message of [
		{ id: 1, method: 'initialize', params },
		{ method: 'notifications/initialized' },
		{ id: 2, method: 'tools/call', params: call }
	])
		program.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`)
	await asked
	program.stdin.end()
	// To be kept under the limit of a call, 45 seconds, which would end the program too.
	return once(program, 'exit', { signal: AbortSignal.timeout(limit) })
}

/** @returns {string} path of the program */
export function installProgram(t, manifest) {
	const folder = mkdtempSync(join(tmpdir(), 'gripforge-mcp-'))
	t.after(() => rmSync(folder, { recursive: true, force: true }))
	const packageFile = fileURLToPath(import.meta.resolve('@gripforgeai/mcp/package.json'))
	cpSync(packageFile, join(folder, 'package.json'))
	cpSync(join(dirname(packageFile), 'bin'), join(folder, 'bin'), { recursive: true })
	const { dependencies } = JSON.parse(readFileSync(packageFile, 'utf8'))
	const { resolve } = createRequire(packageFile)
	for (const name of Object.keys(dependencies)) {
		// Not findPackageJSON: it came after the oldest version of Node.js that is accepted.
		const found = resolve
			.paths(name)
			.map((modules) => join(modules, name))
			.find((one) => existsSync(join(one, 'package.json')))
		const target = join(folder, 'node_modules', name)
		mkdirSync(dirname(target), { recursive: true })
		symlinkSync(found, target, 'junction')
	}
	if (manifest) writeFileSync(join(folder, 'bin/manifest.json'), JSON.stringify(manifest))
	return join(folder, 'bin/gripforge-mcp.js')
}
