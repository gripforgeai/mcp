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

const LOCAL = ['asset_download', 'asset_upload']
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

test('the tools are declared in their category, and none is served yet', () => {
	for (const [id, names] of Object.entries(HOSTED))
		assert.deepEqual(
			namesWhere(({ category, runs }) => category === id && runs === 'hosted'),
			names
		)
	assert.deepEqual(
		namesWhere(({ category, runs }) => category === 'assets' && runs === 'local'),
		LOCAL
	)
	assert.equal(tools.length, Object.values(HOSTED).flat().length + LOCAL.length)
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
		'asset_upload',
		'studio_open',
		'upload_finish',
		'upload_start'
	])
	// asset_download only reads the account, but it writes on the computer.
	assert.deepEqual(
		withScope('read'),
		namesWhere(({ name, annotations }) => annotations.readOnlyHint || name === 'asset_download')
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
		['asset_upload', 'asset_id', 'category'],
		['asset_download', 'asset_id', 'community_id', 'roles'],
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

// What each generator shown in an example cannot start without. An optional image or model does not count.
const STARTS_FROM_ASSET = {
	'model3d.generate': true,
	'model3d.etalon': true,
	'texture.maps': true,
	'texture.edit': true,
	'animation.generate': false,
	'hud.concept': false,
	'hud.detect': true,
	'hud.generate': true,
	'hud.edit': true,
	'hud.theme': false
}

test('needs_asset follows one rule in every example: true when an asset or an image is required', () => {
	const [listed, read] = [
		tool('generator_list').output.properties.generators.items,
		tool('generator_get').output.properties.generator
	]
	assert.deepEqual(read.properties.needs_asset, listed.properties.needs_asset)
	const shown = [
		...tool('generator_list').examples.flatMap(({ output }) => output.generators),
		...tool('generator_get').examples.map(({ output }) => output.generator)
	]
	assert.deepEqual(
		[...new Set(shown.map(({ generator }) => generator))].sort(),
		Object.keys(STARTS_FROM_ASSET).sort()
	)
	for (const { generator, needs_asset, result } of shown) {
		assert.equal(needs_asset, STARTS_FROM_ASSET[generator], generator)
		if (result === 'new_version') assert.ok(needs_asset, `${generator} changes an asset`)
	}
	for (const name of ['generation_quote', 'generation_start'])
		for (const { id, input } of tool(name).examples)
			if (STARTS_FROM_ASSET[input.generator])
				assert.match(JSON.stringify(input.params), /"\$fixture\./, `${name}, ${id}`)
})

test('what a tool refuses to do has its error code', () => {
	assert.ok(tool('asset_publish').errors.includes('asset.license_conflict'))
	assert.ok(tool('generation_start').errors.includes('generation.category_unavailable'))
})

test('a storage over its limit also stops a change of an asset and its download addresses', () => {
	assert.deepEqual(
		namesWhere(({ errors }) => errors.includes('disk_usage.over')),
		[
			'asset_add',
			'asset_download',
			'asset_get',
			'asset_update',
			'asset_upload',
			'generation_start',
			'upload_finish',
			'upload_start'
		]
	)
})

test('a job carries the values of a generator that creates no asset', () => {
	const shown = tool('generator_list').examples.flatMap(({ output }) => output.generators)
	const withoutAsset = shown.filter(({ result }) => result === 'values')
	assert.ok(withoutAsset.length > 0)
	for (const { generator } of withoutAsset) {
		const id = generator.replace('.', '-')
		const result = tool('job_get').examples.find((example) => example.id === id)?.output.job
			.result
		assert.ok(result?.values, `job_get has no example "${id}" with values`)
		assert.deepEqual(result.assets, [])
	}
})

test('a proposed image is kept without a name', () => {
	const kept = tool('asset_update').examples.filter(({ input }) => input.keep)
	assert.ok(kept.some(({ input }) => input.tags.length > 0 && !('name' in input)))
})

test('studio_open does not reflect the HUD theme studio', () => {
	assert.ok(!tool('studio_open').reflects.some(({ page }) => page === 'studio-theme'))
})

test('the examples of studio_open are what the hosted server answers, not the local package', () => {
	for (const { id, output } of tool('studio_open').examples) {
		assert.equal(output.opened, 'link', id)
		assert.deepEqual(output.warnings, [], id)
	}
})

test('asset_upload takes what upload_finish takes, and gives the same job', () => {
	const [upload, finish] = [tool('asset_upload'), tool('upload_finish')]
	assert.deepEqual(upload.hides, ['upload_start', 'upload_finish'])
	const { file_path, ...shared } = upload.input.properties
	const { upload_id, ...expected } = finish.input.properties
	assert.ok(file_path && upload_id)
	assert.deepEqual(shared, expected)
	assert.deepEqual(upload.output, finish.output)
	for (const code of finish.errors) assert.ok(upload.errors.includes(code), code)
})
