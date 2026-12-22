// What this repository declares, tool by tool: the rules themselves are tested elsewhere.
import assert from 'node:assert/strict'
import test from 'node:test'
import { loadContract } from '@gripforgeai/mcp-contract'
import { CONTRACT } from '#support/contract.mjs'

const contract = loadContract(CONTRACT)
const { tools } = contract
const tool = (searched) => tools.find(({ name }) => name === searched)
const namesWhere = (condition) =>
	tools
		.filter(condition)
		.map(({ name }) => name)
		.sort()

const HOSTED = {
	space: ['account_get'],
	assets: [
		'asset_add',
		'asset_get',
		'asset_publish',
		'asset_search',
		'asset_update',
		'upload_finish',
		'upload_start'
	],
	create: ['generation_quote', 'generation_start', 'generator_get', 'generator_list'],
	studios: ['studio_open'],
	jobs: ['job_get', 'job_list'],
	game: [],
	docs: ['doc_get', 'doc_search']
}

test('the hosted tools are declared in their category, and none is served yet', () => {
	for (const [id, names] of Object.entries(HOSTED))
		assert.deepEqual(
			namesWhere(({ category, runs }) => category === id && runs === 'hosted'),
			names
		)
	assert.deepEqual(
		namesWhere(({ availability }) => availability !== 'planned'),
		[]
	)
})

test('three doors are always loaded: assets, generators and documentation', () => {
	assert.deepEqual(
		namesWhere(({ always_load }) => always_load),
		['asset_search', 'doc_get', 'generator_list']
	)
})

test('a key needs more than reading only for what writes, publishes or spends', () => {
	const withScope = (scope) => namesWhere(({ access }) => access.scope === scope)
	assert.deepEqual(withScope('spend'), ['generation_start'])
	assert.deepEqual(withScope('publish'), ['asset_publish'])
	assert.deepEqual(withScope('write'), [
		'asset_add',
		'asset_update',
		'studio_open',
		'upload_finish',
		'upload_start'
	])
	assert.deepEqual(
		withScope('read'),
		namesWhere(({ annotations }) => annotations.readOnlyHint)
	)
})

test('a text that names a tool names a declared one', () => {
	const verbs = contract.verbs.map(({ id }) => id)
	const objects = contract.categories.flatMap((category) => category.objects)
	const cited = JSON.stringify([tools, contract.errors, contract.shapes]).match(
		/(?<![\w-])[a-z]+_[a-z]+(?![\w-])/g
	)
	const unknown = cited.filter((word) => {
		const [object, verb] = word.split('_')
		return (
			objects.includes(object) &&
			verbs.includes(verb) &&
			!tools.some(({ name }) => name === word)
		)
	})
	assert.deepEqual([...new Set(unknown)], [])
})

test('every way to call a tool that is described with conditions has an example', () => {
	const inputs = (name) => tool(name).examples.map(({ input }) => Object.keys(input))
	const shows = (name, argument) => inputs(name).some((keys) => keys.includes(argument))
	for (const [name, ...ways] of [
		['asset_search', 'scope', 'proposals'],
		['asset_get', 'asset_id', 'community_id'],
		['asset_update', 'name', 'keep'],
		['upload_finish', 'asset_id', 'category'],
		['generator_list', 'asset_id'],
		['doc_get', 'section']
	])
		for (const argument of ways) assert.ok(shows(name, argument), `${name}, ${argument}`)
})

test('a generator says what it creates, including when it creates no asset', () => {
	const [listed, read] = [
		tool('generator_list').output.properties.generators.items,
		tool('generator_get').output.properties.generator
	]
	assert.deepEqual(read.properties.result, listed.properties.result)
	assert.deepEqual(read.properties.studio, listed.properties.studio)
	const shown = (name, generators) => {
		const results = tool(name).examples.flatMap(({ output }) => generators(output))
		return [...new Set(results.map(({ result }) => result))].sort()
	}
	const all = ['new_asset', 'new_version', 'values']
	assert.deepEqual([...listed.properties.result.enum].sort(), all)
	assert.deepEqual(
		shown('generator_list', ({ generators }) => generators),
		all
	)
	assert.deepEqual(
		shown('generator_get', ({ generator }) => [generator]),
		all
	)
})

test('an image parameter is given by an asset only: no tool leaves an upload without an asset', () => {
	const texts = JSON.stringify(tools.filter(({ category }) => category === 'create'))
	assert.doesNotMatch(texts, /\bupload|\benvoi\b/i)
})

test('the arguments and limits that a text states are the real ones', () => {
	const { keep } = tool('asset_update').input.properties
	assert.match(keep.description, /name is optional/)
	assert.match(keep['x-fr'], /name est facultatif/)
	const { description, reflects } = tool('studio_open')
	assert.ok(!reflects.some(({ page }) => page === 'studio-theme'))
	assert.match(description.en, /not the HUD theme studio/i)
	assert.match(description.fr, /pas le studio Thème de HUD/i)
})
