import assert from 'node:assert/strict'
import test from 'node:test'
import { comparePack } from '#tools/check-pack.mjs'

const filesOf = (actual, expected) => comparePack(actual, expected).map(({ file }) => file)

test('the same files in another order pass', () => {
	assert.deepEqual(filesOf(['b', 'a'], ['a', 'b']), [])
})

test('an extra file and a missing file are refused', () => {
	assert.deepEqual(filesOf(['a', 'dist/x.map'], ['a']), ['packages/mcp/dist/x.map'])
	assert.deepEqual(filesOf(['a'], ['a', 'dist/index.js']), ['packages/mcp/dist/index.js'])
})
