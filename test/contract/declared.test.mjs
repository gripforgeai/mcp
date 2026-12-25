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
	space: ['account_get', 'account_update'],
	assets: [
		'asset_add',
		'asset_get',
		'asset_publish',
		'asset_search',
		'asset_update',
		'upload_finish',
		'upload_start'
	],
	create: [
		'generation_open',
		'generation_quote',
		'generation_start',
		'generator_get',
		'generator_list'
	],
	studios: ['studio_open'],
	jobs: ['job_get', 'job_list'],
	game: [],
	docs: ['doc_get', 'doc_search']
}

test('the tools are declared in their category, and one is still planned', () => {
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
		namesWhere(({ availability }) => availability !== 'stable'),
		['account_update']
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
	assert.deepEqual(withScope('spend'), ['account_update', 'generation_start'])
	assert.deepEqual(withScope('publish'), ['asset_publish'])
	assert.deepEqual(withScope('write'), [
		'asset_add',
		'asset_update',
		'asset_upload',
		'studio_open',
		'upload_finish',
		'upload_start'
	])
	// Both only read the account: one writes on the computer, the other gives an address.
	const readers = ['asset_download', 'generation_open']
	assert.deepEqual(
		withScope('read'),
		namesWhere(({ name, annotations }) => annotations.readOnlyHint || readers.includes(name))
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
		['asset_update', 'name', 'keep', 'kind'],
		['upload_finish', 'asset_id', 'category'],
		['asset_upload', 'asset_id', 'category'],
		['asset_download', 'asset_id', 'community_id', 'roles'],
		['generator_list', 'asset_id'],
		['generation_open', 'params', 'asset_id', 'job_id'],
		['studio_open', 'tab', 'settings', 'version'],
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

test('studio_open reflects every studio of the site', () => {
	const studios = contract.studioUrls.pages.filter(({ generators }) => !generators)
	const reflected = tool('studio_open').reflects.map(({ page }) => page)
	for (const { id } of studios) assert.ok(reflected.includes(id), id)
})

test('a page is opened with a job only when GripForge can follow it', () => {
	const studios = tool('studio_open').examples.map(({ output }) => output)
	assert.ok(studios.some(({ job }) => job) && studios.some(({ job }) => !job))
	for (const { job, expires_at, warnings } of studios) {
		assert.equal(job === null, expires_at === null)
		assert.equal(
			job === null,
			warnings.some(({ code }) => code === 'page.login_required')
		)
	}
	assert.ok(!('job' in tool('generation_open').output.properties))
	for (const { output } of tool('generation_open').examples)
		assert.equal(output.warnings[0].code, 'page.login_required')
})

const fix = (code) => {
	const known = contract.errors.find((error) => error.code === code)
	assert.ok(known, code)
	return known.how_to_fix
}

test('nothing tells the agent to do again what may have been charged or made', () => {
	// What the server says once the action may have taken place.
	for (const code of ['tool.outcome_unknown', 'service.no_answer', 'tool.unavailable'])
		assert.match(fix(code).en, /job_list.*idempotency_key/s, code)
	for (const code of [
		'job.failed',
		'job.lost',
		'job.invalid_output',
		'asset.conversion_failed',
		'asset.analysis_failed',
		'asset.conversion_no_author',
		'asset.conversion_unavailable'
	]) {
		assert.match(fix(code).en, /^Do not /, code)
		assert.match(fix(code).fr, /^Ne pas /, code)
	}
	for (const { code, how_to_fix } of contract.errors)
		if (/nothing was charged/i.test(how_to_fix.en)) assert.fail(code)
})

test('a lost job is read again, and an unknown upload is looked for, before anything is sent again', () => {
	for (const language of ['en', 'fr']) {
		const lost = fix('job.lost')[language]
		assert.match(lost, /max_cost.*job_get.*asset_search/s)
		const upload = fix('upload.not_found')[language]
		assert.match(upload, /job_list.*asset_search.*upload_start/s)
	}
	assert.match(fix('upload.not_found').en, /^Do not /)
	assert.match(fix('upload.not_found').fr, /^Ne pas /)
})

test('a file that cannot become a HUD or a visual effect has its error code', () => {
	for (const code of ['asset.hud_image', 'asset.vfx_invalid']) {
		assert.match(fix(code).en, /^Nothing was made/)
		assert.ok(tool('upload_finish').errors.includes(code), code)
	}
})

test('a tool that starts a job shows all of it, with the call that follows it', () => {
	const fields = Object.keys(tool('job_get').output.properties.job.properties).sort()
	for (const name of ['generation_start', 'upload_finish', 'asset_upload'])
		for (const { id, output } of tool(name).examples) {
			assert.deepEqual(Object.keys(output.job).sort(), fields, `${name}, ${id}`)
			assert.equal(output.job.next.tool, 'job_get')
			assert.ok(output.job.poll_after_s > 0)
		}
})

test('a tool that starts a job has the fields of job_get, and leaves it to describe a result and an error', () => {
	const read = tool('job_get').output.properties.job
	for (const name of ['generation_start', 'upload_finish', 'asset_upload']) {
		const started = tool(name).output.properties.job
		const { result, error } = started.properties
		assert.deepEqual({ ...read.properties, result, error }, started.properties, name)
		assert.deepEqual(started.required, read.required, name)
		for (const field of [result, error]) {
			assert.deepEqual(field.type, ['object', 'null'], name)
			assert.match(field.description, /job_get/, name)
		}
	}
})

test('what pays first is changed at the request of the user only, and says so everywhere', () => {
	const { description, cost, annotations, input } = tool('account_update')
	const rule = /only when the user explicitly asks.*never to work around an empty allowance/i
	assert.match(description.en, rule)
	assert.match(contract.instructions, rule)
	assert.equal(cost, 'free')
	assert.ok(annotations.idempotentHint)
	const read = tool('account_get').planned.output.properties.credits.properties.spend_first
	assert.deepEqual(input.properties.spend_first.enum, read.enum)
})

test('what pays is planned: not in what is served, and shown by examples', () => {
	const credits = tool('account_get').output.properties.credits.properties
	assert.ok(!('spend_first' in credits) && !('units' in credits))
	assert.ok(!('payment' in tool('generation_quote').output.properties.quote.properties))
	const sources = tool('generation_quote').planned.examples.map(
		({ output }) => output.quote.payment.source
	)
	assert.deepEqual(sources.sort(), ['credits', 'pack', 'subscription'])
})

test('a subscriber sees a percentage, never a number of credits', () => {
	const planned = (name) => tool(name).planned.examples.map(({ output }) => output)
	const accounts = planned('account_get').map(({ credits }) => credits)
	const quotes = planned('generation_quote').map(({ quote }) => quote)
	const subscribers = [...accounts, ...quotes].filter(({ mode }) => mode === 'subscriber')
	assert.equal(subscribers.length, 2)
	for (const { usage_percent, balance, cost, lines, balance_after } of subscribers) {
		assert.equal(typeof usage_percent, 'number')
		for (const credits of [balance, cost, lines, balance_after])
			assert.equal(credits ?? null, null)
	}
	assert.ok(accounts.some(({ mode }) => mode === 'credits'))
})

test('every tool that takes arguments, even none, says when they are wrong', () => {
	for (const { name, errors } of tools) assert.ok(errors.includes('validation.failed'), name)
})

test('a failed job is shown with its code and what to do', () => {
	const failed = tool('job_get').examples.filter(({ output }) => output.job.status === 'failed')
	assert.deepEqual(
		failed.map(({ output }) => output.job.kind),
		['generation', 'import']
	)
	for (const { output } of failed) {
		fix(output.job.error.code)
		assert.equal(output.job.next, null)
	}
})

test('a tool that writes, spends or publishes says when its result is not known', () => {
	for (const { name, access, runs, errors } of tools) {
		assert.ok(errors.includes('http.forbidden'), name)
		assert.equal(
			errors.includes('tool.outcome_unknown'),
			access.scope !== 'read' && name !== 'studio_open',
			`${name}, ${runs}`
		)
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
