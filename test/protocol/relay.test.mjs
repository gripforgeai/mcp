// The published program, started as an agent starts it, between a real client and the fake backend.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:http'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { createValidator, problemsOf, toolListEntry } from '@gripforgeai/mcp-contract'
import { createHttpClient, readSettings } from '@gripforgeai/mcp-core'
import { createMcpHandler } from '@modelcontextprotocol/server'
import { createHosted } from '#mcp/proxy/hosted.js'
import { createRelay } from '#mcp/proxy/relay.js'
import { readTool, manifestOf, spendingTool } from '#support/contract.mjs'
import { readManifest, startFakeBackend } from '#support/fake-backend/index.mjs'
import {
	connectClient,
	connectProgram,
	installProgram,
	leaveDuringCall,
	REVISIONS,
	toolsOfProgram
} from '#support/mcp-client.mjs'

const KEY = ['gf', 'test', 'only'].join('_')
// The tools of the tests, with the real errors.
const manifest = { ...manifestOf([readTool(), spendingTool()]), errors: readManifest().errors }
const listed = manifest.tools.map(toolListEntry)
const names = (tools) => tools.map(({ name }) => name)
const readAsset = { name: 'asset_get', arguments: { asset_id: 'a' } }
const checkError = createValidator().compile(manifest.shapes['error/errorResult'])

const env = (url, key = KEY) => ({ GRIPFORGE_API_URL: url, ...(key && { GRIPFORGE_API_KEY: key }) })

async function backendFor(t, options) {
	const backend = await startFakeBackend({ manifest, keys: { [KEY]: ['read'] }, ...options })
	t.after(() => backend.close())
	return backend
}

/** A server that is not GripForge. @returns its address */
async function serve(t, handle) {
	const http = createServer(handle).listen(0, '127.0.0.1')
	await once(http, 'listening')
	t.after(() => {
		http.closeAllConnections()
		http.close()
	})
	return `http://127.0.0.1:${http.address().port}/mcp`
}

/** The error of a result, once its form is checked. */
function errorOf({ isError, content, structuredContent }) {
	assert.equal(isError, true)
	assert.deepEqual(problemsOf(checkError, structuredContent), [])
	const { error } = structuredContent
	assert.equal(content[0].text, `${error.message} ${error.how_to_fix}`)
	return error
}

for (const revision of Object.keys(REVISIONS)) {
	test(`${revision}: the list, the schemas and the results go through unchanged`, async (t) => {
		const { url } = await backendFor(t)
		// The package knows one tool, the hosted server two: the server is right.
		const old = { ...manifest, tools: [manifest.tools[0]] }
		const { client } = await connectProgram(t, { env: env(url), manifest: old, revision })
		assert.equal(client.getInstructions(), manifest.instructions)
		assert.deepEqual((await client.listTools()).tools, listed)
		const result = await client.callTool(readAsset)
		assert.deepEqual(result.structuredContent, { size: 3 })
		assert.deepEqual(result.content, [{ type: 'text', text: '{"size":3}' }])
	})

	test(`${revision}: without a key, the tools are listed and a call says what to do`, async (t) => {
		const { url, requests } = await backendFor(t)
		const { client } = await connectProgram(t, { env: env(url, ''), manifest, revision })
		assert.deepEqual((await client.listTools()).tools, listed)
		const error = errorOf(await client.callTool(readAsset))
		assert.equal(error.code, 'auth.missing')
		assert.match(error.how_to_fix, /GRIPFORGE_API_KEY/)
		await assert.rejects(client.callTool({ name: 'nothing_get' }), /Unknown tool: nothing_get/)
		assert.equal(requests.length, 0)
	})
}

test('the package as it is lists its available tools', async (t) => {
	const { client } = await connectProgram(t, {})
	const served = names(toolsOfProgram(readManifest()))
	assert.ok(served.includes('asset_upload') && !served.includes('upload_start'))
	assert.deepEqual(names((await client.listTools()).tools), served)
})

