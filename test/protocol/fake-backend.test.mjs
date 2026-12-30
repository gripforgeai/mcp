import assert from 'node:assert/strict'
import test from 'node:test'
import { toolListEntry } from '@gripforgeai/mcp-contract'
import { answerChecker } from '#support/answers.mjs'
import { manifestOf, readTool, spendingTool } from '#support/contract.mjs'
import { fillPlaceholders, inputOf } from '#support/fake-backend/examples.mjs'
import { readManifest, startFakeBackend } from '#support/fake-backend/index.mjs'
import { connectClient, REVISIONS } from '#support/mcp-client.mjs'

const manifest = readManifest()
const hosted = manifest.tools.filter(({ runs }) => runs === 'hosted')

async function connect(t, options, revision) {
	const backend = await startFakeBackend(options)
	t.after(() => backend.close())
	return connectClient(t, backend.url, revision)
}

for (const revision of Object.keys(REVISIONS)) {
	test(`${revision}: a client receives the instructions and the tools of the manifest`, async (t) => {
		const client = await connect(t, { planned: true }, revision)
		assert.equal(client.getNegotiatedProtocolVersion(), revision)
		assert.equal(client.getInstructions(), manifest.instructions)
		assert.deepEqual((await client.listTools()).tools, hosted.map(toolListEntry))
	})

	test(`${revision}: account_get answers what its declaration promises`, async (t) => {
		const client = await connect(t, { planned: true }, revision)
		await client.listTools()
		const result = await client.callTool({ name: 'account_get' })
		assert.ok(!result.isError)
		answerChecker(manifest)('account_get', result.structuredContent)
		assert.deepEqual(result.structuredContent.key, { scopes: ['read'] })
		assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent)
	})

	test(`${revision}: an error of the contract is a result marked isError`, async (t) => {
		const failures = { account_get: { code: 'rate.limited', retry_after_s: 5 } }
		const client = await connect(t, { planned: true, failures }, revision)
		await client.listTools()
		const result = await client.callTool({ name: 'account_get' })
		assert.equal(result.isError, true)
		const { error } = result.structuredContent
		assert.equal(error.code, 'rate.limited')
		assert.equal(error.retry_after_s, 5)
		assert.match(error.how_to_fix, /^Wait 5 seconds/)
		assert.ok(result.content[0].text.includes(error.how_to_fix))
	})
}

test('every example of the contract can be called', async (t) => {
	const backend = await startFakeBackend({ planned: true })
	t.after(() => backend.close())
	const client = await connectClient(t, backend.url)
	// With the list in hand, the client checks each structuredContent against its outputSchema.
	await client.listTools()
	for (const tool of hosted) {
		for (const example of tool.examples) {
			// The same arguments get another answer from another account.
			backend.use(example.given)
			const call = { name: tool.name, arguments: inputOf(tool, example) }
			const { isError, structuredContent } = await client.callTool(call)
			assert.ok(!isError, `${tool.name}, ${example.id}`)
			assert.ok(!JSON.stringify(structuredContent).includes('"$'), tool.name)
			// Two examples may only differ by their test data: each one still gets its own answer.
			assert.deepEqual(
				structuredContent,
				fillPlaceholders(example.output, tool.output),
				`${tool.name}, ${example.id}`
			)
		}
	}
})

test('the same call is answered by the example of the test data that the account holds', async (t) => {
	const account = (given, size) => ({ id: given, given, input: {}, output: { size } })
	const tool = readTool({
		input: { ...readTool().input, required: [] },
		examples: [account('minimal', 1), account('subscriber', 2)].map((changes) => ({
			...readTool().examples[0],
			...changes
		}))
	})
	const backend = await startFakeBackend({ manifest: manifestOf([tool]), given: 'subscriber' })
	t.after(() => backend.close())
	const client = await connectClient(t, backend.url)
	const size = async () => (await client.callTool({ name: 'asset_get' })).structuredContent.size
	assert.equal(await size(), 2)
	backend.use('minimal')
	assert.equal(await size(), 1)
	// Data that no example has: the first one that fits, as before.
	backend.use('pack')
	assert.equal(await size(), 1)
})

// tools/list describes these parts in a short form, which would let each of these answers through.
const JOB = { id: 'gen_1', kind: 'generation', status: 'running', progress: 50 }
for (const [name, { job, warnings = [] }, problem] of [
	['a result', { job: { status: 'succeeded', result: { asset: 'a' } } }, /\/result/],
	['an error', { job: { status: 'failed', error: { code: 'job.failed' } } }, /\/error/],
	['a next call', { job: { next: { outil: 'job_get' } } }, /\/next/],
	['a warning', { warnings: [{ code: 'a.b', message: 'A.' }] }, /\/warnings\/0 .*how_to_fix/]
])
	test(`${name} that is not in the form of the contract is not served`, async (t) => {
		const list = { jobs: [{ ...JOB, ...job }], next_cursor: null, warnings }
		const client = await connect(t, { answers: { job_list: () => list } })
		await client.listTools()
		await assert.rejects(client.callTool({ name: 'job_list' }), problem)
	})

test('arguments outside the schema give validation.failed, with the faulty paths', async (t) => {
	const client = await connect(t, { manifest: manifestOf([readTool()]) })
	const { isError, structuredContent } = await client.callTool({
		name: 'asset_get',
		arguments: { asset_id: 3 }
	})
	assert.equal(isError, true)
	assert.equal(structuredContent.error.code, 'validation.failed')
	assert.deepEqual(structuredContent.error.fields, { '/asset_id': ['must be string'] })
})

test('a planned tool is neither listed nor callable, unless asked for', async (t) => {
	const planned = spendingTool({ availability: 'planned' })
	const client = await connect(t, { manifest: manifestOf([readTool(), planned]) })
	assert.deepEqual(
		(await client.listTools()).tools.map(({ name }) => name),
		['asset_get']
	)
	await assert.rejects(client.callTool({ name: 'job_start' }), /Unknown tool: job_start/)
})

test('a tool of the computer is not listed, and says what it needs', async (t) => {
	const local = spendingTool({ runs: 'local' })
	const client = await connect(t, { manifest: manifestOf([readTool(), local]) })
	assert.equal((await client.listTools()).tools.length, 1)
	const { isError, structuredContent } = await client.callTool({ name: 'job_start' })
	assert.equal(isError, true)
	assert.equal(structuredContent.error.code, 'tool.local_only')
})

test('an unknown tool and a call without example are protocol errors, not answers', async (t) => {
	const manifest = manifestOf([spendingTool()])
	const client = await connect(t, { manifest })
	await assert.rejects(client.callTool({ name: 'nothing_get' }), /Unknown tool/)
	await assert.rejects(
		client.callTool({ name: 'job_start', arguments: { size: 11 } }),
		/no example of job_start/
	)
})
