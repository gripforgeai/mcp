import assert from 'node:assert/strict'
import test from 'node:test'
import {
	isAlone,
	isReadFor,
	latestOnlyTabs,
	loadContract,
	openableNames,
	ownParamsOf,
	settingsOf,
	startsOf
} from '@gripforgeai/mcp-contract'
import {
	CONTRACT,
	contractOf,
	findingsOf,
	jobTool,
	listWith,
	parameter,
	readTool,
	shapeRef,
	siteList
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
		// A studio that also opens alone has two pages: its own, and the one that shows it alone.
		reflects: (name.startsWith('studio') ? ['studio-3d', 'studio-embed'] : ['create']).map(
			(page) => ({ page, action: 'open' })
		),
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
/** `job_get` comes with them: it has the whole form of what they return. */
const messages = ({ tools = [readTool()], ...options }) =>
	findingsOf({ ...options, tools: [...tools, jobTool()] }).map(
		({ rule, message }) => `${rule}: ${message}`
	)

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

/** The same two tools, that point to the lists of the site instead of writing them. */
const described = { description: 'One of the list.', 'x-fr': 'Une de la liste.' }
const pointing = () => [
	opener('studio_open', {
		tab: { ...siteList('tab'), ...described },
		settings: parameter({
			type: 'object',
			propertyNames: siteList('settingName'),
			additionalProperties: { type: ['string', 'boolean'] }
		})
	}),
	opener('generation_open', { generator: { ...siteList('generator'), ...described } })
]

test('a tool that points to the lists of the site follows them, without being edited', () => {
	assert.deepEqual(messages({ tools: pointing() }), [])
	const files = listWith('studio-urls.json', ({ pages: [studio3d, create] }) => {
		studio3d.tabs.push({ id: 'rig', segment: 'rig' })
		studio3d.params.push({ ...studio3d.params[1], name: 'colour' })
		create.generators.push({ tag: 'model.other', with: {} })
	})
	assert.deepEqual(messages({ tools: pointing(), files }), [])
	const [generate, open] = contractOf({ tools: pointing(), files }).tools
	assert.deepEqual(generate.input.properties.generator, {
		type: 'string',
		enum: ['model.make', 'model.other'],
		...described
	})
	assert.deepEqual(open.input.properties.tab.enum, ['mesh', 'face', 'rig'])
	assert.deepEqual(open.input.properties.settings.propertyNames.enum, ['light', 'colour'])
})

test('a tool that opens the pages of the site reflects each one', () => {
	const elsewhere = pointing().map((opened) => ({ ...opened, reflects: [{ page: 'assets' }] }))
	assert.deepEqual(messages({ tools: elsewhere }), [
		'studio-urls: reflects: "create" is missing: this tool opens it',
		'studio-urls: reflects: "studio-3d" is missing: this tool opens it',
		'studio-urls: reflects: "studio-embed" is missing: this tool opens it'
	])
})

test('a studio may have no tab, and be embedded whole', () => {
	const files = listWith('studio-urls.json', ({ pages }) => {
		delete pages[0].tabs
		delete pages[0].embed.tabs
	})
	assert.deepEqual(messages({ files }), [])
	assert.deepEqual(openableNames(contractOf({ files }).studioUrls).tabs, [])
})

test('the same name is a setting on one page, and filled by the server on another', () => {
	const files = listWith('studio-urls.json', ({ pages }) =>
		pages[0].params.push({ ...pages[0].params[1], name: 'source', values: ['community'] })
	)
	const [studio3d, create] = contractOf({ files }).studioUrls.pages
	assert.deepEqual(ownParamsOf(studio3d), ['version'])
	assert.deepEqual(ownParamsOf(create), ['source', 'concept', 'generation'])
	const names = (page) => settingsOf(page).map(({ name }) => name)
	assert.deepEqual(names(studio3d), ['light', 'source'])
	assert.deepEqual(names(create), ['quality', 'look', 'design'])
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

test('the file of the addresses is refused with a key nobody expects, or without what is read here', () => {
	const grown = listWith('studio-urls.json', ({ pages }) => (pages[0].later = true))
	assert.deepEqual(messages({ files: grown }), [
		'schema: /pages/0 must NOT have additional properties (later)'
	])
	const twice = listWith('studio-urls.json', ({ pages }) => pages.push(pages[0]))
	assert.deepEqual(messages({ files: twice }), ['duplicate: "studio-3d" is listed twice'])
	const broken = listWith('studio-urls.json', ({ pages }) => delete pages[0].params[0].effect)
	assert.equal(findingsOf({ files: broken })[0].rule, 'schema')
})

test('the names that the server fills by itself are never settings', () => {
	const { tabs, settings, generators } = openableNames(contract.studioUrls)
	assert.deepEqual(tool('studio_open').input.properties.tab.enum, tabs)
	assert.deepEqual(tool('studio_open').input.properties.settings.propertyNames.enum, settings)
	assert.deepEqual(tool('generation_open').input.properties.generator.enum, generators)
	for (const name of ['tab', 'version', 'concept', 'variant', 'generation', 'g', 'token'])
		assert.ok(!settings.includes(name), name)
})

test('studio_open takes a model of the community on the texture studio', () => {
	const texture = contract.studioUrls.pages.find(({ id }) => id === 'studio-texture')
	const source = settingsOf(texture).find(({ name }) => name === 'source')
	assert.deepEqual(source.values, ['community'])
	assert.ok(tool('studio_open').input.properties.settings.propertyNames.enum.includes('source'))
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

test('the parameters of a creation page are shared between the server and the agent as listed here', () => {
	// The site alone writes these parameters: a new one fails here, until somebody says who fills it. `filled`: by the
	// server, from the generator, `asset_id` or `job_id`. `chosen`: by the agent, in `params`, without being a parameter of
	// the generator. The same name may be on both sides: `kind` is a sky on one page, an animation of the face on another.
	const shared = contract.studioUrls.pages
		.filter((page) => page.generators)
		.map((page) => [
			page.id,
			{
				filled: ownParamsOf(page),
				chosen: settingsOf(page)
					.filter(({ catalog }) => !catalog)
					.map(({ name }) => name)
			}
		])
	assert.deepEqual(Object.fromEntries(shared), {
		create: { filled: ['source', 'concept', 'generation', 'g'], chosen: [] },
		'create-texture': { filled: ['kind', 'variant'], chosen: [] },
		'create-hud': { filled: ['source', 'concept', 'generation'], chosen: [] },
		'create-theme': { filled: ['tab', 'generation'], chosen: ['start'] },
		'create-animation': { filled: [], chosen: ['kind'] },
		'create-vfx': { filled: [], chosen: [] }
	})
})

test('an example of studio_open has a job when the page shown alone takes what is asked, and none otherwise', () => {
	const STUDIOS = {
		'$fixture.asset3d': 'studio-3d',
		'$fixture.texture': 'studio-texture',
		'$fixture.hud': 'studio-hud',
		'$fixture.vfx': 'studio-vfx',
		'$fixture.animation': 'studio-animation'
	}
	for (const { id, input, output } of tool('studio_open').examples) {
		const { asset_id, tab, settings: asked = {} } = input
		const pageId = tab === 'place' ? 'studio-place' : STUDIOS[asset_id]
		assert.ok(pageId, `${id}: which studio opens ${asset_id}?`)
		const page = contract.studioUrls.pages.find((candidate) => candidate.id === pageId)
		// Without a tab, a HUD opens on `request`, the first tab of its page, which the page shown alone does not have.
		const shown = tab ?? page?.tabs?.[0]?.id ?? page?.embed?.tabs?.[0]
		const alone =
			Boolean(page?.embed) &&
			isAlone(page, shown) &&
			Object.keys(asked).every((name) =>
				page.params.some(
					(param) =>
						param.name === name &&
						param.embed !== false &&
						(!param.tabs || param.tabs.includes(shown))
				)
			)
		assert.equal(output.job !== null, alone, id)
		if (!alone) {
			assert.equal(output.expires_at, null, id)
			assert.deepEqual(
				output.warnings.map(({ code }) => code),
				['page.login_required'],
				id
			)
		}
	}
	const hud = tool('studio_open').examples.find(({ input }) => input.asset_id === '$fixture.hud')
	assert.ok(hud, 'an example with a HUD')
	assert.equal(hud.input.tab, undefined)
	assert.equal(hud.output.job, null)
})

test('a tab opens alone when the page shown alone takes it: by its list, or by its parameter tab', () => {
	const page = (id) => contract.studioUrls.pages.find((candidate) => candidate.id === id)
	assert.equal(isAlone(page('studio-3d'), 'mesh'), true)
	assert.equal(isAlone(page('studio-3d'), 'preview'), true)
	assert.equal(isAlone(page('studio-animation'), 'edit'), true)
	assert.equal(isAlone(page('studio-3d'), 'dressing'), false)
	assert.equal(isAlone(page('studio-hud'), 'request'), false)
	// A theme has no list: its parameter says which values the page shown alone does not read.
	assert.equal(isAlone(page('studio-theme'), 'colors'), true)
	assert.equal(isAlone(page('studio-theme'), 'request'), false)
	assert.equal(isAlone(page('studio-place'), 'place'), true)
	assert.equal(isAlone(page('studio-animation'), 'view'), false)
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
