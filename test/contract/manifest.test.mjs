import assert from 'node:assert/strict'
import test from 'node:test'
import {
	createManifest,
	fingerprintOf,
	LIMITS,
	measureContract,
	toolListEntry
} from '@gripforgeai/mcp-contract'
import { contractOf, listWith, readTool, spendingTool } from '#support/contract.mjs'

const contract = contractOf({ tools: [spendingTool(), readTool()] })
const manifest = createManifest(contract, '1.2.3')
/** What a reader of generated/manifest.json has in hand. */
const read = JSON.parse(JSON.stringify(manifest))

test('a manifest holds what its readers need, and nothing that is only for the checks', () => {
	assert.deepEqual(Object.keys(read), [
		'schema',
		'fingerprint',
		'version',
		'instructions',
		'categories',
		'pages',
		'studioUrls',
		'needs',
		'errors',
		'shapes',
		'tools'
	])
	assert.equal(read.version, '1.2.3')
	assert.ok(!JSON.stringify(read).includes('$ref'))
	for (const key of ['schema', '$schema', 'file']) assert.ok(!(key in read.tools[0]), key)
})

test('tools follow the order of the categories, then of the names', () => {
	const files = listWith('categories.json', ({ categories }) => categories.reverse())
	const names = (tools) =>
		createManifest(contractOf({ tools, files }), '1.0.0').tools.map(({ name }) => name)
	const others = ['asset_start', 'asset_delete'].map((name) =>
		readTool({
			name,
			annotations: {
				...readTool().annotations,
				readOnlyHint: false,
				destructiveHint: name === 'asset_delete'
			}
		})
	)
	assert.deepEqual(names([spendingTool(), ...others, readTool()]), [
		'job_start',
		'asset_delete',
		'asset_get',
		'asset_start'
	])
})

test('tools/list is the same from the manifest and from the contract', () => {
	for (const tool of contract.tools)
		assert.deepEqual(
			toolListEntry(read.tools.find(({ name }) => name === tool.name)),
			toolListEntry(tool)
		)
})

test('the optional keys of a tool are kept', () => {
	const local = { runs: 'local', hides: ['asset_get'], relay: 'state' }
	const start = spendingTool(local)
	const tools = createManifest(contractOf({ tools: [readTool(), start] }), '1.0.0').tools
	assert.deepEqual([tools[1].hides, tools[1].relay], [['asset_get'], 'state'])
})

test('a planned field is apart in the manifest: a reader that ignores it serves what it did before', () => {
	const field = { type: 'integer', 'x-planned': true }
	const { output, examples } = readTool()
	const coming = readTool({
		output: {
			...output,
			required: ['size', 'weight'],
			properties: { ...output.properties, weight: field }
		},
		examples: [
			...examples,
			{ ...examples[0], id: 'coming', planned: true, output: { size: 3, weight: 5 } }
		]
	})
	const [plain, changed] = [readTool(), coming].map((tool) => contractOf({ tools: [tool] }))
	const { planned, ...served } = createManifest(changed, '1.0.0').tools[0]
	assert.deepEqual(served, createManifest(plain, '1.0.0').tools[0])
	assert.deepEqual(planned.output.properties.weight, field)
	assert.deepEqual(
		planned.examples.map(({ id, planned: mark }) => [id, mark]),
		[['coming', undefined]]
	)
	assert.deepEqual(toolListEntry(changed.tools[0]), toolListEntry(plain.tools[0]))
	const bytes = (contract) =>
		measureContract(contract).find(({ what }) => what === 'bytes in tools/list').value
	assert.ok(bytes(changed) > bytes(plain), 'what is planned already counts in the size')
})

test('the fingerprint can be computed again by a reader, and follows any change', () => {
	assert.match(read.fingerprint, /^sha256:[0-9a-f]{64}$/)
	assert.equal(fingerprintOf(read), read.fingerprint)
	assert.notEqual(fingerprintOf({ ...read, version: '1.2.4' }), read.fingerprint)
	assert.notEqual(createManifest(contractOf(), '1.2.3').fingerprint, read.fingerprint)
})

test('every size that has a ceiling is measured', () => {
	const measures = measureContract(contract)
	assert.deepEqual(measures.map(({ limit }) => limit).sort(), Object.values(LIMITS).sort())
	assert.equal(measures[0].value, 2)
})
