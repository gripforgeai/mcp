import assert from 'node:assert/strict'
import test from 'node:test'
import { checkNpm, checkRelease, checkVersion } from '#tools/check-release.mjs'

const release = (changes = {}) => ({
	tag: 'v1.2.3',
	manifest: { version: '1.2.3' },
	server: { version: '1.2.3', packages: [{ version: '1.2.3' }] },
	released: { version: '1.2.3' },
	awaited: [],
	awaitedPages: [],
	...changes
})
const files = (findings) => findings.map(({ file }) => file)

/** A rule of every version: refused for the ZIP, and for npm too. */
const refused = (changes, expected) => {
	assert.deepEqual(files(checkVersion(release(changes))), expected)
	assert.deepEqual(files(checkRelease(release(changes))), expected)
}

test('the same version everywhere passes', () => {
	refused({}, [])
	assert.deepEqual(checkNpm(release().manifest), [])
})

test('another tag, or no tag, is refused', () => {
	for (const tag of ['v1.2.4', '1.2.3', '', undefined])
		refused({ tag }, ['packages/mcp/package.json'])
})

test('a development version is refused, even with the matching tag', () => {
	const version = '1.0.0-dev.0'
	const server = { version, packages: [{ version }] }
	refused({ tag: `v${version}`, manifest: { version }, server, released: { version } }, [
		'packages/mcp/package.json'
	])
})

test('a registry manifest that is late is refused', () => {
	refused({ server: { version: '1.2.3', packages: [{ version: '1.2.2' }] } }, ['server.json'])
	refused({ server: { version: '1.2.2', packages: [{ version: '1.2.3' }] } }, ['server.json'])
})

test('the tools of the version must be recorded in the contract', () => {
	for (const version of ['1.2.2', null])
		refused({ released: { version } }, ['contract/released.json'])
})

test('instructions that name a tool not served yet are refused', () => {
	refused({ awaited: ['asset_get'] }, ['tools/contract-awaited.json'])
})

test('a page that the site does not serve yet is refused', () => {
	refused({ awaitedPages: ['studio-place'] }, ['contract/studio-urls-awaited.json'])
})

test('a private package is refused by npm only', () => {
	const manifest = { version: '1.2.3', private: true }
	assert.deepEqual(checkVersion(release({ manifest })), [])
	assert.deepEqual(files(checkNpm(manifest)), ['packages/mcp/package.json'])
	assert.deepEqual(files(checkRelease(release({ manifest }))), ['packages/mcp/package.json'])
})

test('a dependency that npm does not have must be bundled, for npm only', () => {
	const manifest = { version: '1.2.3', dependencies: { '@gripforgeai/mcp-core': '1.2.3' } }
	assert.deepEqual(checkVersion(release({ manifest })), [])
	assert.deepEqual(files(checkNpm(manifest)), ['packages/mcp/package.json'])
	assert.deepEqual(files(checkRelease(release({ manifest }))), ['packages/mcp/package.json'])
	const bundled = { ...manifest, bundleDependencies: ['@gripforgeai/mcp-core'] }
	assert.deepEqual(checkRelease(release({ manifest: bundled })), [])
})
