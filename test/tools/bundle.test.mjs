import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { bundle } from '#tools/bundle.mjs'

/** A repository whose program uses a file of its own, `inner`, and a public package, `outer`. */
function repository(t, dependencies) {
	const root = mkdtempSync(join(tmpdir(), 'gripforge-bundle-'))
	t.after(() => rmSync(root, { recursive: true, force: true }))
	const files = {
		'packages/mcp/package.json': JSON.stringify({ dependencies }),
		'packages/mcp/dist/bin.js': "import '../inner.js'\nimport 'outer'\n",
		'packages/mcp/dist/gripforge.js': "import '../inner.js'\nimport 'outer'\n",
		'packages/mcp/inner.js': "console.log('from inner')\n",
		'node_modules/outer/package.json': '{ "name": "outer", "main": "index.js" }',
		'node_modules/outer/index.js': "console.log('from outer')\n",
		'generated/manifest.json': '{ "tools": [] }'
	}
	for (const [path, text] of Object.entries(files)) {
		mkdirSync(dirname(join(root, path)), { recursive: true })
		writeFileSync(join(root, path), text)
	}
	return { root, bin: join(root, 'packages/mcp/bin') }
}

test('the program holds the code of the repository, not the public packages', async (t) => {
	const { root, bin } = repository(t, { outer: '1.0.0' })
	await bundle(root)
	const program = readFileSync(join(bin, 'gripforge-mcp.js'), 'utf8')
	assert.match(program, /from inner/)
	assert.match(program, /import "outer"/)
	assert.doesNotMatch(program, /from outer/)
	assert.equal(readFileSync(join(bin, 'manifest.json'), 'utf8'), '{ "tools": [] }')
})

test('a public package that is not declared stops the build, and leaves nothing to publish', async (t) => {
	const { root, bin } = repository(t, {})
	await assert.rejects(bundle(root), /missing in packages\/mcp\/package\.json: .*outer/)
	assert.equal(existsSync(bin), false)
})
