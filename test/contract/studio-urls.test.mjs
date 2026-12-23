import assert from 'node:assert/strict'
import test from 'node:test'
import { loadContract, openableNames } from '@gripforgeai/mcp-contract'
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
	for (const name of ['tab', 'version', 'source', 'concept', 'variant', 'generation', 'token'])
		assert.ok(!settings.includes(name), name)
})