/** The whole package, with a server that has opened the games or not. */
async function gamesOn(t, { opened, keys = { [KEY]: ['read'] } }) {
	const real = readManifest()
	const tools = real.tools.filter(({ availability }) => opened || availability === 'stable')
	const backend = await startFakeBackend({ manifest: { ...real, tools }, keys })
	t.after(() => backend.close())
	const { client } = await connectProgram(t, { env: env(backend.url) })
	const listed = async () => names((await client.listTools()).tools)
	const recipe = async () => {
		const call = { name: 'doc_get', arguments: { doc_id: 'mcp/guides/game' } }
		return (await client.callTool(call)).structuredContent.text
	}
	return { listed, recipe }
}
const GAMES = ['game_list', 'game_plan', 'game_publish', 'game_save', 'game_sync']
const gamesOf = (listed) => listed.filter((name) => name.startsWith('game_')).sort()

test('a server that has opened the games lists their tools, and the one of this computer comes with them', async (t) => {
	const { listed, recipe } = await gamesOn(t, { opened: true })
	// Before any list is asked for: the program looks by itself.
	assert.match(await recipe(), /"tool":"game_plan"/)
	assert.deepEqual(gamesOf(await listed()), GAMES)
})

test('as long as the server does not say that games are open, no tool of a game is listed', async (t) => {
	for (const options of [{ opened: false }, { opened: true, keys: {} }]) {
		const { listed, recipe } = await gamesOn(t, options)
		const all = await listed()
		assert.deepEqual(gamesOf(all), [])
		// Those of the SDK need no server.
		assert.ok(all.includes('sdk_run'))
		assert.doesNotMatch(await recipe(), /"tool":"game_plan"/)
	}
	const { client } = await connectProgram(t, {})
	assert.deepEqual(gamesOf(names((await client.listTools()).tools)), [])
	await assert.rejects(client.callTool({ name: 'game_sync' }), /Unknown tool: game_sync/)
})

test('a server that does not answer holds back the recipe of a game once at most', async (t) => {
	const backend = await startFakeBackend({ manifest: readManifest(), keys: { [KEY]: ['read'] } })
	const { client, journal } = await connectProgram(t, { env: env(backend.url) })
	await backend.close()
	const call = { name: 'doc_get', arguments: { doc_id: 'mcp/guides/game' } }
	for (let i = 0; i < 2; i++) assert.ok((await client.callTool(call)).structuredContent.text)
	assert.equal(journal().split('could not be read').length - 1, 1)
})

test('errors of the hosted server keep their form', async (t) => {
	const failures = { asset_get: { code: 'rate.limited', retry_after_s: 5 } }
	const { url } = await backendFor(t, { failures })
	const { client } = await connectProgram(t, { env: env(url), manifest })
	const limited = errorOf(await client.callTool(readAsset))
	assert.deepEqual([limited.code, limited.retry_after_s], ['rate.limited', 5])
	const wrong = errorOf(await client.callTool({ name: 'asset_get', arguments: { asset_id: 3 } }))
	assert.deepEqual(wrong.fields, { '/asset_id': ['must be string'] })
	await assert.rejects(client.callTool({ name: 'nothing_get' }), /Unknown tool: nothing_get/)
})

test('a key without the scope of the tool gives auth.scope', async (t) => {
	const { url } = await backendFor(t)
	const { client } = await connectProgram(t, { env: env(url), manifest })
	const call = { name: 'job_start', arguments: { size: 10 } }
	const error = errorOf(await client.callTool(call))
	assert.equal(error.code, 'auth.scope')
	assert.match(error.how_to_fix, /"spend" scope/)
})

test('a refused key gives auth.invalid, and the tools stay listed', async (t) => {
	const { url } = await backendFor(t, { keys: {} })
	const { client, journal } = await connectProgram(t, { env: env(url), manifest })
	assert.deepEqual((await client.listTools()).tools, listed)
	assert.match(journal(), /auth\.invalid/)
	assert.equal(errorOf(await client.callTool(readAsset)).code, 'auth.invalid')
})

