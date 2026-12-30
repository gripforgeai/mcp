// The journey without a browser: a real MCP client plays the part of the frame, and every request it makes goes
// through the relay of the page, to the fake MCP server. No paid call: the server is on this computer.
import assert from 'node:assert/strict'
import test from 'node:test'
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client'
import { sheetsOf } from '../build.mjs'
import { createRelay, READ_HEADERS, readHeader, Refused, SENT_HEADERS } from '../src/host/relay.js'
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
	const page = { tools: null, opened: [], links: [], statuses: [], toFrame: [], toServer: [] }
	const relay = createRelay({
		server: backend.url,
		key: () => key,
		sheets: sheetsOf(readManifest()),
		studioOrigins: [STUDIO, 'https://gripforge.ai'],
		texts,
		fetch: (address, init) => {
			page.toServer.push({ address: String(address), init })
			return fetch(address, init)
		},
		onTools: (names) => (page.tools = names),
		onOpened: (opened) => page.opened.push(opened),
		onLinks: (links) => page.links.push(...links),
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
	const connect = async (options) => {
		const client = new Client({ name: 'frame', version: '1.0.0' }, options)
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

test('a client that asks for the current protocol gets it, and calls a tool with it', async (t) => {
	const { page, connect, backend } = await setUp(t)
	// As the third-party tool does: server/discover first, the earlier handshake only when it is refused.
	const client = await connect({ versionNegotiation: { mode: 'auto' } })
	assert.equal(client.getProtocolEra(), 'modern')
	assert.ok((await client.listTools()).tools.length > 0)
	const search = await client.callTool({
		name: 'asset_search',
		arguments: { scope: 'mine', category: '3d' }
	})
	assert.equal(search.structuredContent.assets[0].category, '3d')
	assert.ok(
		page.statuses.every((status) => status === 200),
		String(page.statuses)
	)
	const said = backend.requests.map((headers) => [headers['mcp-method'], headers['mcp-name']])
	assert.ok(
		said.every(([method]) => method && method !== 'initialize'),
		JSON.stringify(said)
	)
	assert.deepEqual(said.at(-1), ['tools/call', 'asset_search'])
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
			'mcp-name': 'asset_publish',
			'mcp-param-scope': 'mine',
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
		'mcp-name',
		'mcp-param-scope',
		'last-event-id'
	])
		assert.equal(sent[name], undefined, name)
	// What the message is, as the page judged it: never what the frame says of it.
	assert.equal(sent['mcp-method'], 'tools/list')
	assert.equal(page.toServer.length, 1)
	// A closed list: these six names, the key the page adds, and nothing else.
	assert.deepEqual(SENT_HEADERS, [
		'accept',
		'content-type',
		'mcp-method',
		'mcp-name',
		'mcp-protocol-version',
		'mcp-session-id'
	])
	assert.deepEqual([...page.toServer[0].init.headers.keys()].sort(), [
		'accept',
		'authorization',
		'content-type',
		'mcp-method',
		'mcp-protocol-version'
	])
	assert.deepEqual(Object.keys(READ_HEADERS), [
		'content-type',
		'mcp-protocol-version',
		'mcp-session-id'
	])
})

test('a header of the server reaches the frame only in the form expected, and never with the key', async () => {
	for (const [name, value, read] of [
		['content-type', 'application/json', 'application/json'],
		['Content-Type', 'Application/JSON;charset=UTF-8', 'application/json; charset=utf-8'],
		['content-type', 'text/event-stream', 'text/event-stream'],
		['content-type', 'text/event-stream; charset=utf-8', 'text/event-stream; charset=utf-8'],
		['content-type', `application/json; note=${TOKEN}`, null],
		['content-type', 'application/json; charset=utf-8; boundary=x', null],
		['content-type', 'text/html', null],
		['mcp-protocol-version', '2025-06-18', '2025-06-18'],
		['mcp-protocol-version', `2025-06-18 ${TOKEN}`, null],
		['mcp-protocol-version', 'draft', null],
		[
			'mcp-session-id',
			'3f2b8c1e-4d5a-4f6b-8c7d-9e0f1a2b3c4d',
			'3f2b8c1e-4d5a-4f6b-8c7d-9e0f1a2b3c4d'
		],
		['Mcp-Session-Id', 'a1.b2_c3-d4', 'a1.b2_c3-d4'],
		['mcp-session-id', 'a'.repeat(128), 'a'.repeat(128)],
		['mcp-session-id', 'a'.repeat(129), null],
		['mcp-session-id', '', null],
		['mcp-session-id', 'https://192.0.2.1/x', null],
		['mcp-session-id', 'a b', null],
		['mcp-session-id', 'a;b=c', null],
		// The key has the form of a session: left out all the same.
		['mcp-session-id', KEY, null],
		['mcp-session-id', `s-${KEY}-1`, null],
		['www-authenticate', 'Bearer', null],
		['set-cookie', 'a=1', null],
		['constructor', 'x', null]
	])
		assert.equal(readHeader(name, value, KEY), read, `${name}: ${value}`)

	// The same through the relay: what has another form does not reach the frame.
	const relay = createRelay({
		server: 'https://gripforge.ai/mcp',
		key: () => KEY,
		sheets: {},
		studioOrigins: [],
		texts,
		fetch: async () =>
			new Response('{"jsonrpc":"2.0","id":1,"result":{}}', {
				headers: {
					'content-type': 'application/json;charset=UTF-8',
					'mcp-protocol-version': `2025-06-18, ${TOKEN}`,
					'mcp-session-id': KEY
				}
			})
	})
	const answer = await relay.handle({
		url: 'https://gripforge.ai/mcp',
		method: 'POST',
		headers: [],
		body: '{"jsonrpc":"2.0","id":1,"method":"ping"}'
	})
	assert.deepEqual(answer.headers, [['content-type', 'application/json; charset=utf-8']])
	assert.equal(answer.body, '{"jsonrpc":"2.0","id":1,"result":{}}')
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

test('an address in the answer of a tool that reads is a handle for the frame, as a stream or not', async (t) => {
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
	assert.match(result.structuredContent.warnings[0].message, /^See link:\d+$/)
	assert.ok(!JSON.stringify(page.toFrame).includes(TOKEN))
	assert.ok(!JSON.stringify(page.toFrame).includes('media.gripforge.ai'))
	// The page keeps it, and does not open it: it leads to none of the origins it accepts.
	assert.deepEqual(page.links, [
		{ handle: result.structuredContent.warnings[0].message.slice(4), href: null }
	])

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
		`event: message\ndata: ${JSON.stringify(message).replace(address, 'link:1')}\n\n`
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

test('a studio opens by the address of the server: the page gets it whole, the frame a handle', async (t) => {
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
		{
			tool: 'studio_open',
			href: address,
			assetId: 'a1',
			followed: true,
			expiresAt: '2026-12-27T10:00:00Z',
			warnings: []
		}
	])
	// The contract declares `url` as an address: the frame reads a handle, in the value and in the text.
	const handle = result.structuredContent.url
	assert.match(handle, /^link:\d+$/)
	assert.deepEqual({ ...result.structuredContent, url: address }, answer)
	assert.equal(JSON.parse(result.content[0].text).url, handle)
	assert.deepEqual(page.links, [{ handle, href: address }])
	assert.ok(!JSON.stringify(page.toFrame).includes(TOKEN))
	assert.ok(!JSON.stringify(page.toFrame).includes(STUDIO))
})

test('an address that leads elsewhere is not shown as a link, and the frame reads nothing of it', async (t) => {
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
	assert.equal(page.opened[0].followed, false)
	assert.equal(page.links.length, 1)
	assert.equal(page.links[0].href, null)
	assert.ok(!JSON.stringify(page.toFrame).includes(TOKEN))
	assert.ok(!JSON.stringify(page.toFrame).includes('192.0.2.1'))
})

test('a declared address is a handle whatever its form: no scheme, a short token, a fragment', async (t) => {
	for (const address of [
		'/embed/studio/a1/?token=abc',
		'//embed.gripforge.ai/embed/studio/a1/?t=abc',
		'embed.gripforge.ai/t/abc/studio',
		'callback#access_token=abc'
	]) {
		const { connect, page } = await setUp(t, {
			answers: {
				studio_open: () => ({
					job: {
						id: 'stu_1',
						kind: 'studio',
						status: 'waiting_user',
						progress: null,
						studio_url: address
					},
					url: address,
					opened: 'link',
					expires_at: null,
					warnings: []
				})
			}
		})
		const client = await connect()
		const result = await client.callTool({ name: 'studio_open', arguments: { asset_id: 'a1' } })
		assert.match(result.structuredContent.url, /^link:\d+$/, address)
		assert.equal(result.structuredContent.job.studio_url, result.structuredContent.url)
		assert.equal(JSON.parse(result.content[0].text).url, result.structuredContent.url)
		assert.ok(!JSON.stringify(page.toFrame).includes('abc'), address)
		// Not an address the page can check: it is kept, and not opened.
		assert.deepEqual(page.links, [{ handle: result.structuredContent.url, href: null }])
	}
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
	assert.match(result.structuredContent.url, /^link:\d+$/)
	assert.deepEqual(page.links, [{ handle: result.structuredContent.url, href: address }])
	assert.deepEqual(page.opened, [
		{
			tool: 'generation_open',
			href: 'https://gripforge.ai/create/?type=object&quality=standard',
			assetId: null,
			followed: false,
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

/** A server that answers when the test says so, or when the request is given up, as `fetch` does. */
function slowServer() {
	const waiting = []
	const fetch = (address, { signal, headers }) =>
		new Promise((resolve, reject) => {
			const answer = (message) =>
				resolve(
					new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, ...message }), {
						headers: { 'content-type': 'application/json' }
					})
				)
			waiting.push({ answer, signal, headers })
			signal?.addEventListener('abort', () => reject(signal.reason))
		})
	return { fetch, waiting }
}
const ADDRESS = 'https://gripforge.ai/mcp'
const openStudio = (id = 1) => ({
	url: ADDRESS,
	method: 'POST',
	headers: [],
	body: JSON.stringify({
		jsonrpc: '2.0',
		...(id === null ? {} : { id }),
		method: 'tools/call',
		params: { name: 'studio_open', arguments: { asset_id: 'a1' } }
	})
})
async function slowPage(options) {
	const { readManifest } = await fakeBackend()
	const { waiting, fetch } = slowServer()
	const heard = []
	const hear = (name) => () => heard.push(name)
	const relay = createRelay({
		server: ADDRESS,
		key: () => KEY,
		sheets: sheetsOf(readManifest()),
		studioOrigins: [STUDIO],
		texts: { ...texts, noAnswer: 'no answer in time' },
		fetch,
		onTools: hear('tools'),
		onOpened: hear('opened'),
		onLinks: hear('links'),
		onStatus: hear('status'),
		onNoAnswer: hear('no answer'),
		...options
	})
	return { relay, waiting, heard }
}
const OPENED = { result: { structuredContent: { url: `${STUDIO}/embed/?token=x`, job: null } } }

test('a connection that ended learns nothing more: its requests are given up, a late answer is dropped', async () => {
	const ended = new AbortController()
	const { relay, waiting, heard } = await slowPage({ signal: ended.signal })
	const given = assert.rejects(relay.handle(openStudio()), Refused)
	ended.abort()
	await given
	assert.equal(waiting[0].signal.aborted, true)
	// Nothing is sent any more, with any key.
	await assert.rejects(relay.handle(openStudio()), Refused)
	assert.equal(waiting.length, 1)
	assert.deepEqual(heard, [])

	// Even a request that nothing can stop: the answer is there, and the page does not hear it.
	const deaf = new AbortController()
	const slow = slowServer()
	const second = await slowPage({
		signal: deaf.signal,
		fetch: (address, init) => slow.fetch(address, { ...init, signal: undefined })
	})
	const dropped = assert.rejects(second.relay.handle(openStudio()), Refused)
	deaf.abort()
	slow.waiting[0].answer(OPENED)
	await dropped
	assert.deepEqual(second.heard, [])
})

test('a silent server is given up after a time: the frame reads an error, the page is told', async () => {
	const { relay, waiting, heard } = await slowPage({ timeout: 40 })
	const answer = await relay.handle(openStudio(7))
	assert.equal(waiting[0].signal.aborted, true)
	assert.deepEqual(heard, ['no answer'])
	assert.equal(answer.status, 200)
	assert.deepEqual(JSON.parse(answer.body), {
		jsonrpc: '2.0',
		id: 7,
		error: { code: -32001, message: 'no answer in time' }
	})
	// A message that waits for no answer gets none.
	await assert.rejects(relay.handle(openStudio(null)))

	// An answer that starts and never ends is the same silence.
	const cut = await slowPage({
		timeout: 40,
		fetch: async (address, { signal }) =>
			new Response(
				new ReadableStream({
					start(stream) {
						stream.enqueue(new TextEncoder().encode('{"jsonrpc":'))
						signal.addEventListener('abort', () => stream.error(signal.reason))
					}
				}),
				{ headers: { 'content-type': 'application/json' } }
			)
	})
	assert.match((await cut.relay.handle(openStudio(8))).body, /no answer in time/)
	assert.deepEqual(cut.heard, ['no answer'])
})

test('a call that is cancelled is given up: the page hears nothing of it, and the connection goes on', async () => {
	const { relay, waiting, heard } = await slowPage({ timeout: 60 })
	const cancelled = new AbortController()
	const given = assert.rejects(relay.handle(openStudio(1), { signal: cancelled.signal }), Refused)
	const other = relay.handle(openStudio(2), { signal: new AbortController().signal })
	cancelled.abort()
	await given
	assert.deepEqual(
		waiting.map(({ signal }) => signal.aborted),
		[true, false]
	)
	waiting[1].answer(OPENED)
	await other
	await new Promise((resolve) => setTimeout(resolve, 120))
	assert.deepEqual(heard, ['status', 'opened', 'links'])
	// Cancelled before it left: it does not leave.
	await assert.rejects(relay.handle(openStudio(3), { signal: cancelled.signal }), Refused)
	assert.equal(waiting.length, 2)

	// An answer that nothing could stop is dropped too.
	const slow = slowServer()
	const deaf = await slowPage({
		fetch: (address, init) => slow.fetch(address, { ...init, signal: undefined })
	})
	const late = new AbortController()
	const dropped = assert.rejects(
		deaf.relay.handle(openStudio(), { signal: late.signal }),
		Refused
	)
	late.abort()
	slow.waiting[0].answer(OPENED)
	await dropped
	assert.deepEqual(deaf.heard, [])
})

test('the message of a client that cancels gives up the request it names, and no other', async () => {
	const { relay, waiting, heard } = await slowPage()
	const cancel = (requestId) => ({
		...openStudio(),
		body: JSON.stringify({
			jsonrpc: '2.0',
			method: 'notifications/cancelled',
			params: { requestId }
		})
	})
	const given = assert.rejects(relay.handle(openStudio(1)), Refused)
	const other = relay.handle(openStudio(2))
	const told = [cancel('1'), cancel(3), cancel(undefined), cancel(1)].map((message) =>
		relay.handle(message)
	)
	await given
	assert.deepEqual(
		waiting.map(({ signal }) => signal.aborted),
		[true, false, false, false, false, false]
	)
	// The server is told too, and the other call is answered.
	for (const { answer } of waiting.slice(1)) answer({ result: {} })
	await Promise.all(told)
	await other
	assert.ok(!heard.includes('opened'))
	// Answered: there is nothing left to give up under that id.
	const again = relay.handle(openStudio(2))
	waiting.at(-1).answer(OPENED)
	await again
	assert.ok(heard.includes('opened'))
})

test('an answer in time is read, and the time given ends with it', async () => {
	const { relay, waiting, heard } = await slowPage({ timeout: 60 })
	const asked = relay.handle(openStudio())
	waiting[0].answer(OPENED)
	assert.match((await asked).body, /link:1/)
	await new Promise((resolve) => setTimeout(resolve, 120))
	assert.equal(waiting[0].signal.aborted, false)
	assert.deepEqual(heard, ['status', 'opened', 'links'])
})
