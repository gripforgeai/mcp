import assert from 'node:assert/strict'
import test from 'node:test'
import { checkReadme } from '#tools/check-readme.mjs'

const base = {
	'README.md': '# A\n[agents](AGENTS.md) [contributing](CONTRIBUTING.md)',
	'README.fr.md': '# A\n[agents](AGENTS.md) [contribuer](CONTRIBUTING.md)',
	'AGENTS.md': '# A',
	'CLAUDE.md': '[agents](AGENTS.md)\n',
	'CONTRIBUTING.md': '# A',
	'CONTRIBUTING.fr.md': '# A',
	'CHANGELOG.md': '# A'
}
const FOLDER = '# A\n\n**Français.** A.'
const run = (changes = {}) =>
	checkReadme(
		Object.entries({ ...base, ...changes })
			.filter(([, text]) => text !== undefined)
			.map(([path, text]) => ({ path, text }))
	).map(({ file, rule }) => `${file} ${rule}`)

test('a complete repository passes', () => {
	assert.deepEqual(run({ 'a/README.md': FOLDER, 'a/b.txt': '' }), [])
})

test('every folder needs a README.md with a title, parents included', () => {
	assert.deepEqual(run({ 'a/b/c.txt': '' }), ['a/b/README.md readme', 'a/README.md readme'])
	assert.deepEqual(run({ 'a/README.md': 'no title' }), ['a/README.md readme'])
})

test('the README.md of a folder has its French part, or a French file next to it', () => {
	assert.deepEqual(run({ 'a/README.md': '# A' }), ['a/README.md french'])
	assert.deepEqual(run({ 'a/README.md': '# A', 'a/README.fr.md': '# A' }), [])
	assert.deepEqual(run({ 'a/README.md': '# A\n\n## Français\n\nA.' }), [])
	assert.deepEqual(run({ 'docs/README.md': FOLDER, 'docs/reference/README.md': FOLDER }), [])
	const generated = { 'docs/reference/en/README.md': '# A', 'docs/reference/fr/README.md': '# A' }
	assert.deepEqual(
		run({ 'docs/README.md': FOLDER, 'docs/reference/README.md': FOLDER, ...generated }),
		[]
	)
})

test('a recipe page has one language per folder, and a generated skill or plugin entry needs no README.md', () => {
	const guides = { 'docs/guides/README.md': FOLDER, 'docs/guides/en/README.md': '# A' }
	assert.deepEqual(run({ 'docs/README.md': FOLDER, ...guides }), [])
	const plugin = { 'plugin/README.md': FOLDER, 'plugin/skills/README.md': FOLDER }
	assert.deepEqual(
		run({
			...plugin,
			'plugin/skills/gripforge-import/SKILL.md': '',
			'plugin/.claude-plugin/plugin.json': '{}'
		}),
		[]
	)
	assert.deepEqual(run({ 'plugin/skills/gripforge-import/SKILL.md': '' }), [
		'plugin/skills/README.md readme',
		'plugin/README.md readme'
	])
	assert.deepEqual(run({ ...plugin, 'plugin/skills/a/b/c.md': '' }), [
		'plugin/skills/a/b/README.md readme'
	])
})

test('.github itself needs none, its folders do', () => {
	assert.deepEqual(run({ '.github/workflows/ci.yml': '' }), [
		'.github/workflows/README.md readme'
	])
})

test('a missing entry document is refused', () => {
	assert.ok(run({ 'CHANGELOG.md': undefined }).includes('CHANGELOG.md entry-document'))
	assert.ok(run({ 'CONTRIBUTING.md': undefined }).includes('CONTRIBUTING.md entry-document'))
})

test('README links to AGENTS and CONTRIBUTING, CLAUDE.md is one line', () => {
	assert.deepEqual(run({ 'README.md': '# A\n[agents](AGENTS.md)' }), ['README.md link'])
	assert.deepEqual(run({ 'CLAUDE.md': '[agents](AGENTS.md)\nmore' }), [
		'CLAUDE.md entry-document'
	])
})

test('broken links are refused, addresses, anchors and code are ignored', () => {
	const good = '# A\n[x](#a) [y](https://gripforge.ai) [z](AGENTS.md#rules) `[q](none.md)`'
	assert.deepEqual(run({ 'CHANGELOG.md': `${good}\n\`\`\`\n[q](none.md)\n\`\`\`` }), [])
	assert.deepEqual(run({ 'CHANGELOG.md': '# A\n[x](none.md)' }), ['CHANGELOG.md link'])
})
