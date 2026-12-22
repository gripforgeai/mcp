import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { compareLicense, comparePack, packedFiles } from '#tools/check-pack.mjs'
import { rootFromArgs } from '#tools/lib/tree.mjs'

const filesOf = (actual, expected) => comparePack(actual, expected).map(({ file }) => file)

test('the same files in another order pass', () => {
	assert.deepEqual(filesOf(['b', 'a'], ['a', 'b']), [])
})

test('an extra file and a missing file are refused', () => {
	assert.deepEqual(filesOf(['a', 'dist/x.map'], ['a']), ['packages/mcp/dist/x.map'])
	assert.deepEqual(filesOf(['a'], ['a', 'dist/index.js']), ['packages/mcp/dist/index.js'])
})

test('the package carries the licence of the repository', () => {
	assert.deepEqual(compareLicense('MIT', 'MIT'), [])
	assert.deepEqual(
		compareLicense('MIT', 'other').map(({ file, rule }) => [file, rule]),
		[['packages/mcp/LICENSE', 'license']]
	)
})

test('the list given by npm is read, and matches the expected one', () => {
	const expected = JSON.parse(
		readFileSync(new URL(import.meta.resolve('#tools/pack-files.json')), 'utf8')
	)
	assert.deepEqual(packedFiles(rootFromArgs([])).sort(), expected.sort())
})
