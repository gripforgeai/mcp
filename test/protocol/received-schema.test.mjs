// Can a tool be published again from a JSON Schema that was received? The answer, and what follows from
// it, is in docs/design. The two functions below are the code shown there.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { toolListEntry } from '@gripforgeai/mcp-contract'
import { createMcpHandler, fromJsonSchema, McpServer, Server } from '@modelcontextprotocol/server'
import { manifestOf, parameter, readTool, spendingTool } from '#support/contract.mjs'
import { startFakeBackend } from '#support/fake-backend/index.mjs'
import { connectClient, REVISIONS } from '#support/mcp-client.mjs'

// doc:low-level
function lowLevelRelay(tools, upstream) {
	const server = new Server({ name: 'relay', version: '1.0.0' }, { capabilities: { tools: {} } })
	server.setRequestHandler('tools/list', () => ({ tools }))
	server.setRequestHandler('tools/call', ({ params }) =>
		upstream.callTool({ name: params.name, arguments: params.arguments })
	)
	return server
}
// end

// doc:wrapper
function wrappingRelay(tools, upstream) {
	const server = new McpServer({ name: 'relay', version: '1.0.0' })
	for (const { name, inputSchema, outputSchema, ...rest } of tools) {
		const schemas = {
			inputSchema: fromJsonSchema(inputSchema),
			outputSchema: fromJsonSchema(outputSchema)
		}
		server.registerTool(name, { ...rest, ...schemas }, (input) =>
			upstream.callTool({ name, arguments: input })
		)
	}
	return server
}
// end

const RELAYS = { lowLevelRelay, wrappingRelay }
const manifest = manifestOf([readTool(), spendingTool()])

/** client -> relay -> fake backend, both links with the same revision of the protocol. */
async function connectThrough(t, relay, { revision, change = (tools) => tools } = {}) {
	const backend = await startFakeBackend({ manifest })
	t.after(() => backend.close())
	const upstream = await connectClient(t, backend.url, revision)
	const tools = change((await upstream.listTools()).tools)
	const handler = createMcpHandler(() => relay(tools, upstream), { onerror() {} })
	t.after(() => handler.close())
	return connectClient(t, handler, revision)
}

for (const [name, relay] of Object.entries(RELAYS)) {
	for (const revision of Object.keys(REVISIONS)) {
		test(`${name}, ${revision}: the schemas and the results go through unchanged`, async (t) => {
			const client = await connectThrough(t, relay, { revision })
			assert.deepEqual((await client.listTools()).tools, manifest.tools.map(toolListEntry))
			const result = await client.callTool({
				name: 'asset_get',
				arguments: { asset_id: 'a' }
			})
			assert.deepEqual(result.structuredContent, { size: 3 })
			assert.deepEqual(result.content, [{ type: 'text', text: '{"size":3}' }])
		})
	}
}

const wrongCall = { name: 'asset_get', arguments: { asset_id: 3 } }

test('lowLevelRelay: the server that owns the tool answers wrong arguments', async (t) => {
	const client = await connectThrough(t, lowLevelRelay)
	const { isError, structuredContent } = await client.callTool(wrongCall)
	assert.equal(isError, true)
	assert.equal(structuredContent.error.code, 'validation.failed')
})

test('wrappingRelay: the SDK answers wrong arguments itself, without our error form', async (t) => {
	const client = await connectThrough(t, wrappingRelay)
	const { isError, content, structuredContent } = await client.callTool(wrongCall)
	assert.equal(isError, true)
	assert.equal(structuredContent, undefined)
	assert.match(content[0].text, /^Input validation error/)
})

/** One tool among others whose schema the validator of the SDK cannot compile. */
const unreadable = (tools) => [
	...tools,
	{ ...tools[0], name: 'asset_list', inputSchema: { type: 'object', properties: badPattern } }
]
const badPattern = { q: parameter({ pattern: '(' }) }

test('lowLevelRelay: a schema it cannot compile goes through like the others', async (t) => {
	const client = await connectThrough(t, lowLevelRelay, { change: unreadable })
	assert.equal((await client.listTools()).tools.length, 3)
})

test('wrappingRelay: a schema it cannot compile takes every tool down', async (t) => {
	await assert.rejects(connectThrough(t, wrappingRelay, { change: unreadable }))
})

const source = readFileSync(fileURLToPath(import.meta.url), 'utf8')
const oneLine = (code) => code.replace(/\s+/g, ' ').trim()

for (const file of ['received-schemas.md', 'received-schemas.fr.md']) {
	test(`docs/design/${file} shows the code that runs here`, () => {
		const page = readFileSync(
			fileURLToPath(import.meta.resolve(`#docs/design/${file}`)),
			'utf8'
		)
		for (const name of ['low-level', 'wrapper']) {
			const code = source.split(`// doc:${name}\n`)[1].split('// end\n')[0]
			assert.ok(oneLine(page).includes(oneLine(code)), name)
		}
	})
}
