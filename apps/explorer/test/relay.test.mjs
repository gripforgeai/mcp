// The journey without a browser: a real MCP client plays the part of the frame, and every request it makes goes
// through the relay of the page, to the fake MCP server. No paid call: the server is on this computer.
import assert from 'node:assert/strict'
import test from 'node:test'
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client'
import { addressParamsOf, sheetsOf } from '../build.mjs'
import { createRelay, READ_HEADERS, Refused, SENT_HEADERS } from '../src/host/relay.js'
import { fakeBackend } from './root.mjs'

const KEY = ['relay', 'test', 'key', '7d1b9e3f5a'].join('-')
const TOKEN = ['one', 'time', 'token', '2c4e6a8b0d'].join('-')
const STUDIO = 'https://embed.gripforge.ai'
const texts = { notPlayed: 'not played here', notRelayed: 'not relayed' }

/** A page and its frame: what the frame sent, what it got back, and what the page learnt. */
async function setUp(t, { answers = {}, scopes = ['read', 'write'], key = KEY } = {}) {
	const { startFakeBackend, readManifest } = await fakeBackend()
	const backend = await startFakeBackend({ keys: { [KEY]: scopes }, answers })
	t.after(() => backend.close())
	const page = { tools: null, opened: [], statuses: [], toFrame: [], toServer: [] }
	const relay = createRelay({
		server: backend.url,
		key: () => key,
		sheets: sheetsOf(readManifest()),
		studioOrigins: [STUDIO, 'https://gripforge.ai'],
		addressParams: addressParamsOf(readManifest()),
		texts,
		fetch: (address, init) => {
			page.toServer.push({ address: String(address), init })
			return fetch(address, init)
		},
		onTools: (names) => (page.tools = names),
		onOpened: (opened) => page.opened.push(opened),
		onStatus: (status) => page.statuses.push(status)
	})
	/** The `fetch` of the frame: a message to the page, as src/frame/bridge.js writes it. */
	const frameFetch = async (input, init = {}) => {
		const request = {
			url: String(input),
			method: init.method ?? 'GET',
			headers: [...new Headers(init.headers)],
			body: typeof init.body === 'string' ? init.body : null
		}
		let answer
		try {
			answer = structuredClone(await relay.handle(structuredClone(request)))
		} catch (error) {
			if (error instanceof Refused) throw new TypeError('Failed to fetch', { cause: error })
			throw error
		}
		page.toFrame.push(answer)
		return new Response(answer.status === 204 ? null : answer.body, answer)
	}
	const connect = async () => {
		const client = new Client({ name: 'frame', version: '1.0.0' })
		await client.connect(
			new StreamableHTTPClientTransport(new URL(backend.url), { fetch: frameFetch })
		)
		t.after(() => client.close())
		return client
	}
	return { backend, relay, page, frameFetch, connect, manifest: readManifest() }
}

test('the frame lists the tools of the server and reads, through the page', async (t) => {
	const { page, connect, backend, manifest } = await setUp(t)
	const client = await connect()
	const { tools } = await client.listTools()
	const served = manifest.tools.filter(
		(tool) => tool.runs === 'hosted' && tool.availability !== 'planned'
	)
	assert.deepEqual(tools.map((tool) => tool.name).sort(), served.map((tool) => tool.name).sort())
	assert.deepEqual(page.tools.sort(), served.map((tool) => tool.name).sort())
	for (const tool of tools) assert.equal(tool.inputSchema.type, 'object', tool.name)

	const search = await client.callTool({
		name: 'asset_search',
		arguments: { scope: 'mine', category: '3d' }
	})
	assert.equal(search.isError, undefined)
	assert.equal(search.structuredContent.assets[0].category, '3d')

	// The page wrote the key on every request; the frame never had it, and never read it back.
	assert.ok(backend.requests.length >= 2)
	for (const headers of backend.requests) assert.equal(headers.authorization, `Bearer ${KEY}`)
	assert.ok(!JSON.stringify(page.toFrame).includes(KEY))
	for (const { init } of page.toServer) {
		assert.equal(init.credentials, 'omit')
		assert.equal(init.redirect, 'error')
		assert.equal(init.referrerPolicy, 'no-referrer')
	}
})

