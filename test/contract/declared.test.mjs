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

test('the tools are declared in their category, and every one is available', () => {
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
		['asset_get', 'asset_id', 'community_id', 'roles', 'textures'],
		['asset_update', 'name', 'keep', 'kind', 'notes'],
		['upload_finish', 'asset_id', 'category'],
		['asset_upload', 'asset_id', 'category'],
		['asset_download', 'asset_id', 'community_id', 'roles', 'textures'],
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

test('the examples of studio_open are what the hosted server answers, not the local package', () => {
	for (const { id, output } of tool('studio_open').examples) {
		assert.equal(output.opened, 'link', id)
		assert.ok(!output.warnings.some(({ code }) => code.startsWith('studio.')), id)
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

test('a version is shown with the id that a process takes, and what keeps it', () => {
	const { versions } = tool('asset_get').output.properties
	assert.ok(versions.items.required.includes('version_id'))
	const [own, published] = tool('asset_get').examples.map(({ output }) => output.versions[0])
	const ownOnly = ['size_bytes', 'used_by', 'original_removed', 'error']
	for (const name of ownOnly) {
		assert.ok(name in own, name)
		// The page of a published asset does not say it: a server that leaves it out keeps to the contract.
		assert.ok(!(name in published) && !versions.items.required.includes(name), name)
	}
	const { params } = tool('generation_start').input.properties
	assert.match(params.description, /versionId.*version_id of asset_get.*latest ready version/)
	assert.match(params['x-fr'], /versionId.*version_id d'asset_get.*dernière version prête/)
})

test('a file may be compressed, or a map, and a pack shows its content', () => {
	const { files, pack_items } = tool('asset_get').output.properties
	assert.ok('map' in files.items.properties)
	for (const name of ['asset_get', 'asset_download'])
		assert.deepEqual(tool(name).input.properties.textures.enum, ['normal', 'compressed'], name)
	// Both can be null: the asset of an item may have been deleted.
	for (const name of ['asset_id', 'community_id'])
		assert.deepEqual(pack_items.items.properties[name].type, ['string', 'null'])
	for (const state of ['preparing', 'unavailable', 'not_needed']) fix(`asset.compressed_${state}`)
	assert.match(fix('asset.compressed_preparing').en, /call again with the same arguments/)
	assert.match(fix('asset.compressed_unavailable').en, /Do not ask for it again at once/)
	for (const language of ['en', 'fr'])
		assert.match(fix('asset.pack_items_hidden')[language], /\{count\}/)
})

test('asset_update changes the note of a version, and never a license', () => {
	const { notes, notes_version, ...others } = tool('asset_update').input.properties
	assert.deepEqual(notes.type, ['string', 'null'])
	assert.equal(notes.maxLength, tool('upload_finish').input.properties.notes.maxLength)
	assert.equal(notes_version.type, 'integer')
	assert.ok(!('licenses' in others))
})

test('a key may have a scope that this list does not know yet', () => {
	const { scopes } = tool('account_get').output.properties.key.properties
	assert.deepEqual(scopes.items, { type: 'string' })
	for (const text of [scopes.description, scopes['x-fr']])
		assert.match(text, /read, write, spend, publish\./)
})
