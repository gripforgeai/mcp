// The pages of the recipes, and the plugin with its skills: what `npm run gen` writes from a recipe.
import assert from 'node:assert/strict'
import test from 'node:test'
import { contractOf, guide, naming, parameter, readTool } from '#support/contract.mjs'
import { generate } from '#tools/gen.mjs'

const PUBLISHED = {
	name: '@scope/package-name',
	version: '1.2.3',
	license: 'MIT',
	mcpName: 'registry-name',
	repository: { url: 'git+https://github.com/gripforgeai/mcp.git' }
}
const texts = (en) => ({ en, fr: `${en} (fr)` })
const deleting = readTool({
	name: 'asset_delete',
	availability: 'planned',
	access: { scope: 'delete' },
	annotations: {
		readOnlyHint: false,
		destructiveHint: true,
		idempotentHint: true,
		openWorldHint: false
	},
	input: {
		type: 'object',
		additionalProperties: false,
		required: ['asset_id'],
		properties: { asset_id: parameter(), confirm: parameter() }
	}
})
const recipe = guide({
	steps: [
		{
			text: texts('Read it with `asset_get`.'),
			call: { tool: 'asset_get', arguments: { asset_id: '$fixture.asset' } }
		},
		{
			text: texts('See what would go.'),
			call: { tool: 'asset_delete', arguments: { asset_id: '$fixture.asset' } }
		},
		{
			text: texts('Delete it.'),
			needs_yes: true,
			call: { tool: 'asset_delete', arguments: { asset_id: 'a', confirm: 'c' } }
		}
	],
	sections: [{ id: 'limits', title: texts('Limits'), text: texts('| A | B |\n| --- | --- |') }]
})
const files = (guides = [recipe]) =>
	generate(
		contractOf({ tools: [readTool(), deleting], guides, files: naming(...guides) }),
		PUBLISHED
	)