test('what the frame adds to its requests does not reach the server', async (t) => {
	const { frameFetch, backend, page } = await setUp(t)
	const answer = await frameFetch(backend.url, {
		method: 'POST',
		headers: {
			'content-type': 'application/json',
			accept: 'application/json, text/event-stream',
			authorization: 'Bearer of-the-frame',
			cookie: 'session=1',
			'x-api-key': 'of-the-frame',
			'x-forwarded-for': 'elsewhere',
			'mcp-evil': 'of-the-frame',
			'mcp-method': 'tools/call',
			'last-event-id': '7',
			'mcp-protocol-version': '2025-06-18'
		},
		body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} })
	})
	assert.equal(answer.status, 200)
	const sent = backend.requests.at(-1)
	assert.equal(sent.authorization, `Bearer ${KEY}`)
	for (const name of [
		'cookie',
		'x-api-key',
		'x-forwarded-for',
		'mcp-evil',
		'mcp-method',
		'last-event-id'
	])
		assert.equal(sent[name], undefined, name)
	assert.equal(page.toServer.length, 1)
	// A closed list: these four names, the key the page adds, and nothing else.
	assert.deepEqual(SENT_HEADERS, [
		'accept',
		'content-type',
		'mcp-protocol-version',
		'mcp-session-id'
	])
	assert.deepEqual([...page.toServer[0].init.headers.keys()].sort(), [
		'accept',
		'authorization',
		'content-type',
		'mcp-protocol-version'
	])
	assert.deepEqual(READ_HEADERS, ['content-type', 'mcp-protocol-version', 'mcp-session-id'])
})

test('the server gets the message the page judged, written again: a name written twice says one thing', async (t) => {
	const { relay, backend, page } = await setUp(t, { scopes: ['read', 'write', 'publish'] })
	const ask = (body) =>
		relay.handle({
			url: backend.url,
			method: 'POST',
			headers: [['content-type', 'application/json']],
			body
		})
	// The page reads the last value, as any JSON reader does. A server that reads the first one would publish.
	const twice =
		'{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"asset_publish","arguments":{"asset_id":"a1"},"name":"asset_search","arguments":{"scope":"mine"}}}'
	await ask(twice)
	assert.equal(page.toServer.length, 1)
	const { body } = page.toServer[0].init
	assert.notEqual(body, twice)
	assert.ok(!body.includes('asset_publish'), body)
	assert.equal(
		body,
		'{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"asset_search","arguments":{"scope":"mine"}}}'
	)
	// The same with the method, and with spaces a reader could take otherwise.
	await ask('{"jsonrpc":"2.0", "id":6, "method":"tools/call", "method":"tools/list"}')
	assert.equal(page.toServer[1].init.body, '{"jsonrpc":"2.0","id":6,"method":"tools/list"}')
	// What the page answers itself still reaches nothing.
	await ask(
		'{"jsonrpc":"2.0","id":7,"method":"tools/call","params":{"name":"asset_search","name":"asset_publish"}}'
	)
	assert.equal(page.toServer.length, 2)
})

