// What the page lets through, without a browser: the closed list of requests, and what is played.
import assert from 'node:assert/strict'
import test from 'node:test'
import { settingsOf, sheetsOf } from '../build.mjs'
import { judge, messagesOf, partsOf, playOf, RELAYED_METHODS } from '../src/host/policy.js'
import { fakeBackend } from './root.mjs'

const texts = { notPlayed: 'not played', notRelayed: 'not relayed' }
const tool = (over = {}) => ({
	runs: 'hosted',
	cost: 'free',
	access: { scope: 'read' },
	annotations: { readOnlyHint: true },
	output: { properties: {} },
	...over
})

test('a tool is played when it is hosted, free, and reads or opens a page', () => {
	assert.equal(playOf(tool()), 'read')
	assert.equal(playOf(tool({ annotations: { readOnlyHint: false } })), null)
	assert.equal(
		playOf(
			tool({ annotations: { readOnlyHint: false }, output: { properties: { opened: {} } } })
		),
		'open'
	)
	// Reading with another scope, such as the team of a space, is left to the agent and to its key.
	assert.equal(playOf(tool({ access: { scope: 'team' } })), null)
	assert.equal(playOf(tool({ access: undefined })), null)
	assert.equal(playOf(tool({ runs: 'local' })), null)
	assert.equal(playOf(tool({ cost: 'quoted' })), null)
	assert.equal(playOf(tool({ cost: 'quoted', output: { properties: { opened: {} } } })), null)
	assert.equal(playOf({}), null)
})

test('a tool is left to the agent when the settings name it, or a need it answers', () => {
	const quote = tool({ name: 'cost_before', reflects: [{ page: 'create' }, { need: 'quote' }] })
	assert.equal(playOf(quote), 'read')
	assert.equal(playOf(quote, { needs: ['quote'] }), null)
	assert.equal(playOf(quote, { needs: ['other'], tools: [] }), 'read')
	assert.equal(playOf(quote, { tools: ['cost_before'] }), null)
	assert.equal(
		playOf(tool({ name: 'reader', reflects: [{ need: 'lib' }] }), { needs: ['quote'] }),
		'read'
	)
})

test('no quote in the explorer: a tool that says what a generation costs is shown, and left to the agent', async () => {
	const { readManifest } = await fakeBackend()
	const manifest = readManifest()
	const { notPlayed } = settingsOf()
	// The settings name a need of the contract, not a tool; the list of tools is empty.
	assert.deepEqual(notPlayed, { needs: ['quote'], tools: [] })
	const sheets = sheetsOf(manifest)
	const quoting = manifest.tools.filter(
		(entry) => entry.runs === 'hosted' && entry.reflects?.some(({ need }) => need === 'quote')
	)
	for (const entry of quoting) {
		assert.equal(sheets[entry.name].play, null, entry.name)
		assert.equal(sheetsOf(manifest, {})[entry.name].play, 'read', entry.name)
		const verdict = judge(
			{ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: entry.name } },
			sheets,
			texts
		)
		assert.equal(verdict.action, 'answer', entry.name)
	}
	// A name of the settings that the contract no longer has is of no use: the list goes back to empty.
	for (const name of notPlayed.tools)
		assert.ok(
			manifest.tools.some((entry) => entry.name === name),
			`${name} left the contract: take it out of explorer.json`
		)
})

test('in the contract of the repository, nothing that spends, publishes or writes is played', async () => {
	const { readManifest } = await fakeBackend()
	const manifest = readManifest()
	const sheets = sheetsOf(manifest)
	const played = manifest.tools.filter((entry) => sheets[entry.name]?.play)
	assert.ok(played.length > 5)
	for (const entry of played) {
		assert.equal(entry.cost, 'free', entry.name)
		assert.equal(entry.runs, 'hosted', entry.name)
		assert.ok(!['spend', 'publish', 'delete'].includes(entry.access.scope), entry.name)
		assert.equal(entry.annotations.destructiveHint, false, entry.name)
		if (sheets[entry.name].play === 'read') assert.equal(entry.access.scope, 'read', entry.name)
	}
	// The tools of the computer are not listed by the hosted server: they have no sheet.
	for (const entry of manifest.tools.filter(({ runs }) => runs !== 'hosted'))
		assert.equal(sheets[entry.name], undefined)
	// Both tools that open a page are there.
	assert.deepEqual(
		played
			.filter((entry) => sheets[entry.name].play === 'open')
			.map((entry) => entry.name)
			.sort(),
		manifest.tools
			.filter((entry) => entry.runs === 'hosted' && entry.output.properties?.opened)
			.map((entry) => entry.name)
			.sort()
	)
})

