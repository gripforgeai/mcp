// The place where the versions of the SDK are published, on this computer, and tiny versions of the SDK. An archive is
// written entry by entry, so that a test can also publish one that no honest program would write.
import { once } from 'node:events'
import { createServer } from 'node:http'
import { gzipSync } from 'node:zlib'
import { sha256 } from './fake-storage.mjs'

const BLOCK = 512

/** One entry of a tar archive. `type`: `0` a file, `5` a folder, `2` a link… `changes` writes over the header. */
export function tarEntry({ name, content = '', type = '0', mode = 0o644, link = '', size }) {
	const body = Buffer.from(content)
	const header = Buffer.alloc(BLOCK)
	const octal = (value, length) => `${value.toString(8).padStart(length - 1, '0')}\0`
	header.write(name, 0, 100)
	header.write(octal(mode, 8), 100)
	header.write(octal(0, 8), 108)
	header.write(octal(0, 8), 116)
	header.write(octal(size ?? body.length, 12), 124)
	header.write(octal(0, 12), 136)
	header.write(' '.repeat(8), 148)
	header.write(type, 156)
	header.write(link, 157, 100)
	header.write('ustar\0', 257, 'latin1')
	header.write('00', 263)
	header.write(
		octal(
			header.reduce((total, byte) => total + byte, 0),
			7
		),
		148
	)
	return Buffer.concat([header, body, Buffer.alloc((BLOCK - (body.length % BLOCK)) % BLOCK)])
}

/** A `.tar.gz` of these entries. */
export const archiveOf = (entries) =>
	gzipSync(Buffer.concat([...entries.map(tarEntry), Buffer.alloc(2 * BLOCK)]))

/** What `bin/sdk` does here: it answers as the real one, and `demo` really serves. */
const PROGRAM = `
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { join } from 'node:path'
const [command, project, ...options] = process.argv.slice(2)
const { version } = JSON.parse(readFileSync(new URL('../sdk.json', import.meta.url), 'utf8'))
const seen = { version, args: process.argv.slice(2), key: process.env.GRIPFORGE_API_KEY ?? null }
const answer = (value) => ({ schema: 'gripforge.sdk-' + command + '/1', command, ...value, seen })
const end = (value) => {
	process.stdout.write(JSON.stringify(answer(value), null, 2) + '\\n', () => process.exit(value.ok ? 0 : 1))
}
const file = project && join(project, 'project.gripforge')
if (command === 'list') end({ ok: true, demos: [], bench: [], templates: [], kits: ['core.input'] })
else if (command === 'new') {
	if (existsSync(file)) end({ ok: false, code: 'project_exists', error: 'There is a project.' })
	else {
		mkdirSync(project, { recursive: true })
		writeFileSync(file, '{}')
		end({ ok: true, project: file, id: 'castle', kits: [], options: [] })
	}
} else if (!existsSync(file)) end({ ok: false, code: 'project_missing', error: 'No project.' })
else if (command === 'check') {
	const text = readFileSync(file, 'utf8')
	if (text === 'silent') { console.error('it broke'); process.exit(3) }
	if (text === 'leaves') {
		// Another group, which keeps the output open.
		const code = 'setTimeout(() => {}, 20000)'
		const other = spawn(process.execPath, ['-e', code], { detached: true, stdio: ['ignore', 'inherit', 'inherit'] })
		other.unref()
		end({ ok: true, project, other: other.pid })
	} else if (text === 'secret') end({ ok: false, code: 'project_refused', text: Array(9000).fill(readFileSync(join(project, 'secret'), 'utf8')) })
	else if (text === 'slow') setInterval(() => {}, 1000)
	else if (text === 'long') end({ ok: false, code: 'project_refused', report: { issues: Array.from({ length: 5000 }, (_, i) => ({ code: 'x' + i, message: 'm'.repeat(100) })) } })
	else if (text === '{}') end({ ok: true, project, report: { ok: true, issues: [] } })
	else end({ ok: false, code: 'project_refused', error: 'One error.', report: { ok: false, issues: [{ code: 'x' }] } })
} else if (command === 'export') {
	if (readFileSync(file, 'utf8') === 'old') { console.error('unknown command: export'); process.exit(2) }
	const zip = project + '/.build/export/castle-0.1.0-web.zip'
	end({ ok: true, project, archives: [{ target: 'web', file: zip }], issues: [], args: process.argv.slice(2) })
} else if (readFileSync(file, 'utf8') === 'stays') {
	setInterval(() => {}, 1000)
	process.stdout.write(JSON.stringify(answer({ ok: false, code: 'no_player', pid: process.pid })) + '\\n')
} else if (readFileSync(file, 'utf8') === 'leaves') {
	const other = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 20000)'], { detached: true, stdio: ['ignore', 'inherit', 'inherit'] })
	setInterval(() => {}, 1000)
	process.stdout.write(JSON.stringify(answer({ ok: true, project, url: 'http://127.0.0.1:9/', other: other.pid })) + '\\n')
} else if (readFileSync(file, 'utf8') === 'child') {
	// The server is another process, which does not stop when it is asked to.
	const code = "process.on('SIGTERM',()=>{});const s=require('http').createServer((q,r)=>r.end('playing'));s.listen(0,'127.0.0.1',()=>console.log(s.address().port))"
	const child = spawn(process.execPath, ['-e', code], { stdio: ['ignore', 'pipe', 'ignore'] })
	child.stdout.once('data', (port) => {
		const url = 'http://127.0.0.1:' + String(port).trim() + '/'
		process.stdout.write(JSON.stringify(answer({ ok: true, project, url, pid: process.pid })) + '\\n')
	})
} else {
	const server = createServer((_request, response) => response.end('playing'))
	server.listen(0, '127.0.0.1', () => {
		const url = 'http://127.0.0.1:' + server.address().port + '/'
		process.stdout.write(JSON.stringify(answer({ ok: true, project, url, pid: process.pid, opened: null })) + '\\n')
	})
}
`

