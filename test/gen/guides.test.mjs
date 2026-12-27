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
	assert.match(index, /`doc_id` is `guides`/)
	assert.match(
		index,
		/\| \[Read an asset\]\(read\.md\) \| `guide-read` \| Read an asset, then tell what it is\. \|/
	)
	assert.match(index, /## What an agent cannot do\n\n- No sound\./)
	const french = files().get('docs/guides/fr/read.md')
	assert.match(french, /^# Read an asset \(fr\)\n/)
	assert.match(french, /\[Recettes\]\(README\.md\) · \[English version\]\(\.\.\/en\/read\.md\)/)
	assert.match(french, /son `doc_id` est `guide-read`/)
	assert.ok(!french.includes('Two steps.\n'))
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
	assert.match(page, /> \*\*Planned\.\*\* Not available yet: `asset_delete`\./)
	assert.match(
		files().get('docs/guides/fr/read.md'),
		/\*\*Seulement après un oui clair de l'utilisateur, pour cette action précise\.\*\*/
	)
	assert.doesNotMatch(files([guide()]).get('docs/guides/en/read.md'), /Planned|clear yes/)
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
	assert.match(skill, /read it with `doc_get`, `doc_id` `guide-read`.*No price is written here/)
	assert.ok(!skill.includes('(fr)'))
	const entry = files().get('plugin/skills/gripforge/SKILL.md')
	assert.match(
		entry,
		/^---\nname: gripforge\ndescription: "What to use for what\."\n---\n\n# GripForge\n/
	)
	assert.match(entry, /\nRecipes: guide-read\.\n/)
	assert.match(
		entry,
		/- Read an asset \(`guide-read`, skill `gripforge-read`\): Read an asset, then tell/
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