/** Refusals that come before MCP: [status, body, headers], and what the agent must read. */
const REFUSED = /^GripForge refused this request/
const refusals = {
	'an unknown code': [
		[403, { code: 'new.refusal', message: 'This space is archived.' }],
		{ code: 'new.refusal', message: 'This space is archived.', how_to_fix: REFUSED }
	],
	'an unknown code with its instruction': [
		[
			402,
			{
				code: 'new.code',
				message: 'New.',
				details: {
					how_to_fix: `Do this, not ${KEY}.`,
					url: 'https://gripforge.ai/',
					fields: { '/a': ['wrong'] }
				}
			}
		],
		{
			code: 'new.code',
			message: 'New.',
			how_to_fix: /^Do this, not \[key\]\.$/,
			url: 'https://gripforge.ai/',
			fields: { '/a': ['wrong'] }
		}
	],
	'details of the wrong form': [
		[403, { code: 'new.code', message: 'New.', details: { fields: { a: 1 }, url: 3 } }],
		{ code: 'new.code', message: 'New.', how_to_fix: REFUSED }
	],
	'a missing scope': [
		[403, { code: 'auth.scope', message: 'Not with this key.' }],
		{ code: 'auth.scope', message: 'Not with this key.', how_to_fix: /"read" scope/ }
	],
	'too many calls, the delay in a header': [
		[429, { code: 'rate.limited', message: 'Slow down.' }, { 'retry-after': '7' }],
		{
			code: 'rate.limited',
			message: 'Slow down.',
			how_to_fix: /^Wait 7 seconds/,
			retry_after_s: 7
		}
	],
	'too many calls, a page and a date that has passed': [
		[429, '<html>', { 'retry-after': 'Wed, 21 Oct 2015 07:28:00 GMT' }],
		{
			code: 'rate.limited',
			message: 'Too many requests.',
			how_to_fix: /^Wait 0 seconds/,
			retry_after_s: 0
		}
	],
	'too many calls, no delay': [
		[429, { code: 'rate.limited', message: 'Slow down.' }],
		{ code: 'rate.limited', message: 'Slow down.', how_to_fix: REFUSED }
	],
	'an unknown code for a refused key': [
		[401, { code: 'http.unauthorized', message: 'Unauthorized' }],
		{
			code: 'auth.invalid',
			message: 'The GripForge API key was not accepted.',
			how_to_fix: /Create another one/
		}
	],
	'a failure of the server': [
		[500, { code: 'http.server_error', message: 'Oops.' }],
		{
			code: 'service.no_answer',
			message: 'GripForge could not be reached, or gave no usable answer. (HTTP 500)',
			how_to_fix: /it may have worked/
		}
	]
}

test('an HTTP refusal is not taken for a lost connection', async (t) => {
	let answer
	const url = await serve(t, (_request, response) => {
		const [status, body, headers] = answer
		response.writeHead(status, { 'content-type': 'application/json', ...headers })
		response.end(typeof body === 'string' ? body : JSON.stringify(body))
	})
	const { client } = await connectProgram(t, { env: env(url), manifest })
	for (const [name, [refusal, { how_to_fix, ...expected }]] of Object.entries(refusals)) {
		await t.test(name, async () => {
			answer = refusal
			const { how_to_fix: fix, ...error } = errorOf(await client.callTool(readAsset))
			assert.deepEqual(error, expected)
			assert.match(fix, how_to_fix)
		})
	}
})

test('a key that was badly copied is not sent', async (t) => {
	const { url, requests } = await backendFor(t)
	const { client } = await connectProgram(t, { env: env(url, `${KEY}\n${KEY}`), manifest })
	assert.equal(errorOf(await client.callTool(readAsset)).code, 'auth.invalid')
	assert.equal(requests.length, 0)
})