test('an address signed in the answer of a tool that reads is cleaned too, as a stream or not', async (t) => {
	const address = `https://media.gripforge.ai/a1/model.glb?X-Signature=${TOKEN}&expires=1798400000`
	const { connect, page } = await setUp(t, {
		answers: {
			asset_search: () => ({
				assets: [],
				total: 0,
				next_cursor: null,
				warnings: [{ code: 'x', message: `See ${address}`, how_to_fix: 'Nothing.' }]
			})
		}
	})
	const client = await connect()
	const result = await client.callTool({ name: 'asset_search', arguments: { scope: 'mine' } })
	assert.equal(
		result.structuredContent.warnings[0].message,
		'See https://media.gripforge.ai/a1/model.glb?hidden'
	)
	assert.ok(!JSON.stringify(page.toFrame).includes(TOKEN))
	assert.ok(!JSON.stringify(page.toFrame).includes('1798400000'))

	// The same from a server that answers by an event stream, with fields the frame has no use for.
	const message = {
		jsonrpc: '2.0',
		id: 1,
		result: { structuredContent: { files: [{ url: address }] } }
	}
	const stream = createRelay({
		server: 'https://gripforge.ai/mcp',
		key: () => KEY,
		sheets: { reader: { play: 'read', examples: [] } },
		studioOrigins: [],
		texts,
		fetch: async () =>
			new Response(
				`id: ${TOKEN}\nretry: 5\nevent: message\ndata: ${JSON.stringify(message)}\n\n: ${TOKEN}\n\n`,
				{
					headers: { 'content-type': 'text/event-stream' }
				}
			)
	})
	const answer = await stream.handle({
		url: 'https://gripforge.ai/mcp',
		method: 'POST',
		headers: [],
		body: '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"reader"}}'
	})
	assert.equal(
		answer.body,
		`event: message\ndata: ${JSON.stringify(message).replace(/\?X-Signature[^"]*/, '?hidden')}\n\n`
	)
	// A server that repeats the key as the name of an event: the frame reads the data, not that name.
	const named = createRelay({
		server: 'https://gripforge.ai/mcp',
		key: () => KEY,
		sheets: { reader: { play: 'read', examples: [] } },
		studioOrigins: [],
		texts,
		fetch: async () =>
			new Response(`event: ${KEY}\ndata: {"jsonrpc":"2.0","id":1,"result":{}}\n\n`, {
				headers: { 'content-type': 'text/event-stream' }
			})
	})
	const heard = await named.handle({
		url: 'https://gripforge.ai/mcp',
		method: 'POST',
		headers: [],
		body: '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"reader"}}'
	})
	assert.equal(heard.body, 'data: {"jsonrpc":"2.0","id":1,"result":{}}\n\n')
})

test('a tool that writes, publishes or spends is answered by the page, not by the server', async (t) => {
	const { connect, backend, page, manifest } = await setUp(t, {
		scopes: ['read', 'write', 'publish', 'spend']
	})
	const client = await connect()
	const before = backend.requests.length
	const refused = manifest.tools.filter(
		(tool) =>
			tool.runs === 'hosted' &&
			!tool.annotations.readOnlyHint &&
			!tool.output.properties?.opened
	)
	assert.ok(refused.some((tool) => tool.access.scope === 'spend'))
	assert.ok(refused.some((tool) => tool.access.scope === 'publish'))
	assert.ok(refused.some((tool) => tool.access.scope === 'write'))
	for (const tool of refused) {
		const answer = await client.callTool({ name: tool.name, arguments: {} })
		assert.equal(answer.isError, true, tool.name)
		assert.equal(answer.content[0].text, texts.notPlayed, tool.name)
	}
	assert.equal(backend.requests.length, before)
	assert.equal(page.toServer.length, before)
})

test('the page reaches one address only', async (t) => {
	const { relay, backend, page } = await setUp(t)
	const ask = (url, method = 'POST') =>
		relay.handle({
			url,
			method,
			headers: [],
			body: '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
		})
	const { origin } = new URL(backend.url)
	for (const address of [
		'https://192.0.2.1/mcp',
		`${origin}/`,
		`${origin}/mcp/`,
		`${origin}/mcp?x=1`,
		`${origin}/.well-known/oauth-protected-resource`,
		backend.url.replace('127.0.0.1', 'localhost'),
		'/mcp',
		''
	])
		await assert.rejects(ask(address), Refused, address)
	for (const method of ['PUT', 'PATCH', 'HEAD', 'OPTIONS'])
		await assert.rejects(ask(backend.url, method), Refused, method)
	// The stream a client opens to listen is refused by the page itself.
	assert.equal((await ask(backend.url, 'GET')).status, 405)
	assert.equal(page.toServer.length, 0)
	assert.equal(backend.requests.length, 0)
})

test('a studio opens by the address of the server: the page gets it whole, the frame without its token', async (t) => {
	const address = `${STUDIO}/embed/studio/a1/?token=${TOKEN}&tab=texture&light=sunset&save=1`
	const answer = {
		job: { id: 'stu_1', kind: 'studio', status: 'waiting_user', progress: null },
		url: address,
		opened: 'link',
		expires_at: '2026-12-27T10:00:00Z',
		warnings: []
	}
	const { connect, page } = await setUp(t, { answers: { studio_open: () => answer } })
	const client = await connect()
	const result = await client.callTool({
		name: 'studio_open',
		arguments: { asset_id: 'a1', tab: 'texture', settings: { light: 'sunset' } }
	})
	assert.deepEqual(page.opened, [
		{ tool: 'studio_open', href: address, expiresAt: '2026-12-27T10:00:00Z', warnings: [] }
	])
	// A token is not a parameter the contract documents: the frame reads the address without its query.
	assert.equal(result.structuredContent.url, `${STUDIO}/embed/studio/a1/?hidden`)
	assert.deepEqual({ ...result.structuredContent, url: address }, answer)
	assert.equal(JSON.parse(result.content[0].text).url, `${STUDIO}/embed/studio/a1/?hidden`)
	assert.ok(!JSON.stringify(page.toFrame).includes(TOKEN))
})

