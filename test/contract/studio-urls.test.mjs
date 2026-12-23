import assert from 'node:assert/strict'
import test from 'node:test'
import {
	isReadFor,
	isSetting,
	latestOnlyTabs,
	loadContract,
	openableNames,
	startsOf
} from '@gripforgeai/mcp-contract'
import {
	CONTRACT,
	findingsOf,
	listWith,
	parameter,
	readTool,
	shapeRef
} from '#support/contract.mjs'

const contract = loadContract(CONTRACT)
const tool = (searched) => contract.tools.find(({ name }) => name === searched)

const settings = (...names) =>
	parameter({
		type: 'object',
		propertyNames: { enum: names },
		additionalProperties: { type: ['string', 'boolean'] }
	})

/** The two tools that open a page, on the small file of addresses of the test contract. */
function opener(name, properties) {
	return readTool({
		name,
		category: name.startsWith('studio') ? 'studios' : 'create',
		annotations: { ...readTool().annotations, readOnlyHint: false },
		input: { ...readTool().input, required: [], properties },
		output: shapeRef('open', 'openResult'),
		examples: [
			{
				...readTool().examples[0],
				input: {},
				output: { job: null, url: '$any', opened: 'link', expires_at: null, warnings: [] }
			}
		]
	})
}
const studio = (tabs, names) =>
	opener('studio_open', {
		tab: parameter({ enum: tabs }),
		settings: settings(...names)
	})
const generation = (generators) =>
	opener('generation_open', { generator: parameter({ enum: generators }) })
const messages = (options) => findingsOf(options).map(({ rule, message }) => `${rule}: ${message}`)

test('a tool that opens a page names what the addresses of the site know, no more, no less', () => {
	const right = [studio(['mesh', 'face'], ['light']), generation(['model.make'])]
	assert.deepEqual(messages({ tools: right }), [])
	assert.deepEqual(
		messages({
			tools: [
				studio(['mesh', 'rig'], ['light', 'colour']),
				generation(['model.make', 'model.other'])
			]
		}),
		[
			'studio-urls: generator: must list exactly "model.make"',
			'studio-urls: tab: must list exactly "mesh", "face"',
			'studio-urls: settings: must list exactly "light"'
		]
	)
})

test('a page of the addresses is a page of studios.json, at the same path', () => {
	const moved = listWith('studio-urls.json', ({ pages }) => (pages[0].route = '/moved/'))
	assert.deepEqual(messages({ files: moved }), [
		'studio-urls: "studio-3d": /moved/ is not its path in studios.json'
	])
	const unknown = listWith('studio-urls.json', ({ pages }) => (pages[1].id = 'other'))
	assert.deepEqual(messages({ files: unknown }), [
		'studio-urls: "other": /create/ is not its path in studios.json'
	])
})

test('the file of the addresses may grow on the site, but not lose what is read here', () => {
	const grown = listWith('studio-urls.json', ({ pages }) => (pages[0].later = true))
	assert.deepEqual(messages({ files: grown }), [])
	const broken = listWith('studio-urls.json', ({ pages }) => delete pages[0].params[0].effect)
	assert.equal(findingsOf({ files: broken })[0].rule, 'schema')
})

test('the names that the server fills by itself are never settings', () => {
	const { tabs, settings, generators } = openableNames(contract.studioUrls)
	assert.deepEqual(tool('studio_open').input.properties.tab.enum, tabs)
	assert.deepEqual(tool('studio_open').input.properties.settings.propertyNames.enum, settings)
	assert.deepEqual(tool('generation_open').input.properties.generator.enum, generators)
	for (const name of [
		'tab',
		'version',
		'source',
		'concept',
		'variant',
		'generation',
		'g',
		'token'
	])
		assert.ok(!settings.includes(name), name)
})

/** Every generator that a page of the site opens on, with what it can start from. */
const generators = contract.studioUrls.pages.flatMap((page) =>
	(page.generators ?? []).map((generator) => ({
		page,
		generator,
		starts: startsOf(page, generator)
	}))
)
const tagsWhere = (condition) =>
	generators.filter(({ starts }) => condition(starts)).map(({ generator }) => generator.tag)

test('a parameter is not read when the generator opens its page on the other way', () => {
	const image = { tag: 'model.make', with: { source: 'image' } }
	assert.ok(isReadFor({ requires: { source: ['image', 'text'] } }, image))
	assert.ok(isReadFor({ requires: { source: [] } }, image))
	assert.ok(isReadFor({ requires: { kind: ['sky'] } }, image))
	assert.ok(isReadFor({}, image))
	assert.ok(!isReadFor({ requires: { source: ['text'] } }, image))
})

test('generation_open names the generators that take an asset, and those that take a job', () => {
	const { asset_id, job_id } = tool('generation_open').input.properties
	const named = ({ description }) => description.match(/\b[a-z0-9]+\.[a-z]+\b/g).slice(0, -1)
	for (const { description, 'x-fr': french } of [asset_id, job_id]) {
		assert.match(description, /validation\.failed\.$/)
		assert.deepEqual(named({ description: french }), named({ description }))
	}
	assert.deepEqual(
		named(asset_id).sort(),
		tagsWhere(({ image, settingsOf }) => image || settingsOf).sort()
	)
	assert.deepEqual(named(job_id).sort(), tagsWhere(({ job }) => job).sort())
})

test('the page that creates models shows a drawing again, or a model, each for its own generator', () => {
	const opened = (tag) => generators.find(({ generator }) => generator.tag === tag)
	const only = (...names) => ({
		...opened('model3d.generate').page,
		params: contract.studioUrls.pages
			.find(({ id }) => id === 'create')
			.params.filter(({ name }) => names.includes(name))
	})
	const job = (tag, ...names) => startsOf(only(...names), opened(tag).generator).job
	assert.deepEqual(
		[job('model3d.generate', 'g'), job('model3d.generate', 'generation')],
		[true, false]
	)
	assert.deepEqual(
		[job('image.generate', 'g'), job('image.generate', 'generation')],
		[false, true]
	)
})

test('what the server fills by itself is never offered as a setting of a creation page', () => {
	const offered = contract.studioUrls.pages
		.filter((page) => page.generators)
		.flatMap(({ params }) => params.filter(isSetting).map(({ name }) => name))
	for (const name of ['source', 'kind', 'concept', 'variant', 'generation', 'g'])
		assert.ok(!offered.includes(name), name)
})

test('an example of generation_open only gives what the page of its generator takes', () => {
	const jobs = tool('job_get').examples
	for (const { id, input } of tool('generation_open').examples) {
		const { starts } = generators.find(({ generator }) => generator.tag === input.generator)
		if (input.asset_id) assert.ok(starts.image || starts.settingsOf, id)
		if (!input.job_id) continue
		assert.ok(starts.job, id)
		assert.deepEqual(Object.keys(input).sort(), ['generator', 'job_id'], id)
		// The examples of job_get are named after the generator of their job.
		const job = jobs.find((example) => example.input.job_id === input.job_id)
		assert.equal(job?.id, input.generator.replace('.', '-'), id)
	}
})

test('studio_open names the tabs that only open the latest version', () => {
	const { version, tab } = tool('studio_open').input.properties
	const latestOnly = contract.studioUrls.pages
		.filter((page) => !page.generators)
		.flatMap(latestOnlyTabs)
	for (const text of [version.description, version['x-fr']])
		assert.deepEqual(
			tab.enum.filter((name) => new RegExp(`\\b${name}\\b`).test(text)),
			latestOnly
		)
})