test('guides: a list and a page per recipe, in each language, with the id that doc_get takes', () => {
	const pages = [...files().keys()].filter((path) => path.startsWith('docs/guides/'))
	assert.deepEqual(pages, [
		'docs/guides/en/README.md',
		'docs/guides/en/read.md',
		'docs/guides/fr/README.md',
		'docs/guides/fr/read.md'
	])
	const index = files().get('docs/guides/en/README.md')
	assert.match(index, /^# Recipes\n/)
	assert.match(index, /`doc_id` is `mcp\/guides`/)
	assert.match(
		index,
		/\| \[Read an asset\]\(read\.md\) \| `mcp\/guides\/read` \| Read an asset, then tell what it is\. \|/
	)
	assert.match(index, /## What an agent cannot do\n\n- No sound\./)
	const french = files().get('docs/guides/fr/read.md')
	assert.match(french, /^# Read an asset \(fr\)\n/)
	assert.match(
		french,
		/\n\[Recettes\]\(README\.md\)\n\n\[English version\]\(\.\.\/en\/read\.md\)\n/
	)
	assert.match(french, /son `doc_id` est `mcp\/guides\/read`/)
	assert.ok(!french.includes('Two steps.\n'))
})

test('guides: a page is written as the server reads it: links alone, one line for the repository, the summary first', () => {
	for (const name of ['README', 'read']) {
		const blocks = files().get(`docs/guides/en/${name}.md`).split('\n\n')
		// A link alone to a page that the server does not hold is left out by it, with nothing else.
		const other = blocks.find((block) => block.includes('../fr/'))
		assert.match(other, /^\[[^\]]+\]\(\.\.\/fr\/[a-zA-Z]+\.md\)$/, name)
		// The line for the readers of the repository is one block, which the server leaves out too.
		const generated = blocks.filter((block) => block.includes('`npm run gen`'))
		assert.equal(generated.length, 1, name)
		assert.match(
			generated[0],
			/^Generated from the contract by `npm run gen`[^\n]*`doc_id` is `[a-z/]+`\.$/
		)
		const french = files().get(`docs/guides/fr/${name}.md`).split('\n\n')
		assert.match(
			french.find((block) => block.includes('`npm run gen`')),
			/^Généré depuis le contrat par `npm run gen`[^\n]*$/
		)
	}
	// What doc_search shows is the first paragraph that starts with a word: the summary of the recipe.
	const prose = (path) =>
		files()
			.get(path)
			.split('\n\n')
			.filter((block) => /^[\p{L}\p{N}`]/u.test(block) && !block.includes('`npm run gen`'))
	assert.equal(prose('docs/guides/en/read.md')[0], 'Read an asset, then tell what it is.')
	assert.equal(prose('docs/guides/en/read.md')[1], 'Two steps.')
	assert.equal(prose('docs/guides/fr/read.md')[0], 'Read an asset, then tell what it is. (fr)')
	assert.equal(prose('docs/guides/en/README.md')[0], 'One recipe per task.')
})

test('guides: both languages have the same sections, in the same order', () => {
	const titles = (language) =>
		files()
			.get(`docs/guides/${language}/read.md`)
			.split('\n')
			.filter((line) => line.startsWith('## '))
	assert.deepEqual(titles('en'), ['## Steps', '## Limits'])
	assert.equal(titles('fr').length, titles('en').length)
})

test('guides: steps are numbered, a call is shown as it is sent, and a section follows as it is written', () => {
	const page = files().get('docs/guides/en/read.md')
	assert.match(
		page,
		/## Steps\n\n1\. Read it with `asset_get`\.\n\n {3}```json\n {3}\{\n {5}"tool": "asset_get",/
	)
	assert.match(page, /\n2\. See what would go\.\n/)
	assert.match(page, /`\$fixture\.…` stands for a value read in an answer before/)
	assert.match(page, /## Limits\n\n\| A \| B \|\n\| --- \| --- \|\n$/)
})

test('guides: a step that acts says in bold that it waits for a yes, and a planned tool is announced', () => {
	const page = files().get('docs/guides/en/read.md')
	assert.match(
		page,
		/\n3\. \*\*Only after a clear yes from the user, for this exact action\.\*\* Delete it\.\n/
	)
	assert.match(
		page,
		/> \*\*Planned\.\*\* Not available yet: `asset_delete`\. A step that calls one of them/
	)
	assert.doesNotMatch(page, /only named on this page/)
	assert.match(
		files().get('docs/guides/fr/read.md'),
		/\*\*Seulement après un oui clair de l'utilisateur, pour cette action précise\.\*\*/
	)
	assert.doesNotMatch(files([guide()]).get('docs/guides/en/read.md'), /Planned|clear yes/)
})

test('guides: a planned tool that a text only names is not announced as needed by a step', () => {
	const naming = guide({
		sections: [
			{ id: 'after', title: texts('After'), text: texts('To delete it: `asset_delete`.') }
		]
	})
	const page = files([naming]).get('docs/guides/en/read.md')
	assert.doesNotMatch(page, /\*\*Planned\.\*\*/)
	assert.match(
		page,
		/> Not available yet, and only named on this page: `asset_delete`\. No step calls them\./
	)
	assert.match(
		files([naming]).get('docs/guides/fr/read.md'),
		/> Pas encore disponibles, et seulement nommés dans cette page : `asset_delete`\. Aucune étape ne les appelle\./
	)
})

test('plugin: its version and its program are those of the package, and the key stays in the environment', () => {
	const plugin = JSON.parse(files().get('plugin/.claude-plugin/plugin.json'))
	assert.equal(plugin.name, 'gripforge')
	assert.equal(plugin.version, '1.2.3')
	assert.equal(plugin.repository, 'https://github.com/gripforgeai/mcp')
	const { mcpServers } = JSON.parse(files().get('plugin/.mcp.json'))
	assert.deepEqual(mcpServers.gripforge.args, ['-y', '@scope/package-name@1.2.3'])
	assert.deepEqual(mcpServers.gripforge.env, { GRIPFORGE_API_KEY: '${GRIPFORGE_API_KEY}' })
})

test('plugin: a skill of entry and a skill per recipe, in English, each with a name and when to load it', () => {
	const skills = [...files().keys()].filter((path) => path.startsWith('plugin/skills/'))
	assert.deepEqual(skills, [
		'plugin/skills/gripforge/SKILL.md',
		'plugin/skills/gripforge-read/SKILL.md'
	])
	const skill = files().get('plugin/skills/gripforge-read/SKILL.md')
	assert.match(
		skill,
		/^---\nname: gripforge-read\ndescription: "Read an asset\. Use when the user asks\."\n---\n\n# Read an asset\n/
	)
	assert.match(skill, /1\. Read it with `asset_get`\./)
	assert.match(
		skill,
		/\*\*Only after a clear yes from the user, for this exact action\.\*\* Delete it\./
	)
	assert.match(
		skill,
		/read it with `doc_get`, `doc_id` `mcp\/guides\/read`.*No price is written here/
	)
	assert.ok(!skill.includes('(fr)'))
	const entry = files().get('plugin/skills/gripforge/SKILL.md')
	assert.match(
		entry,
		/^---\nname: gripforge\ndescription: "What to use for what\."\n---\n\n# GripForge\n/
	)
	assert.match(entry, /\nRecipes: mcp\/guides\/read\.\n/)
	assert.match(
		entry,
		/- Read an asset \(`mcp\/guides\/read`, skill `gripforge-read`\): Read an asset, then tell/
	)
	assert.match(entry, /## What an agent cannot do\n\n- No sound\./)
})

test('plugin: a description that holds a quote or a colon stays one YAML string', () => {
	const quoted = guide({
		skill: { name: 'gripforge-read', description: 'Say "yes": then read.' }
	})
	assert.match(
		files([quoted]).get('plugin/skills/gripforge-read/SKILL.md'),
		/\ndescription: "Say \\"yes\\": then read\."\n/
	)
})