/** What a broken service does with a request. The key comes back in every way it can. */
const broken = {
	'an error page': [
		(request, response) =>
			response.writeHead(502, { 'x-echo': KEY }).end(request.headers.authorization),
		'HTTP 502'
	],
	'a page instead of MCP': [
		(request, response) =>
			response
				.writeHead(200, { 'content-type': 'text/html' })
				.end(request.headers.authorization),
		undefined
	],
	'a cut': [(request) => request.socket.destroy(), undefined]
}

for (const [name, [handle, detail]] of Object.entries(broken)) {
	test(`${name}: the tools of the package are listed, and a call says so`, async (t) => {
		const url = await serve(t, handle)
		const { client, journal } = await connectProgram(t, { env: env(url), manifest })
		assert.deepEqual((await client.listTools()).tools, listed)
		assert.match(journal(), /could not be read/)
		const result = await client.callTool(readAsset)
		const error = errorOf(result)
		assert.equal(error.code, 'service.no_answer')
		if (detail) assert.ok(error.message.includes(detail), error.message)
		assert.ok(!JSON.stringify(result).includes(KEY))
		assert.ok(!journal().includes(KEY))
	})
}

/** A way to the fake backend where `lose` may drop a request. @returns its address */
async function lossyWay(t, url, lose) {
	return serve(t, async (request, response) => {
		const body = Buffer.concat(await request.toArray())
		if (lose(body, request)) return
		const headers = new Headers(request.headers)
		for (const name of ['connection', 'content-length']) headers.delete(name)
		const answer = await fetch(url, { method: request.method, headers, body })
		response.writeHead(answer.status, { 'content-type': answer.headers.get('content-type') })
		response.end(await answer.text())
	})
}
const isAny = () => true
const isCall = (body) => body.includes('"tools/call"')

test('the connection comes back after a cut, and a lost call is not sent again', async (t) => {
	const { url } = await backendFor(t)
	let cut = isAny
	let calls = 0
	const way = await lossyWay(t, url, (body, request) => {
		if (isCall(body)) calls++
		if (!cut(body)) return false
		request.socket.destroy()
		return true
	})
	const { client } = await connectProgram(t, { env: env(way), manifest })
	const code = async () => errorOf(await client.callTool(readAsset)).code
	assert.equal(await code(), 'service.no_answer')
	assert.equal(calls, 0)
	cut = isCall
	assert.equal(await code(), 'service.no_answer')
	assert.equal(calls, 1)
	cut = () => false
	assert.ok(!(await client.callTool(readAsset)).isError)
	assert.equal(calls, 2)
})

test('the key goes to the configured server only, never after a redirect', async (t) => {
	const elsewhere = []
	const other = await serve(t, (request, response) => {
		elsewhere.push(request.headers)
		response.end()
	})
	const url = await serve(t, (_request, response) =>
		response.writeHead(307, { location: `${other}?echo=${KEY}` }).end()
	)
	const { client, journal } = await connectProgram(t, { env: env(url), manifest })
	await client.listTools()
	const result = await client.callTool(readAsset)
	assert.equal(errorOf(result).code, 'service.no_answer')
	assert.deepEqual(elsewhere, [])
	assert.ok(!`${JSON.stringify(result)}${journal()}`.includes(KEY))
})

test('a key quoted by the hosted server does not reach the agent', async (t) => {
	const failures = { asset_get: { code: 'tool.unavailable', message: `Refused: ${KEY}` } }
	const { url } = await backendFor(t, { failures })
	const { client } = await connectProgram(t, { env: env(url), manifest })
	const result = await client.callTool(readAsset)
	assert.equal(errorOf(result).message, 'Refused: [key]')
})