/** The entries of a tiny SDK, as the real archive writes them: from \`./\`. */
export const sdkEntries = (version = '1.2.0') => [
	{ name: './', type: '5', mode: 0o755 },
	{ name: './package.json', content: '{"type":"module"}' },
	{ name: './sdk.json', content: JSON.stringify({ version }) },
	{ name: './bin/', type: '5', mode: 0o755 },
	{ name: './bin/sdk', content: PROGRAM, mode: 0o755 },
	{ name: './docs/one.md', content: '# One' }
]

/**
 * @param {import('node:test').TestContext} t stopped at the end of the test
 * @param {object} [options]
 * @param {(request: object, response: import('node:http').ServerResponse) => boolean | void} [options.disturb]
 * answers in place of the server when it returns true. It is given `path`, `range` and `attempt`, from 1 for each path
 */
export async function startFakeChannel(t, { disturb } = {}) {
	const files = new Map()
	const requests = []
	const list = { schema: 1, current: null, versions: [] }
	const http = createServer((incoming, response) => {
		const { url: path, headers } = incoming
		const attempt = 1 + requests.filter((request) => request.path === path).length
		const request = { path, headers, range: headers.range, attempt }
		requests.push(request)
		if (disturb?.(request, response)) return
		const content = path === '/sdk/versions.json' ? JSON.stringify(list) : files.get(path)
		if (content === undefined) return response.writeHead(404).end()
		const bytes = Buffer.from(content)
		const start = Number(/^bytes=(\d+)-$/.exec(headers.range ?? '')?.[1] ?? 0)
		if (start === 0) return response.writeHead(200).end(bytes)
		if (start >= bytes.length) return response.writeHead(416).end()
		const range = `bytes ${start}-${bytes.length - 1}/${bytes.length}`
		response.writeHead(206, { 'content-range': range }).end(bytes.subarray(start))
	})
	http.listen(0, '127.0.0.1')
	await once(http, 'listening')
	t.after(() => {
		http.closeAllConnections()
		http.close()
	})

	/** Publishes a version, `v1.2.0`, or the build of a branch: `{ branch: 'merge/one', build: 'b1' }`. */
	function publish(
		name,
		{ entries, archive, build, manifest = {}, file = {}, current = true } = {}
	) {
		const isVersion = /^v\d/.test(name)
		const tag = name.replaceAll('/', '_')
		const version = isVersion ? name.slice(1) : 'dev'
		const path = isVersion ? `${tag}/` : `dev/${tag}/`
		const bytes = archive ?? archiveOf(entries ?? sdkEntries(build ?? version))
		const entry = {
			tag,
			kind: isVersion ? 'version' : 'branch',
			path,
			version,
			build: build ?? version,
			commit: 'c0ffee',
			built_at: '2027-01-15T10:00:00Z'
		}
		list.versions = [entry, ...list.versions.filter((other) => other.tag !== tag)]
		if (isVersion && current) list.current = tag
		const archiveName = `gripforge-sdk-${entry.build}-linux-x64.tar.gz`
		const described = { path: archiveName, size: bytes.length, sha256: sha256(bytes), ...file }
		files.set(`/sdk/${path}${archiveName}`, bytes)
		files.set(
			`/sdk/${path}latest.json`,
			JSON.stringify({
				schema: 1,
				...entry,
				variants: { 'sdk-linux-x64': { files: [described] } },
				...manifest
			})
		)
		return { bytes, address: `/sdk/${path}${archiveName}`, entry }
	}

	return {
		url: `http://127.0.0.1:${http.address().port}/sdk/`,
		list,
		files,
		requests,
		journal: () => requests.map(({ path }) => path),
		publish
	}
}
