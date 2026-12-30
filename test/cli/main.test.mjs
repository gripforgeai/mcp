import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import test from 'node:test'
import { readManifest } from '#support/fake-backend/index.mjs'
import { gripforge, NO_TERMINAL, terminal } from '#support/gripforge.mjs'

const NAMES = ['connect', 'disconnect', 'claude', 'codex', 'sdk', 'tools', 'call', 'doctor']

test('the help is in the language of the computer, English otherwise', async (t) => {
	const { code, out } = await gripforge(t, ['help'])
	assert.equal(code, 0)
	assert.match(out, /^Usage: gripforge/)
	for (const name of NAMES) assert.match(out, new RegExp(`^  ${name} `, 'm'))
	const french = await gripforge(t, ['help'], { env: { LANG: 'fr_FR.UTF-8' } })
	assert.match(french.out, /^Utilisation : gripforge/)
	const forced = await gripforge(t, ['help'], { env: { LANG: 'fr_FR.UTF-8', LC_ALL: 'C' } })
	assert.match(forced.out, /^Usage/)
})

test('each command has its help, without being run', async (t) => {
	for (const name of NAMES) {
		const { code, out } = await gripforge(t, ['help', name])
		assert.equal(code, 0)
		assert.ok(out.startsWith(`gripforge ${name}`), name)
	}
	const { code, out } = await gripforge(t, ['call', '--help'])
	assert.equal(code, 0)
	assert.match(out, /^gripforge call/)
})

test('without argument, a person gets the help', { skip: NO_TERMINAL }, async (t) => {
	const { code, out } = await terminal(t, [])
	assert.equal(code, 2)
	assert.match(out, /Usage: gripforge/)
})

test('every command of the package is the same file: npx could not choose between two', () => {
	const { bin } = createRequire(import.meta.url)('@gripforgeai/mcp/package.json')
	assert.deepEqual(Object.keys(bin).sort(), ['gripforge', 'gripforge-mcp'])
	assert.equal(new Set(Object.values(bin)).size, 1)
})

test('an unknown command is a misuse', async (t) => {
	const { code, out, err } = await gripforge(t, ['nope'])
	assert.equal(code, 2)
	assert.equal(out, '')
	assert.match(err, /Unknown command: nope/)
})

test('--json gives one JSON value on the standard output', async (t) => {
	const { version } = readManifest()
	assert.deepEqual(JSON.parse((await gripforge(t, ['--version', '--json'])).out), { version })
	const { code, out, err } = await gripforge(t, ['--json', 'nope'])
	assert.equal(code, 2)
	assert.equal(err, '')
	assert.equal(JSON.parse(out).error.code, 'command.unknown')
})

test('a key pasted in the wrong place is not repeated', async (t) => {
	const key = ['gf', 'pasted', 'here'].join('_')
	for (const args of [[key], ['call', `--key=${key}`], ['call', key]]) {
		const { code, out, err } = await gripforge(t, args)
		assert.equal(code, 2)
		assert.doesNotMatch(out + err, /pasted/)
	}
})

test('a setting that cannot be used is told, not its value', async (t) => {
	const { code, err } = await gripforge(t, ['tools'], {
		env: { GRIPFORGE_API_URL: 'http://example.com' }
	})
	assert.equal(code, 2)
	assert.match(err, /GRIPFORGE_API_URL/)
	assert.doesNotMatch(err, /example\.com/)
})
