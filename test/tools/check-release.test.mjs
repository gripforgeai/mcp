import assert from 'node:assert/strict'
import test from 'node:test'
import { checkRelease } from '#tools/check-release.mjs'

const release = (changes = {}) => ({
	tag: 'v1.2.3',
	manifest: { version: '1.2.3' },
	server: { version: '1.2.3', packages: [{ version: '1.2.3' }] },
	released: { version: '1.2.3' },
	awaited: [],
	...changes
})
const run = (changes) => checkRelease(release(changes)).map(({ file }) => file)

test('the same version everywhere passes', () => assert.deepEqual(run(), []))

test('another tag, or no tag, is refused', () => {
	for (const tag of ['v1.2.4', '1.2.3', undefined])
		assert.deepEqual(run({ tag }), ['packages/mcp/package.json'])
})

test('a private package is refused', () => {
	assert.deepEqual(run({ manifest: { version: '1.2.3', private: true } }), [
		'packages/mcp/package.json'
	])
})

test('a development version is refused, even with the matching tag', () => {
	const version = '1.0.0-dev.0'
	const server = { version, packages: [{ version }] }
	assert.deepEqual(
		run({ tag: `v${version}`, manifest: { version }, server, released: { version } }),
		['packages/mcp/package.json']
	)
})

test('a registry manifest that is late is refused', () => {
	const server = { version: '1.2.3', packages: [{ version: '1.2.2' }] }
	assert.deepEqual(run({ server }), ['server.json'])
})

test('a dependency that npm does not have must be bundled', () => {
	const manifest = { version: '1.2.3', dependencies: { '@gripforgeai/mcp-core': '1.2.3' } }
	assert.deepEqual(run({ manifest }), ['packages/mcp/package.json'])
	assert.deepEqual(
		run({ manifest: { ...manifest, bundleDependencies: ['@gripforgeai/mcp-core'] } }),
		[]
	)
})

test('the tools of the version must be recorded in the contract', () => {
	assert.deepEqual(run({ released: { version: '1.2.2' } }), ['contract/released.json'])
})

test('instructions that name a tool not served yet are refused', () => {
	assert.deepEqual(run({ awaited: ['asset_get'] }), ['tools/contract-awaited.json'])
})
