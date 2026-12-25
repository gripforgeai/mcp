import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadContract } from '@gripforgeai/mcp-contract'
import { CONTRACT } from '#support/contract.mjs'
import { checkContractOf } from '#tools/check-contract.mjs'
import { checkCopy, COPY, copyOf, SOURCE } from '#tools/copy-studio-urls.mjs'

const REPOSITORY = dirname(CONTRACT)
const SCRIPT = fileURLToPath(import.meta.resolve('#tools/copy-studio-urls.mjs'))
const kept = readFileSync(join(REPOSITORY, COPY))

/** The contract of this repository in a folder of its own, removed after `use`. */
function inCopy(use) {
	const root = mkdtempSync(join(tmpdir(), 'mcp-copy-'))
	try {
		for (const path of [
			'contract',
			'packages/mcp/package.json',
			'tools/contract-awaited.json',
			SOURCE
		])
			cpSync(join(REPOSITORY, path), join(root, path), { recursive: true })
		return use({
			root,
			read: (path) => readFileSync(join(root, path)),
			copy: (content) => {
				const source = join(root, 'source.json')
				writeFileSync(source, content)
				return spawnSync(process.execPath, [SCRIPT, '--root', root, source], {
					encoding: 'utf8'
				})
			}
		})
	} finally {
		rmSync(root, { recursive: true })
	}
}
const changed = (change) => {
	const content = JSON.parse(kept.toString('utf8'))
	change(content)
	return JSON.stringify(content, null, 2)
}

test('the copy of this repository is exactly what the script writes from its source', () => {
	assert.deepEqual(checkCopy(REPOSITORY), [])
	for (const [path, content] of copyOf(kept))
		assert.equal(readFileSync(join(REPOSITORY, path), 'utf8'), content.toString('utf8'), path)
	inCopy(({ copy, read }) => {
		assert.equal(copy(kept).status, 0)
		assert.deepEqual([read(COPY), read(SOURCE)], [kept, readFileSync(join(REPOSITORY, SOURCE))])
	})
})

test('one character changed by hand is refused, even when it says the same thing', () => {
	inCopy(({ root }) => {
		writeFileSync(join(root, COPY), `${kept.toString('utf8')}\n`)
		assert.deepEqual(
			checkContractOf(root).map(({ file, rule }) => [file, rule]),
			[[COPY, 'copy']]
		)
	})
})

test('a new tab and a new setting of the site reach the tool, without any other change', () => {
	inCopy(({ root, copy }) => {
		const source = changed(({ pages: [studio] }) => {
			studio.tabs.push({ id: 'later', segment: 'later' })
			studio.params.push({ ...studio.params[1], name: 'brandNew' })
		})
		assert.equal(copy(source).status, 0)
		assert.deepEqual(checkContractOf(root), [])
		const { tab, settings } = loadContract(join(root, 'contract')).tools.find(
			({ name }) => name === 'studio_open'
		).input.properties
		assert.ok(tab.enum.includes('later'))
		assert.ok(settings.propertyNames.enum.includes('brandNew'))
	})
})

test('a source that is not the expected file is refused, and nothing is written', () => {
	inCopy(({ copy, read }) => {
		for (const [content, reason] of [
			['not json', /it is not JSON/],
			['null', /object/],
			[changed((content) => (content.schema = 'gripforge.studio-urls/2')), /schema/],
			[changed(({ pages }) => delete pages[0].params[0].effect), /effect/]
		]) {
			const { status, stderr } = copy(content)
			assert.equal(status, 1)
			assert.match(stderr, reason)
			assert.deepEqual(read(COPY), kept)
		}
	})
})

test('the file to copy must be given', () => {
	const { status, stderr } = spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8' })
	assert.equal(status, 1)
	assert.match(stderr, /^Usage: /)
})
