import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { checkNpm, checkRelease, checkVersion, readRelease } from '#tools/check-release.mjs'

const release = (changes = {}) => ({
	tag: 'v1.2.3',
	manifest: { version: '1.2.3' },
	server: { version: '1.2.3', packages: [{ version: '1.2.3' }] },
	released: { version: '1.2.3' },
	awaited: [],
	awaitedPages: [],
	plannedPages: [],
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

test('a page that no server opens yet is refused, with its name and the one of its tool', () => {
	const plannedPages = [{ page: 'studio-place', tools: ['job_get', 'studio_open'] }]
	refused({ plannedPages }, ['contract/studios.json'])
	const [{ message }] = checkVersion(release({ plannedPages }))
	assert.match(message, /^no server opens studio-place yet, .*\(job_get, studio_open\)/)
})

test('a planned page counts when a tool that is served offers it, and only then', (t) => {
	const root = mkdtempSync(join(tmpdir(), 'release-'))
	t.after(() => rmSync(root, { recursive: true, force: true }))
	const write = (path, value) => {
		mkdirSync(dirname(join(root, path)), { recursive: true })
		writeFileSync(join(root, path), JSON.stringify(value))
	}
	const tool = (name, availability, ...pages) =>
		write(`contract/tools/studios/${name}.tool.json`, {
			name,
			availability,
			reflects: [...pages.map((page) => ({ page, action: 'open' })), { need: 'docs' }]
		})
	write('packages/mcp/package.json', { version: '1.2.3' })
	write('server.json', { version: '1.2.3', packages: [] })
	write('contract/released.json', { version: '1.2.3' })
	write('tools/contract-awaited.json', [])
	assert.deepEqual(readRelease(root, 'v1.2.3').plannedPages, [])
	write('contract/studios.json', {
		pages: [{ id: 'ready' }, { id: 'later', availability: 'planned' }]
	})
	tool('a_open', 'stable', 'ready')
	tool('b_open', 'planned', 'later')
	assert.deepEqual(readRelease(root, 'v1.2.3').plannedPages, [])
	tool('c_open', 'stable', 'ready', 'later', 'later')
	assert.deepEqual(readRelease(root, 'v1.2.3').plannedPages, [
		{ page: 'later', tools: ['c_open'] }
	])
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