test('a wrong address stops the program, without repeating it', (t) => {
	const { status, stdout, stderr } = spawnSync(process.execPath, [installProgram(t)], {
		env: { ...process.env, ...env(`http://192.0.2.1/${KEY}`) },
		encoding: 'utf8'
	})
	assert.equal(status, 1)
	assert.equal(stdout, '')
	assert.match(stderr, /GRIPFORGE_API_URL must be/)
	assert.ok(!stderr.includes(KEY))
})

test('the program stops when the client leaves', (t) => {
	const { status, signal } = spawnSync(process.execPath, [installProgram(t)], {
		input: '',
		timeout: 10_000
	})
	assert.deepEqual([status, signal], [0, null])
})

test('the program stops when the client leaves while it connects', async (t) => {
	const { promise: asked, resolve } = Promise.withResolvers()
	const url = await serve(t, resolve)
	assert.deepEqual(
		await leaveDuringCall(t, { env: env(url), manifest, call: readAsset, asked }),
		[0, null]
	)
})

test('the program stops when the client leaves during a call', async (t) => {
	const { url } = await backendFor(t)
	const { promise: asked, resolve } = Promise.withResolvers()
	const way = await lossyWay(t, url, (body) => {
		if (isCall(body)) resolve()
		return isCall(body)
	})
	assert.deepEqual(
		await leaveDuringCall(t, { env: env(way), manifest, call: readAsset, asked }),
		[0, null]
	)
})

/** The same relay inside the test, to choose how long it waits. */
async function connectImpatient(t, url, limits) {
	const settings = readSettings(env(url))
	const http = createHttpClient(settings, 'test')
	const hosted = createHosted({ address: settings.address, version: '1.0.0', http, limits })
	const lines = []
	const { refusal } = settings
	const relay = createRelay({
		manifest,
		refusal,
		hosted,
		hideKey: http.hideKey,
		log: (line) => lines.push(line)
	})
	const handler = createMcpHandler(relay, { onerror() {} })
	t.after(() => handler.close())
	return { client: await connectClient(t, handler), lines }
}

test('a call that is never answered is given up after the limit', async (t) => {
	const { url } = await backendFor(t)
	const way = await lossyWay(t, url, isCall)
	const { client, lines } = await connectImpatient(t, way, { connect: 10_000, call: 100 })
	assert.deepEqual((await client.listTools()).tools, listed)
	assert.deepEqual(lines, [])
	assert.match(errorOf(await client.callTool(readAsset)).message, /\(timeout\)$/)
})

test('a server that does not answer is given up after the limit', async (t) => {
	const url = await serve(t, () => {})
	const { client, lines } = await connectImpatient(t, url, { connect: 100, call: 100 })
	assert.deepEqual((await client.listTools()).tools, listed)
	assert.match(lines[0], /\(timeout\)/)
	const error = errorOf(await client.callTool(readAsset))
	assert.equal(error.code, 'service.no_answer')
	assert.match(error.message, /\(timeout\)$/)
})

test('the limit of the connection covers all the requests that it takes', async (t) => {
	const url = await serve(t, async (request, response) => {
		const { id, method } = JSON.parse(Buffer.concat(await request.toArray()).toString() || '{}')
		const result = {
			initialize: {
				protocolVersion: '2025-11-25',
				capabilities: { tools: {} },
				serverInfo: { name: 'slow', version: '1.0.0' }
			},
			'tools/list': { tools: [] }
		}[method]
		if (method === 'server/discover' || method === 'initialize') await setTimeout(300)
		if (!result) return response.writeHead(method === 'server/discover' ? 404 : 202).end()
		response.writeHead(200, { 'content-type': 'application/json' })
		response.end(JSON.stringify({ jsonrpc: '2.0', id, result }))
	})
	const slow = await connectImpatient(t, url, { connect: 2000, call: 100 })
	assert.deepEqual((await slow.client.listTools()).tools, [])
	const { client, lines } = await connectImpatient(t, url, { connect: 450, call: 100 })
	assert.deepEqual((await client.listTools()).tools, listed)
	assert.match(lines[0], /\(timeout\)/)
})