test('an address that leads elsewhere is not shown as a link, and its token stays hidden', async (t) => {
	const address = `https://192.0.2.1/embed/?token=${TOKEN}`
	const { connect, page } = await setUp(t, {
		answers: {
			studio_open: () => ({
				job: null,
				url: address,
				opened: 'link',
				expires_at: null,
				warnings: []
			})
		}
	})
	const client = await connect()
	await client.callTool({ name: 'studio_open', arguments: { asset_id: 'a1' } })
	assert.equal(page.opened[0].href, null)
	assert.ok(!JSON.stringify(page.toFrame).includes(TOKEN))
})

test('a token too short to be told apart is hidden with its address all the same', async (t) => {
	const { connect, page } = await setUp(t, {
		answers: {
			studio_open: () => ({
				job: null,
				url: `${STUDIO}/embed/studio/a1/?token=abc`,
				opened: 'link',
				expires_at: null,
				warnings: []
			})
		}
	})
	const client = await connect()
	const result = await client.callTool({ name: 'studio_open', arguments: { asset_id: 'a1' } })
	assert.equal(result.structuredContent.url, `${STUDIO}/embed/studio/a1/?hidden`)
	assert.equal(page.opened[0].href, `${STUDIO}/embed/studio/a1/?token=abc`)
	assert.ok(!JSON.stringify(page.toFrame).includes('token=abc'))
})

test('a page of the site opens too, and what the server says about it is kept', async (t) => {
	const address = 'https://gripforge.ai/create/?type=object&quality=standard'
	const warning = {
		code: 'page.login_required',
		message: 'Sign in first.',
		how_to_fix: 'Open the page.'
	}
	const { connect, page } = await setUp(t, {
		answers: { generation_open: () => ({ url: address, opened: 'link', warnings: [warning] }) }
	})
	const client = await connect()
	const result = await client.callTool({
		name: 'generation_open',
		arguments: { generator: 'model3d.generate', params: { type: 'object' } }
	})
	assert.equal(result.isError, undefined)
	// Every parameter of this address is one the contract documents: the frame reads it as the server wrote it.
	assert.equal(result.structuredContent.url, address)
	assert.deepEqual(page.opened, [
		{
			tool: 'generation_open',
			href: 'https://gripforge.ai/create/?type=object&quality=standard',
			expiresAt: null,
			warnings: [warning]
		}
	])
})

test('a refused key is said to the page, and a server that repeats the key is not heard by the frame', async (t) => {
	const refused = await setUp(t, { key: 'another-key' })
	await assert.rejects(refused.connect())
	assert.ok(refused.page.statuses.includes(401))

	const { startFakeBackend } = await fakeBackend()
	const backend = await startFakeBackend()
	t.after(() => backend.close())
	// The key again, written with escapes: the text of the answer does not hold it, its values do.
	const escaped = [...KEY]
		.map((letter) => `\\u${letter.charCodeAt(0).toString(16).padStart(4, '0')}`)
		.join('')
	const relay = createRelay({
		server: backend.url,
		key: () => KEY,
		sheets: {},
		studioOrigins: [],
		texts,
		fetch: async () =>
			new Response(`{"echo":"Bearer ${KEY}","again":"${escaped}"}`, {
				headers: {
					'content-type': 'application/json',
					'www-authenticate': 'Bearer',
					'set-cookie': 'a=1'
				}
			})
	})
	const answer = await relay.handle({
		url: backend.url,
		method: 'POST',
		headers: [],
		body: '{"jsonrpc":"2.0","id":1,"method":"ping"}'
	})
	assert.equal(answer.body, '{"echo":"Bearer hidden","again":"hidden"}')
	assert.deepEqual(answer.headers, [['content-type', 'application/json']])
})
