import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { CONTRACT, contractOf, readTool, spendingTool } from '#support/contract.mjs'
import { compare, generate, write } from '#tools/gen.mjs'

const SCRIPT = fileURLToPath(import.meta.resolve('#tools/gen.mjs'))
const PUBLISHED = {
	name: 'package-name',
	version: '1.0.0',
	mcpName: 'registry-name',
	repository: { url: 'git+https://github.com/gripforgeai/mcp.git' }
}
const files = (tools = [readTool(), spendingTool()]) => generate(contractOf({ tools }), PUBLISHED)

/** An empty repository, removed after `use`. */
function inRepository(use) {
	const root = mkdtempSync(join(tmpdir(), 'mcp-gen-'))
	try {
		execFileSync('git', ['init', '-q'], { cwd: root })
		return use(root)
	} finally {
		rmSync(root, { recursive: true })
	}
}
const messages = (expected, root) =>
	compare(expected, root).map(({ file, message }) => `${file}: ${message.split(':', 1)[0]}`)

test('the same contract gives the same files, whatever the order of the tools and of their keys', () => {
	const reversed = (tool) => Object.fromEntries(Object.entries(tool).reverse())
	assert.deepEqual([...files()], [...files([reversed(spendingTool()), reversed(readTool())])])
})

test('what was just written is up to date, and is not written again', () => {
	inRepository((root) => {
		assert.equal(compare(files(), root).length, files().size)
		assert.equal(write(files(), root).length, files().size)
		assert.deepEqual(compare(files(), root), [])
		assert.deepEqual(write(files(), root), [])
	})
})

test('a changed, a missing and a forgotten file are found, then repaired', () => {
	inRepository((root) => {
		write(files(), root)
		writeFileSync(join(root, 'server.json'), '{}\n')
		rmSync(join(root, 'generated/types.d.ts'))
		writeFileSync(join(root, 'docs/reference/fr/old_get.md'), '# old_get\n')
		assert.deepEqual(messages(files(), root), [
			'generated/types.d.ts: missing',
			'server.json: out of date',
			'docs/reference/fr/old_get.md: not generated any more'
		])
		write(files(), root)
		assert.deepEqual(messages(files(), root), [])
		assert.ok(!existsSync(join(root, 'docs/reference/fr/old_get.md')))
	})
})

test('a change in the contract makes the files out of date', () => {
	inRepository((root) => {
		write(files(), root)
		const changed = files([readTool({ availability: 'planned' }), spendingTool()])
		assert.ok(messages(changed, root).includes('generated/manifest.json: out of date'))
		const [, ...others] = messages(files([readTool()]), root)
		assert.ok(others.includes('docs/reference/en/job_start.md: not generated any more'))
	})
})

test('a README.md written by hand stays, and other folders are left alone', () => {
	inRepository((root) => {
		write(files(), root)
		for (const path of ['generated/README.md', 'docs/README.md', 'other.md'])
			writeFileSync(join(root, path), '# By hand\n')
		assert.deepEqual(write(files(), root), [])
	})
})

test('the command writes, then --check passes, then fails on a change', () => {
	inRepository((root) => {
		const repository = dirname(CONTRACT)
		for (const path of ['contract', 'packages/mcp/package.json'])
			cpSync(join(repository, path), join(root, path), { recursive: true })
		const run = (...args) =>
			spawnSync(process.execPath, [SCRIPT, '--root', root, ...args], { encoding: 'utf8' })

		assert.equal(run('--check').status, 1)
		assert.ok(!existsSync(join(root, 'generated')), '--check writes nothing')
		assert.match(run().stdout, /bytes in tools\/list, 102400 at most/)
		assert.equal(run('--check').status, 0)

		const path = join(root, 'contract/tools/space/account_get.tool.json')
		const tool = JSON.parse(readFileSync(path, 'utf8'))
		writeFileSync(path, JSON.stringify({ ...tool, since: '1.1.0' }))
		const outdated = run('--check')
		assert.equal(outdated.status, 1)
		assert.match(outdated.stderr, /generated\/manifest\.json {2}\[generated\] {2}out of date/)

		writeFileSync(path, JSON.stringify({ ...tool, since: 'soon' }))
		const invalid = run()
		assert.equal(invalid.status, 1)
		assert.match(invalid.stderr, /The contract is not valid/)
	})
})