test('an example of the contract fills the form, without its test data', async () => {
	const { readManifest } = await fakeBackend()
	const sheets = sheetsOf(readManifest())
	for (const [name, sheet] of Object.entries(sheets)) {
		assert.ok(sheet.examples.length, name)
		for (const { label, args } of sheet.examples) {
			assert.ok(label.en && label.fr, name)
			assert.ok(!JSON.stringify(args).includes('$fixture'), name)
		}
	}
})

test('the handshake and the lists are passed on', () => {
	for (const method of RELAYED_METHODS)
		assert.equal(judge({ jsonrpc: '2.0', id: 1, method }, {}, texts).action, 'relay', method)
	assert.equal(judge({ id: 1, method: 'tools/list' }, {}, texts).lists, true)
})

test('a call is passed on for a played tool only', () => {
	const sheets = { reader: { play: 'read', examples: [] }, writer: { play: null, examples: [] } }
	const call = (name) =>
		judge({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name } }, sheets, texts)
	assert.deepEqual(call('reader'), { action: 'relay', tool: 'reader', play: 'read' })
	for (const name of ['writer', 'unknown', 'toString', '__proto__', undefined]) {
		const verdict = call(name)
		assert.equal(verdict.action, 'answer', String(name))
		assert.deepEqual(verdict.message, {
			jsonrpc: '2.0',
			id: 4,
			result: { isError: true, content: [{ type: 'text', text: 'not played' }] }
		})
	}
})

test('anything else is answered by the page', () => {
	for (const method of [
		'resources/read',
		'prompts/get',
		'logging/setLevel',
		'completion/complete',
		'tasks/cancel',
		7
	]) {
		const verdict = judge({ jsonrpc: '2.0', id: 2, method }, {}, texts)
		assert.equal(verdict.action, 'answer', String(method))
		assert.ok(verdict.message.error, String(method))
	}
	assert.deepEqual(
		judge({ jsonrpc: '2.0', method: 'notifications/roots/list_changed' }, {}, texts),
		{
			action: 'answer',
			status: 202,
			message: null
		}
	)
	assert.equal(judge({ jsonrpc: '2.0', id: 3, result: {} }, {}, texts).status, 202)
	for (const batch of [[{ id: 1, method: 'tools/list' }], null, 'text', 3])
		assert.equal(judge(batch, {}, texts).message.error.code, -32600)
})

test('the messages of an answer are read from JSON and from an event stream', () => {
	assert.deepEqual(messagesOf('{"id":1,"result":{}}', 'application/json'), [
		{ id: 1, result: {} }
	])
	assert.deepEqual(
		messagesOf(
			'event: message\ndata: {"id":1,\ndata: "result":{}}\n\ndata: {"id":2}\n\n',
			'text/event-stream'
		),
		[{ id: 1, result: {} }, { id: 2 }]
	)
	assert.deepEqual(messagesOf('<html>', 'text/html'), [])
})

test('of an event, the name is kept only when it is the one of a message', () => {
	const names = (body) => partsOf(body, 'text/event-stream').parts.map(({ event }) => event)
	assert.deepEqual(names('event: message\ndata: {"id":1}\n\n'), ['message'])
	// Any other name could carry what the server repeats: it is not passed on.
	assert.deepEqual(
		names('event: some-key-1f3a5c7e\ndata: {"id":1}\n\nevent: endpoint\ndata: x\n\n'),
		[undefined, undefined]
	)
})
