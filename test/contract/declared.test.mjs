// What this repository declares, tool by tool: the rules themselves are tested elsewhere.
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createValidator, loadContract, problemsOf, toolListEntry } from '@gripforgeai/mcp-contract'
import { CONTRACT } from '#support/contract.mjs'
import { fillPlaceholders } from '#support/fake-backend/examples.mjs'

const contract = loadContract(CONTRACT)
const { tools } = contract
const tool = (searched) => tools.find(({ name }) => name === searched)
const namesWhere = (condition) =>
	tools
		.filter(condition)
		.map(({ name }) => name)
		.sort()

const LOCAL = ['asset_download', 'asset_upload', 'media_upload']
const HOSTED = {
	space: ['account_get', 'account_update', 'member_delete', 'member_list', 'member_save'],
	assets: [
		'asset_add',
		'asset_delete',
		'asset_get',
		'asset_publish',
		'asset_search',
		'asset_update',
		'clip_add',
		'clip_extract',
		'element_list',
		'material_extract',
		'material_update',
		'pack_save',
		'project_delete',
		'project_list',
		'project_save',
		'upload_finish',
		'upload_start'
	],
	create: ['generation_open', 'generation_start', 'generator_get', 'generator_list'],
	studios: ['studio_open'],
	jobs: ['job_get', 'job_list'],
	game: ['game_list', 'game_plan', 'game_publish', 'game_save'],
	docs: ['doc_get', 'doc_search']
}

test('the tools are declared in their category, and every one but those of a game on GripForge is served', () => {
	for (const [id, names] of Object.entries(HOSTED))
		assert.deepEqual(
			namesWhere(({ category, runs }) => category === id && runs === 'hosted'),
			names
		)
	assert.deepEqual(
		namesWhere(({ category, runs }) => category === 'assets' && runs === 'local'),
		LOCAL
	)
	const sdk = ['sdk_download', 'sdk_list', 'sdk_run']
	assert.deepEqual(
		namesWhere(({ category, runs }) => category === 'game' && runs === 'local'),
		['game_sync', ...sdk]
	)
	// They never call the server, so no key is needed: only a local tool may say so.
	assert.deepEqual(
		namesWhere(({ access }) => access.scope === 'none'),
		sdk
	)
	assert.equal(tools.length, Object.values(HOSTED).flat().length + LOCAL.length + sdk.length + 1)
	// Each one has its code and its tests on the hosted server, or in the local program. No server keeps, plans nor
	// publishes a game yet.
	assert.deepEqual(
		namesWhere(({ availability }) => availability !== 'stable'),
		['game_list', 'game_plan', 'game_publish', 'game_save', 'game_sync']
	)
})

test('three doors are always loaded: assets, generators and documentation', () => {
	assert.deepEqual(
		namesWhere(({ always_load }) => always_load),
		['asset_search', 'doc_get', 'generator_list']
	)
})

test('a key needs more than reading only for what writes, publishes, spends or deletes', () => {
	const withScope = (scope) => namesWhere(({ access }) => access.scope === scope)
	assert.deepEqual(withScope('spend'), [
		'account_update',
		'game_plan',
		'game_publish',
		'generation_start'
	])
	assert.deepEqual(withScope('publish'), ['asset_publish'])
	assert.deepEqual(withScope('delete'), ['asset_delete', 'project_delete'])
	// The team has its own scope, even to read it: it gives the addresses of other people.
	assert.deepEqual(withScope('team'), ['member_delete', 'member_list', 'member_save'])
	assert.deepEqual(withScope('write'), [
		'asset_add',
		'asset_update',
		'asset_upload',
		'clip_add',
		'clip_extract',
		'game_save',
		'material_extract',
		'material_update',
		'media_upload',
		'pack_save',
		'project_save',
		'studio_open',
		'upload_finish',
		'upload_start'
	])
	// Both only read the account: one writes on the computer, the other gives an address.
	assert.deepEqual(withScope('project_read'), ['game_sync'])
	const readers = ['asset_download', 'generation_open']
	assert.deepEqual(
		withScope('read'),
		namesWhere(
			({ name, access, annotations }) =>
				(annotations.readOnlyHint && !['team', 'none'].includes(access.scope)) ||
				readers.includes(name)
		)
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

/** What an import takes beyond one file: each has an example in both tools. */
const IMPORT_WAYS = [
	'files',
	'normal_format',
	'uses',
	'analyze',
	'analysis_id',
	'origin',
	'licenses'
]

test('every way to call a tool that is described with conditions has an example', () => {
	const inputs = (name) => tool(name).examples.map(({ input }) => Object.keys(input))
	const shows = (name, argument) => inputs(name).some((keys) => keys.includes(argument))
	for (const [name, ...ways] of [
		['asset_search', 'scope', 'proposals'],
		['asset_get', 'asset_id', 'community_id', 'roles', 'textures'],
		['asset_update', 'name', 'keep', 'kind', 'notes', 'licenses'],
		['asset_delete', 'version', 'keep_last', 'before', 'confirm'],
		['clip_extract', 'name', 'version'],
		['material_extract', 'map', 'name', 'version'],
		['clip_add', 'clips', 'same_name', 'from_version', 'version', 'notes'],
		['material_update', 'maps', 'replace', 'repeat', 'turn', 'from_version', 'notes'],
		['upload_start', 'file_name', 'upload_id'],
		['upload_finish', 'asset_id', 'category', ...IMPORT_WAYS],
		['asset_upload', 'asset_id', 'category', ...IMPORT_WAYS],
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
	for (const { id, input } of tool('generation_start').examples)
		if (STARTS_FROM_ASSET[input.generator])
			assert.match(JSON.stringify(input.params), /"\$fixture\./, id)
})

test('what a tool refuses to do has its error code', () => {
	assert.ok(tool('asset_publish').errors.includes('asset.license_conflict'))
	assert.ok(tool('generation_start').errors.includes('generation.category_unavailable'))
})

test('a storage over its limit also stops a change of an asset or a game, and the download addresses of an asset', () => {
	assert.deepEqual(
		namesWhere(({ errors }) => errors.includes('disk_usage.over')),
		[
			'asset_add',
			'asset_download',
			'asset_get',
			'asset_update',
			'asset_upload',
			'clip_add',
			'clip_extract',
			'game_publish',
			'game_save',
			'generation_start',
			'material_extract',
			'material_update',
			'media_upload',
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
		'job.stopped',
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
		assert.match(
			lost,
			/(?:announced and confirmed|annoncé et confirmé).*job_get.*asset_search/s
		)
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

test('a file that has not the shape of a sky says which shapes do, and where a plain texture goes', () => {
	assert.deepEqual(
		namesWhere(({ errors }) => errors.includes('asset.sky_shape')),
		['asset_upload', 'upload_finish']
	)
	const { en, fr } = fix('asset.sky_shape')
	assert.match(en, /^Nothing was made.*2:1.*six faces.*new upload.*category: texture/s)
	assert.match(fr, /^Rien n'a été créé.*2:1.*six faces.*nouvel envoi.*category : texture/s)
})

test('when what pays has changed, nothing was charged and the same key starts again without the old agreement', () => {
	assert.deepEqual(
		namesWhere(({ errors }) => errors.includes('credits.payment_changed')),
		['game_plan', 'game_publish', 'generation_start']
	)
	const { en, fr } = fix('credits.payment_changed')
	assert.match(en, /^Nothing was started nor charged.*same idempotency_key.*without confirm/s)
	assert.match(fr, /^Rien n'a été lancé ni débité.*même idempotency_key.*sans confirm/s)
	assert.match(en, /only once they agree/)
	assert.match(fr, /seulement après son accord/)
})

test('a tool that starts a job shows all of it, with the call that follows it', () => {
	// The date is the only field that an example may leave out: no server gives it yet.
	const fields = Object.keys(tool('job_get').output.properties.job.properties)
		.filter((name) => name !== 'created_at')
		.sort()
	for (const name of ['generation_start', 'upload_finish', 'asset_upload'])
		for (const { id, output } of tool(name).examples) {
			// A cost to confirm: nothing was started, there is no job to show.
			if (output.job === null) continue
			assert.deepEqual(Object.keys(output.job).sort(), fields, `${name}, ${id}`)
			assert.equal(output.job.next.tool, 'job_get')
			assert.ok(output.job.poll_after_s > 0)
		}
})

const DESCRIBED = () =>
	JSON.stringify([tools, contract.errors, contract.shapes, contract.instructions])

test('there is no quote: no tool prices a start beforehand, and none takes a highest cost', () => {
	assert.equal(tool('generation_quote'), undefined)
	assert.ok(!Object.keys(contract.shapes).some((name) => name.startsWith('quote')))
	assert.ok(!contract.errors.some(({ code }) => code === 'cost.over_max'))
	assert.doesNotMatch(DESCRIBED(), /max_cost|quot(?:e|ed|ing)\b|\bdevis\b|chiffr/i)
	const start = tool('generation_start')
	assert.equal(start.cost, 'confirmed')
	assert.deepEqual(start.input.required, ['generator', 'params', 'idempotency_key'])
	assert.equal(start.input.properties.confirm.type, 'string')
	// The only tools that spend: the other one of this scope changes a setting.
	assert.deepEqual(
		namesWhere(({ cost }) => cost !== 'free'),
		['game_plan', 'game_publish', 'generation_start']
	)
})

test('generation_start starts at once, or announces a cost and starts nothing: never both', () => {
	const { examples, output } = tool('generation_start')
	assert.deepEqual(output.required, ['job', 'confirmation', 'warnings'])
	const started = examples.filter(({ output: { job } }) => job !== null)
	const announced = examples.filter(({ output: { confirmation } }) => confirmation !== null)
	assert.equal(started.length + announced.length, examples.length)
	assert.ok(started.length > 0 && announced.length > 0)
	for (const { id, input, output: answer } of examples) {
		assert.equal(answer.job === null, answer.confirmation !== null, id)
		// A cost is never announced to a call that already carries the yes of the user.
		if (answer.confirmation) assert.ok(!('confirm' in input), id)
	}
})

test('the schema of a start refuses a job with a cost to confirm, and neither of them', () => {
	const { output, examples } = tool('generation_start')
	const whole = createValidator().compile(output)
	// What a client holds the answer against: the same rule, with the short forms of the list.
	const listed = createValidator().compile(toolListEntry(tool('generation_start')).outputSchema)
	const filled = examples.map((example) => fillPlaceholders(example.output, output))
	const started = filled.find(({ job }) => job)
	const announced = filled.find(({ confirmation }) => confirmation)
	for (const validate of [whole, listed]) {
		for (const answer of filled) assert.deepEqual(problemsOf(validate, answer), [])
		assert.notDeepEqual(
			problemsOf(validate, { ...started, confirmation: announced.confirmation }),
			[]
		)
		assert.notDeepEqual(problemsOf(validate, { ...started, job: null }), [])
	}
})

test('a confirm that is unknown, more than one hour old or given with other arguments is never a yes', () => {
	const readme = readFileSync(join(CONTRACT, 'tools', 'create', 'README.md'), 'utf8')
	assert.match(
		readme,
		/does not know, that is more than one hour old,[^.]*another `generator` or other `params`, is never a yes\. Nothing\s+starts, and the answer is a new `confirmation`/
	)
	assert.match(
		readme,
		/vieux de plus d'une heure,[^.]*il n'est jamais\s+un oui\. Rien n'est lancé, et la réponse est une nouvelle `confirmation`/
	)
})

test('within the weekly usage of a subscription, or for nothing, a start asks nothing', () => {
	const { examples } = tool('generation_start')
	const direct = examples.filter(({ input, output }) => output.job && !('confirm' in input))
	assert.deepEqual(direct.map(({ given }) => given).sort(), ['minimal', 'subscriber'])
	for (const { id, given, output } of direct) {
		// A subscriber never reads a number of credits for the weekly usage.
		assert.equal(output.job.cost, given === 'subscriber' ? null : 0, id)
		assert.equal(output.confirmation, null, id)
	}
})

test('credits or an included creation are announced, then confirmed by a second call', () => {
	const { examples } = tool('generation_start')
	const announced = examples
		.map(({ output }) => output.confirmation)
		.filter((confirmation) => confirmation !== null)
	assert.deepEqual([...new Set(announced.map(({ pays }) => pays))].sort(), [
		'credits',
		'included'
	])
	for (const { pays, credits, units, out_of_pack, confirm } of announced) {
		assert.equal(confirm, '$any')
		if (pays === 'credits') {
			assert.ok(credits > 0 && units === null)
			continue
		}
		// "1 model, 5 of 5 left": what it takes, what is left, out of how many.
		assert.equal(credits, null)
		assert.deepEqual(Object.keys(units), ['kind', 'count', 'left', 'total'])
		assert.ok(units.count <= units.left && units.left <= units.total)
		assert.deepEqual(out_of_pack, [])
	}
	assert.ok(
		announced.some(({ pays, out_of_pack }) => pays === 'credits' && out_of_pack.length > 0)
	)
	// The second call is the first one, with the value given by the announcement, and the same key.
	const confirmed = examples.filter(({ input }) => 'confirm' in input)
	assert.equal(confirmed.length, 1)
	for (const { input, output } of confirmed) {
		const { confirm, ...first } = input
		assert.match(confirm, /^\$fixture\./)
		const before = examples.find(
			(example) => JSON.stringify(example.input) === JSON.stringify(first)
		)
		assert.equal(before?.output.confirmation.credits, output.job.cost)
	}
	const { confirm } = tool('generation_start').input.properties
	assert.match(confirm.description, /clear yes of the user.*One yes covers one start/)
	assert.match(confirm['x-fr'], /oui clair de l'utilisateur.*Un oui vaut un lancement/)
})

test('account_get says what pays, the weekly usage as a percentage, and what is left out of how many', () => {
	const { output, examples, description } = tool('account_get')
	const { required, properties } = output.properties.credits
	for (const name of ['pays', 'spend_first', 'usage_percent', 'alert_percent', 'units'])
		assert.ok(required.includes(name) && properties[name], name)
	assert.deepEqual(properties.pays.enum, [...properties.spend_first.enum, null])
	assert.deepEqual(properties.units.items.required, ['kind', 'left', 'total', 'month_left'])
	assert.match(description.en, /in percent.*X of Y.*what pays first/)
	assert.match(description.fr, /en pourcentage.*X sur Y.*ce qui paie d'abord/)
	const accounts = examples.map(({ output: { credits } }) => credits)
	assert.deepEqual([...new Set(accounts.map(({ pays }) => pays))].sort(), [
		'credits',
		'included',
		'quota'
	])
	for (const { mode, pays, usage_percent, week_ends_at, units } of accounts) {
		assert.equal(typeof usage_percent === 'number', mode === 'subscriber')
		assert.equal(week_ends_at === null, mode !== 'subscriber')
		if (pays === 'included') assert.ok(units.some(({ left }) => left > 0))
		for (const { left, total, month_left } of units)
			assert.ok(month_left <= left && left <= total)
	}
	assert.ok(accounts.some(({ units }) => units.length > 0))
})

test('the weekly limit that comes near is told as a percentage, from a threshold that can be set', () => {
	const near = fix('credits.quota_near')
	assert.match(near.en, /^Nothing is blocked\..*\{percent\} %.*never as a number of credits/)
	assert.match(near.fr, /^Rien n'est bloqué\..*\{percent\} %.*jamais en nombre de crédits/)
	const { alert_percent } = tool('account_get').output.properties.credits.properties
	assert.match(alert_percent.description, /80 by default/)
	assert.deepEqual([alert_percent.minimum, alert_percent.maximum], [1, 100])
	const warned = tool('account_get').examples.filter(({ output }) => output.warnings.length > 0)
	assert.equal(warned.length, 1)
	for (const { output } of tool('account_get').examples) {
		const { usage_percent, alert_percent: threshold } = output.credits
		assert.equal(
			output.warnings.some(({ code }) => code === 'credits.quota_near'),
			usage_percent !== null && usage_percent >= threshold
		)
	}
	assert.deepEqual(tool('account_update').input.properties.alert_percent, {
		...alert_percent,
		description: tool('account_update').input.properties.alert_percent.description,
		'x-fr': tool('account_update').input.properties.alert_percent['x-fr']
	})
})

test('what pays first is changed at the request of the user only, with a key that may spend', () => {
	const { description, access, cost, annotations, input, output, examples } =
		tool('account_update')
	assert.match(
		description.en,
		/Only when the user explicitly asks; never to work around an empty reserve/
	)
	assert.match(
		description.fr,
		/Seulement quand l'utilisateur le demande explicitement ; jamais pour contourner/
	)
	assert.match(contract.instructions, /Change what pays first only when the user explicitly asks/)
	assert.deepEqual([access.scope, cost], ['spend', 'free'])
	assert.ok(annotations.idempotentHint && !annotations.readOnlyHint)
	assert.deepEqual(input.required, [])
	assert.equal(input.minProperties, 1)
	const read = tool('account_get').output.properties.credits.properties.spend_first
	assert.deepEqual(input.properties.spend_first.enum, read.enum)
	assert.deepEqual(output.properties.spend_first.enum, read.enum)
	const changed = examples.flatMap(({ input: given }) => Object.keys(given))
	assert.deepEqual(changed.sort(), ['alert_percent', 'spend_first'])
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
	for (const { name, access, annotations, runs, errors } of tools) {
		// Never calls the server.
		if (access.scope === 'none') continue
		assert.ok(errors.includes('http.forbidden'), name)
		// member_list only reads, with the scope of the team.
		const reads = access.scope === 'read' || annotations.readOnlyHint
		assert.equal(
			errors.includes('tool.outcome_unknown'),
			!reads && name !== 'studio_open',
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
	const { file_path, files: localFiles, ...shared } = upload.input.properties
	const { upload_id, files: sentFiles, ...expected } = finish.input.properties
	assert.ok(file_path && upload_id)
	assert.deepEqual(shared, expected)
	// The other files are named the same way: a path of the computer on one side, an upload on the other.
	const { file_path: local, ...localItem } = localFiles.items.properties
	const { upload_id: sent, ...sentItem } = sentFiles.items.properties
	assert.ok(local && sent)
	assert.deepEqual(localItem, sentItem)
	assert.deepEqual(
		{ ...localFiles, items: null },
		{ ...sentFiles, items: null, ...texts(localFiles) }
	)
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

test('asset_update changes the note of a version', () => {
	const { notes, notes_version } = tool('asset_update').input.properties
	assert.deepEqual(notes.type, ['string', 'null'])
	assert.equal(notes.maxLength, tool('upload_finish').input.properties.notes.maxLength)
	assert.equal(notes_version.type, 'integer')
})

test('an agent sets the licenses that the user chose, and needs the right to publish once the asset is published', () => {
	const { licenses } = tool('asset_update').input.properties
	assert.deepEqual([licenses.type, licenses.minItems, licenses.maxItems], ['array', 1, 10])
	assert.match(licenses.description, /chosen by the user.*published.*publish scope/)
	assert.match(licenses['x-fr'], /choisies par l'utilisateur.*publiée.*portée publish/)
	for (const name of ['upload_finish', 'asset_upload']) {
		const atImport = tool(name).input.properties.licenses
		assert.match(
			atImport.description,
			/^New asset only: license codes chosen by the user/,
			name
		)
		// The one given by default can be published: only the other one forbids it.
		assert.match(
			atImport.description,
			/gripforge-only, which can be published; private-only cannot/,
			name
		)
		assert.match(
			atImport['x-fr'],
			/gripforge-only, publiable ; private-only ne l'est pas/,
			name
		)
	}
	// Nothing says any more that a license is changed on the site only.
	const said = JSON.stringify([
		tool('asset_update').description,
		tool('asset_publish').description,
		...['private', 'invalid', 'conflict'].map((name) => fix(`asset.license_${name}`))
	])
	assert.doesNotMatch(
		said,
		/only they can|lui seul peut|unless changed on the site|Licenses, images/
	)
	// The description says that the user chooses the licenses; how to set them is in the recipe it sends to.
	assert.match(
		tool('asset_publish').description.en,
		/the user chooses its licenses.*clear yes.*mcp\/guides\/publish/
	)
	assert.match(
		tool('asset_publish').description.fr,
		/l'utilisateur choisit ses licences.*oui clair.*mcp\/guides\/publish/
	)
	assert.match(
		contract.guides.find(({ id }) => id === 'publish').steps[1].text.en,
		/the user chooses the codes.*`asset_update` sets them/
	)
	assert.match(fix('asset.license_invalid').en, /the message lists the codes/)
	for (const name of ['asset_update', 'upload_finish', 'asset_upload', 'asset_publish'])
		assert.ok(tool(name).errors.includes('asset.license_invalid'), name)
})

/** The texts of a schema, to compare two of them apart from their words. */
function texts({ description, 'x-fr': french }) {
	return { description, 'x-fr': french }
}

test('an import takes several files, says what each one is, and where they come from', () => {
	for (const [name, main] of [
		['upload_finish', 'upload_id'],
		['asset_upload', 'file_path']
	]) {
		const { files, normal_format, uses, origin, analysis_id } = tool(name).input.properties
		const item = files.items.properties
		assert.deepEqual(Object.keys(item), [main, 'path', 'as'], name)
		assert.deepEqual(item.as.enum, [
			...['color', 'normal', 'height', 'roughness', 'gloss', 'metallic', 'occlusion'],
			...['opacity', 'emissive', 'orm', 'px', 'nx', 'py', 'ny', 'pz', 'nz', 'blend']
		])
		// With the main file: the 20 files that an asset may receive at once.
		assert.equal(files.maxItems, 19, name)
		assert.deepEqual(normal_format.enum, ['opengl', 'directx'])
		assert.equal(uses.maxItems, 20)
		assert.deepEqual(Object.keys(origin.properties), [
			...['author', 'license', 'copyright', 'ai_made', 'ai_tool']
		])
		assert.deepEqual(origin.properties.ai_made.enum, ['yes', 'no', 'unknown'])
		for (const field of [origin, analysis_id, tool(name).input.properties.licenses])
			assert.match(field.description, /^New asset only/, name)
		// Nothing sends the user to the Import page any more, and one map alone stays a gesture of the studio.
		const { en, fr } = tool(name).description
		assert.doesNotMatch(`${en} ${fr}`, /Import page|page Importer|One file per call/, name)
		assert.match(en, /does not become the current one/, name)
		assert.match(fr, /ne devient pas la courante/, name)
	}
	assert.match(tool('upload_finish').description.en, /To replace one map only: studio_open/)
})

test('an analysis makes no asset: it is a job that gives advice, and has its own refusal', () => {
	for (const name of ['upload_finish', 'asset_upload']) {
		const { analyze } = tool(name).input.properties
		assert.equal(analyze.type, 'boolean')
		assert.match(
			analyze.description,
			/No asset is made.*result\.values.*call again without it/s
		)
		const shown = tool(name).examples.find(({ input }) => input.analyze)
		// What each file is may be left to the analysis: that is what it is for.
		assert.ok(
			shown.input.files.every((file) => !('as' in file)),
			name
		)
		assert.equal(shown.output.job.kind, 'import')
		assert.ok(tool(name).errors.includes('asset.analysis_unavailable'), name)
	}
	assert.match(
		fix('asset.analysis_unavailable').en,
		/^Nothing was made.*call again without analyze/s
	)
	assert.match(fix('asset.analysis_unavailable').fr, /^Rien n'a été créé.*rappeler sans analyze/s)
	const { values } = contract.shapes['job/job'].properties.result.anyOf[0].properties
	assert.match(values.description, /made or found.*analysis/)
	assert.match(values['x-fr'], /fait ou trouvé.*analyse/)
})

test('upload_start goes on with an upload: its id alone, and only the parts that are missing', () => {
	const { input, output, examples, errors, description } = tool('upload_start')
	assert.deepEqual(input.required, [])
	assert.match(input.properties.upload_id.description, /alone: no other argument/)
	assert.ok(!('minItems' in output.properties.parts))
	const resumed = examples.find(({ input: given }) => 'upload_id' in given)
	assert.deepEqual(Object.keys(resumed.input), ['upload_id'])
	assert.equal(resumed.output.upload_id, resumed.input.upload_id)
	assert.deepEqual(
		resumed.output.parts.map(({ number }) => number),
		[2, 3]
	)
	for (const code of ['upload.not_found', 'upload.not_pending'])
		assert.ok(errors.includes(code), code)
	assert.match(description.en, /upload_id alone returns the missing parts.*24 hours/)
	assert.match(description.fr, /upload_id seul rend les parties manquantes.*24 heures/)
})

const DELETE_CODES = [
	'asset.version_current',
	'asset.version_published',
	'asset.version_in_use',
	'asset.version_processing',
	'asset.original_not_found',
	'asset.original_busy',
	'asset.original_only_file',
	'asset.delete_changed'
]

const usedByOf = (name) => tool(name).output.properties.versions.items.properties.used_by.items

test('asset_delete deletes in two steps: a preview, then the confirm that this preview gave', () => {
	const { access, annotations, input, output, examples, description } = tool('asset_delete')
	assert.equal(access.scope, 'delete')
	assert.deepEqual(
		[annotations.readOnlyHint, annotations.destructiveHint, annotations.idempotentHint],
		[false, true, false]
	)
	assert.deepEqual(input.required, ['asset_id', 'target'])
	assert.deepEqual(input.properties.confirm.type, 'string')
	assert.match(input.properties.confirm.description, /^Left out: a preview/)
	for (const text of [description.en, description.fr])
		assert.match(text, /a clear yes from the user|un oui clair de l'utilisateur/)
	assert.match(description.en, /without confirm, nothing is deleted/)
	assert.match(description.fr, /sans confirm, rien n'est supprimé/)
	assert.deepEqual(output.required, [
		...['deleted', 'removed', 'kept', 'lost', 'freed_bytes', 'confirm', 'url', 'warnings']
	])
	const previews = examples.filter(({ input: given }) => !('confirm' in given))
	const done = examples.filter(({ input: given }) => 'confirm' in given)
	assert.ok(previews.length > 0 && done.length > 0)
	// A preview never deletes, and what deletes gives no confirm to use again.
	for (const { id, output: shown } of previews) assert.equal(shown.deleted, false, id)
	for (const { id, output: shown } of done)
		assert.deepEqual([shown.deleted, shown.confirm], [true, null], id)
	// A version is named by its id, which is never used again, as well as by its number.
	const { removed, kept } = output.properties
	assert.ok(removed.items.required.includes('version_id'))
	assert.deepEqual(kept.items.properties.used_by.items, usedByOf('asset_get'))
	assert.match(kept.items.properties.reasons.description, /current, published, used, processing/)
})

test('asset_delete takes a version, the old versions or an original, and sends a whole asset to the site', () => {
	const { input, examples } = tool('asset_delete')
	assert.deepEqual(input.properties.target.enum, ['version', 'old_versions', 'original', 'asset'])
	assert.deepEqual([...new Set(examples.map(({ input: given }) => given.target))].sort(), [
		'asset',
		'old_versions',
		'original',
		'version'
	])
	for (const name of ['keep_last', 'before'])
		assert.match(input.properties[name].description, /Give either keep_last or before/)
	assert.match(input.properties.version.description, /Never with old_versions/)
	const [whole] = examples.filter(({ input: given }) => given.target === 'asset')
	assert.deepEqual(
		[whole.output.deleted, whole.output.removed, whole.output.confirm],
		[false, [], null]
	)
	assert.equal(whole.output.url, '$any')
	assert.deepEqual(
		whole.output.warnings.map(({ code }) => code),
		['asset.delete_on_site']
	)
	assert.match(fix('asset.delete_on_site').en, /^Nothing was deleted.*by the user only.*"url"/s)
	// No way round: nothing else of the contract deletes an asset. project_delete deletes a project, whose assets stay,
	// member_delete takes a member out of the space, and asset_update and game_save delete no more than an image of a page.
	assert.deepEqual(
		namesWhere(({ annotations }) => annotations.destructiveHint),
		['asset_delete', 'asset_update', 'game_save', 'member_delete', 'project_delete']
	)
})

test('a refused deletion says that nothing was deleted, and what to do', () => {
	const { errors } = tool('asset_delete')
	for (const code of DELETE_CODES) {
		assert.ok(errors.includes(code), code)
		assert.match(fix(code).en, /^Nothing was deleted/, code)
		assert.match(fix(code).fr, /^Rien n'a été supprimé/, code)
	}
	assert.match(fix('asset.delete_changed').en, /Call again without confirm.*new clear yes/s)
	// Deleting is what frees space: a storage over its limit never stops it.
	assert.ok(!errors.some((code) => code.startsWith('disk_usage.')))
	// Deleted version by version: after an answer that is lost, the agent reads again, and does not call again.
	assert.ok(errors.includes('tool.outcome_unknown'))
	assert.match(fix('tool.outcome_unknown').en, /deleted versions.*Do not call again.*asset_get/s)
})

test('a key may have a scope that this list does not know yet', () => {
	const { scopes } = tool('account_get').output.properties.key.properties
	assert.deepEqual(scopes.items, { type: 'string' })
	for (const text of [scopes.description, scopes['x-fr']])
		assert.match(
			text,
			/read, write, spend, publish, delete, team, project_read, project_write\./
		)
})

const EXTRACTS = ['clip_extract', 'material_extract']
const PUTS = ['clip_add', 'material_update']
const ELEMENTS = ['element_list', ...EXTRACTS, ...PUTS]

test('the elements of a 3D model have their own tools, one per gesture: read, take clips or a material out, put them in', () => {
	for (const name of ELEMENTS) {
		const { category, availability, runs, cost, annotations, reflects } = tool(name)
		assert.deepEqual(
			[category, availability, runs, cost],
			['assets', 'stable', 'hosted', 'free']
		)
		assert.equal(annotations.destructiveHint, false, name)
		assert.ok(
			reflects.some(({ page }) => page === 'studio-3d'),
			name
		)
	}
	const { objects } = contract.categories.find(({ id }) => id === 'assets')
	for (const object of ['element', 'clip', 'material']) assert.ok(objects.includes(object))
	const extract = contract.verbs.find(({ id }) => id === 'extract')
	assert.deepEqual([extract.readOnlyHint, extract.destructiveHint], [false, false])
	// One gesture per tool: no argument goes with only some of the cases of its tool.
	assert.deepEqual(
		namesWhere(({ name }) => /^element_(?!list)/.test(name)),
		[]
	)
	for (const name of [...EXTRACTS, ...PUTS]) {
		const { access, long, output, examples } = tool(name)
		assert.deepEqual([access.scope, long], ['write', 'job'], name)
		assert.deepEqual(output.required, ['job', 'warnings'], name)
		for (const { output: shown } of examples) assert.equal(shown.job.kind, 'import', name)
	}
})

test('element_list names what a version of a model holds: clips, skeleton, materials and maps, LOD, grip, face', () => {
	const { access, annotations, long, input, output, examples, description } = tool('element_list')
	assert.deepEqual([access.scope, annotations.readOnlyHint, long], ['read', true, 'none'])
	assert.deepEqual(input.required, ['asset_id'])
	assert.deepEqual(Object.keys(input.properties), ['asset_id', 'version'])
	assert.deepEqual(Object.keys(output.properties), [
		...['asset', 'clips', 'skeleton', 'materials', 'lods', 'grip', 'face_shapes', 'warnings']
	])
	assert.deepEqual(output.required, Object.keys(output.properties))
	assert.deepEqual(Object.keys(output.properties.clips.items.properties), [
		...['name', 'duration_s', 'loop', 'root_motion', 'kind']
	])
	// As on the site, a material is told by its rank: it may have no name, or the name of another one.
	const material = output.properties.materials.items
	assert.deepEqual(Object.keys(material.properties), ['index', 'name', 'maps'])
	assert.deepEqual(material.required, ['index', 'name', 'maps'])
	assert.deepEqual(material.properties.name.type, ['string', 'null'])
	assert.deepEqual(
		[material.properties.index.type, material.properties.index.minimum],
		['integer', 0]
	)
	assert.deepEqual(Object.keys(output.properties.lods.items.properties), ['level', 'triangles'])
	// It names every tool that takes an element out or puts one in.
	for (const name of [...EXTRACTS, ...PUTS]) assert.match(description.en, new RegExp(name))
	// A model without any of them is still an answer, not an error.
	const bare = examples.find(({ output: shown }) => shown.skeleton === null)
	assert.deepEqual([bare.output.clips, bare.output.grip, bare.output.face_shapes], [[], false, 0])
})

test('the bones follow the GripForge names, set at import whatever the source, and nothing translates them later', () => {
	const { skeleton } = tool('element_list').output.properties
	for (const text of [skeleton.description, skeleton['x-fr']]) {
		assert.match(text, /biped-gripforge-v1/)
		assert.match(text, /import/)
		assert.match(text, /custom/)
	}
	// Nothing says any more that a bone keeps the name of the file it came from.
	const said = JSON.stringify(ELEMENTS.map((name) => tool(name)))
	assert.doesNotMatch(said, /as the file names them|tels que le fichier les nomme/)
	const add = tool('clip_add')
	assert.match(add.description.en, /by name/)
	assert.match(add.description.fr, /par leur nom/)
})

test('clip_extract makes a new animation from clips, face included, and changes nothing in the model', () => {
	const { input, description } = tool('clip_extract')
	assert.deepEqual(input.required, ['asset_id', 'clips'])
	assert.deepEqual(Object.keys(input.properties), ['asset_id', 'version', 'clips', 'name'])
	assert.equal(input.properties.clips.minItems, 1)
	assert.match(description.en, /new animation asset/)
	assert.match(description.en, /face expressions/)
	assert.match(description.fr, /expressions du visage/)
	assert.match(description.en, /The model does not change/)
	assert.match(description.fr, /Le modèle ne change pas/)
	assert.match(description.en, /asset_download/)
})

const MAPS = ['color', 'normal', 'orm', 'occlusion', 'emissive']

test('a material without a name, or with the name of another one, is reached by its rank', () => {
	for (const name of ['material_extract', 'material_update']) {
		const { input, examples, errors } = tool(name)
		const { material, material_index: rank } = input.properties
		assert.equal(material.type, 'string', name)
		assert.deepEqual([rank.type, rank.minimum], ['integer', 0], name)
		assert.match(rank.description, /in place of material/, name)
		assert.match(rank['x-fr'], /à la place de material/, name)
		// One of the two, never both: each example gives exactly one, and one of them gives the rank.
		for (const { id, input: given } of examples)
			assert.equal('material' in given, !('material_index' in given), `${name} ${id}`)
		assert.ok(
			examples.some(({ input: given }) => 'material_index' in given),
			name
		)
		assert.ok(errors.includes('validation.failed'), name)
	}
	const readme = readFileSync(join(CONTRACT, 'tools', 'assets', 'README.md'), 'utf8')
	assert.match(readme, /a name that several materials have, answer `validation\.failed`/)
	assert.match(readme, /un nom que plusieurs matériaux portent, rendent `validation\.failed`/)
})

test('material_extract makes a new texture from a material, or from one map of it alone', () => {
	const { input, description, examples } = tool('material_extract')
	assert.deepEqual(input.required, ['asset_id'])
	assert.deepEqual(Object.keys(input.properties), [
		...['asset_id', 'version', 'material', 'material_index', 'map', 'name']
	])
	assert.deepEqual(input.properties.map.enum, MAPS)
	assert.match(description.en, /new texture asset/)
	assert.match(description.en, /The model does not change/)
	assert.match(description.fr, /Le modèle ne change pas/)
	assert.match(description.en, /asset_download/)
	assert.ok(examples.some(({ input: given }) => given.map === 'normal'))
})

test('clip_add puts the clips of an animation of the user on a model: a new version, never the current one', () => {
	const { input, description } = tool('clip_add')
	assert.deepEqual(input.required, ['asset_id', 'from_asset_id'])
	assert.deepEqual(Object.keys(input.properties), [
		...['asset_id', 'version', 'from_asset_id', 'from_version', 'clips', 'same_name', 'notes']
	])
	assert.match(description.en, /does not become the current one/)
	assert.match(description.fr, /ne devient pas la courante/)
	// A file of the computer first becomes an asset: nothing is sent to this tool. Its recipe says how.
	assert.match(description.en, /clips of an animation asset of the user.*mcp\/guides\/elements/)
	assert.match(
		contract.guides
			.find(({ id }) => id === 'elements')
			.steps.map(({ text }) => text.en)
			.join('\n'),
		/must be an asset of the user first: a file of the computer goes through `mcp\/guides\/import`, a community asset through `asset_add`/
	)
	assert.match(input.properties.version.description, /latest ready one/)
	// As on the site: a clip of the same name is replaced, or both are kept.
	assert.deepEqual(input.properties.same_name.enum, ['replace', 'keep_both'])
	// What the model cannot play stops nothing.
	assert.match(description.en, /Bones that the model lacks are left out/)
	assert.match(description.fr, /Les os absents du modèle sont laissés de côté/)
})

test('material_update puts a texture on a material as the site does: chosen maps, whole material, repeat and turn', () => {
	const { input, description } = tool('material_update')
	assert.deepEqual(input.required, ['asset_id', 'from_asset_id'])
	assert.deepEqual(Object.keys(input.properties), [
		...['asset_id', 'version', 'material', 'material_index', 'from_asset_id', 'from_version'],
		...['maps', 'replace', 'repeat', 'turn', 'notes']
	])
	const { maps, replace, repeat, turn, version } = input.properties
	// The images that a texture asset has: an occlusion alone is not one of them, it is in orm.
	assert.deepEqual(maps.items.enum, ['color', 'normal', 'orm', 'emissive'])
	assert.deepEqual([maps.minItems, maps.uniqueItems], [1, true])
	assert.equal(replace.type, 'boolean')
	assert.deepEqual([repeat.minimum, repeat.maximum], [0.1, 50])
	assert.deepEqual([turn.minimum, turn.maximum], [0, 360])
	assert.match(version.description, /latest ready one/)
	assert.match(description.en, /does not become the current one/)
	assert.match(description.fr, /ne devient pas la courante/)
	// One map alone can be replaced, and nothing has to be taken off afterwards.
	assert.match(description.en, /one map alone/)
	assert.match(description.fr, /une seule carte/)
	const shown = tool('material_update').examples.map(({ input: given }) => given)
	assert.ok(shown.some(({ maps: put }) => put?.length === 1))
	assert.ok(shown.some(({ replace: whole }) => whole === true))
})

test('an asset of the wrong kind, an element that is not there, a model that cannot play or a material without UV is refused with what to do', () => {
	const refusals = {
		element_list: [],
		clip_extract: ['asset.element_not_found'],
		material_extract: ['asset.element_not_found'],
		clip_add: ['asset.element_not_found', 'asset.not_rigged', 'asset.clips_incompatible'],
		material_update: ['asset.element_not_found', 'asset.material_no_uv']
	}
	for (const [name, codes] of Object.entries(refusals))
		for (const code of [...codes, 'asset.element_source', 'asset.version_not_ready']) {
			assert.ok(tool(name).errors.includes(code), `${name}, ${code}`)
			fix(code)
		}
	for (const name of [...EXTRACTS, ...PUTS])
		assert.ok(tool(name).errors.includes('disk_usage.over'), name)
	// Each code is only where it can happen.
	assert.deepEqual(
		namesWhere(({ errors }) => errors.includes('asset.not_rigged')),
		['clip_add']
	)
	assert.deepEqual(
		namesWhere(({ errors }) => errors.includes('asset.material_no_uv')),
		['material_update']
	)
	assert.match(fix('asset.element_not_found').en, /element_list/)
	assert.match(fix('asset.not_rigged').en, /model3d\.autorig/)
	// As on the site: refused only when no bone and no face shape fits.
	assert.match(fix('asset.clips_incompatible').en, /^Nothing was made: no bone and no face shape/)
	assert.match(
		fix('asset.clips_incompatible').fr,
		/^Rien n'a été créé : aucun os ni aucune forme/
	)
	// The asset read may be the wrong one too, not only the one that is put.
	const source = fix('asset.element_source')
	assert.match(source.en, /asset_id.*from_asset_id/s)
	assert.match(source.fr, /asset_id.*from_asset_id/s)
	assert.match(source.en, /256 MiB/)
	assert.match(source.fr, /256 Mio/)
	// A new asset takes the licenses of what it is made from: they may not go together.
	for (const name of EXTRACTS)
		for (const code of ['asset.license_conflict', 'asset.license_invalid']) {
			assert.ok(tool(name).errors.includes(code), `${name}, ${code}`)
			assert.match(fix(code).en, /clip_extract or material_extract/, code)
			assert.match(fix(code).fr, /clip_extract ou material_extract/, code)
		}
	for (const name of ELEMENTS) assert.ok(!tool(name).errors.includes('asset.pack_route'), name)
})

test('an empty confirm is no preview: it is refused before anything is read', () => {
	const { confirm } = tool('asset_delete').input.properties
	assert.equal(confirm.minLength, 1)
	assert.match(confirm.description, /An empty one is refused/)
	assert.match(confirm['x-fr'], /Vide : refusé/)
})

test('a publication is refused while the asset lacks a license of what it holds, and a needed license stays', () => {
	for (const name of ['asset_publish', 'asset_update'])
		assert.ok(tool(name).errors.includes('asset.license_source'), name)
	const { en, fr } = fix('asset.license_source')
	assert.match(
		en,
		/^Nothing changed.*the message names.*asset_update \(licenses\).*publish again/s
	)
	assert.match(fr, /^Rien n'a changé.*le message.*asset_update \(licenses\).*publier de nouveau/s)
	// The user chooses: an agent never adds a license by itself.
	assert.match(en, /if the user agrees/)
	assert.match(fr, /si l'utilisateur est d'accord/)
	// Adding that one leads nowhere: it forbids the publication itself.
	assert.match(en, /private-only is among them.*cannot be published with this content/)
	assert.match(fr, /private-only en fait partie.*ne peut pas être publié avec ce contenu/)
})

test('both ways to import show the same cases, whoever sends the bytes', () => {
	const cases = (name) =>
		tool(name)
			.examples.map(({ id }) => id)
			.sort()
	assert.deepEqual(cases('asset_upload'), cases('upload_finish'))
	for (const name of ['asset_upload', 'upload_finish']) {
		const shown = Object.fromEntries(tool(name).examples.map(({ id, input }) => [id, input]))
		assert.deepEqual(
			shown['sky-faces'].files.map(({ as }) => as),
			['nx', 'py', 'ny', 'pz', 'nz'],
			name
		)
		assert.deepEqual(
			shown['model-source'].files.map(({ as }) => as),
			['blend'],
			name
		)
	}
})

test('a job tells when it was asked for, and a generator what it is for: both may be absent until a server gives them', () => {
	const job = contract.shapes['job/job']
	assert.equal(job.properties.created_at.type, 'string')
	assert.match(job.properties.created_at.description, /ISO 8601, UTC/)
	assert.ok(!job.required.includes('created_at'))
	const generator = contract.shapes['generator/generator']
	assert.equal(generator.properties.use.type, 'string')
	assert.match(generator.properties.use.description, /^One sentence: what it is for/)
	assert.ok(!generator.required.includes('use'))
	for (const name of ['generator_list', 'generator_get'])
		assert.match(JSON.stringify(tool(name).output), /"use":/, name)
})

test('no code says that a version is not the current one: the versions of asset_get do', () => {
	assert.ok(!contract.errors.some(({ code }) => code === 'asset.version_not_current'))
	const { required } = tool('asset_get').output.properties.versions.items
	assert.ok(required.includes('is_current'))
})

test('clip_add tells the bones that the model lacks, by a warning that blocks nothing', () => {
	const { en, fr } = fix('asset.clips_bones_missing')
	assert.match(en, /^The clips were added.*\{count\}.*\{names\}/)
	assert.match(fr, /^Les clips ont été ajoutés.*\{count\}.*\{names\}/)
	assert.match(en, /Tell the user/)
	// It is advice in a result that succeeded, never a refusal of the tool.
	assert.ok(!tool('clip_add').errors.includes('asset.clips_bones_missing'))
	const readme = readFileSync(join(CONTRACT, 'tools/assets/README.md'), 'utf8').replace(
		/\s+/g,
		' '
	)
	assert.doesNotMatch(readme, /No server sends it yet|Aucun serveur ne l'envoie encore/)
	const { sections } = contract.guides.find(({ id }) => id === 'elements')
	const { text } = sections.find(({ text }) => text.en.includes('asset.clips_bones_missing'))
	assert.match(text.en, /`asset\.clips_bones_missing` names the bones/)
	assert.match(text.fr, /`asset\.clips_bones_missing` nomme les os/)
	// element_list gives a number of face shapes, not their names.
	assert.match(text.en, /`element_list` only says how many face shapes each one has, not which/)
	assert.match(
		text.fr,
		/`element_list` dit seulement combien de formes de visage chacun a, pas lesquelles/
	)
})

test('a job that the subscription pays shows neither a cost nor a charge', () => {
	const { output } = tool('generation_start').examples.find(({ id }) => id === 'usage-pays')
	assert.deepEqual([output.job.cost, output.job.charged], [null, null])
})

test('the yes to a cost is worth one hour, and the agent reads it where it sends it', () => {
	const { confirm } = tool('generation_start').input.properties
	assert.match(confirm.description, /one hour/)
	assert.match(confirm['x-fr'], /une heure/)
	const { en, fr } = contract.guides.find(({ id }) => id === 'generate').steps[4].text
	assert.match(en, /one hour/)
	assert.match(fr, /une heure/)
})

test('project_delete refuses a yes given to a preview that is no longer true', () => {
	const { errors, input } = tool('project_delete')
	assert.ok(errors.includes('asset.delete_changed'))
	assert.match(input.properties.confirm.description, /asset\.delete_changed/)
	assert.match(input.properties.confirm['x-fr'], /asset\.delete_changed/)
	const texts = JSON.stringify(contract.guides.find(({ id }) => id === 'packs'))
	assert.equal(texts.split('asset.delete_changed').length - 1, 2)
})

test('two examples that share a set of test data agree on what it holds', () => {
	const example = (name, id) => tool(name).examples.find((item) => item.id === id)
	// clip_extract takes walk and run from this model.
	assert.deepEqual(
		example('element_list', 'rigged-model').output.clips.map(({ name }) => name),
		['walk', 'run']
	)
	// The pack that pack_save reorders holds a model and a texture.
	assert.deepEqual(
		example('asset_get', 'pack').output.pack_items.map(({ category }) => category),
		['3d', 'texture']
	)
	// asset_search gives a thumbnail to this published texture: it is an image of its page.
	assert.ok('media' in example('asset_get', 'published-texture').output)
})

test('nothing says that gripforge-only keeps an asset private: private-only does, and the user chooses before publishing', () => {
	const PRIVATE = /private(?!-only)|privés?/
	for (const { file, text } of [
		...contract.errors.map(({ code, how_to_fix }) => ({ file: code, text: how_to_fix })),
		...contract.guides.flatMap(({ id, steps, sections = [] }) =>
			[...steps, ...sections].map(({ text }) => ({ file: id, text }))
		)
	])
		for (const said of [text.en, text.fr])
			for (const sentence of said.split(/[.:;](?:\s|$)/))
				if (sentence.includes('gripforge-only'))
					assert.doesNotMatch(sentence, PRIVATE, file)
	const readme = readFileSync(join(CONTRACT, 'tools/assets/README.md'), 'utf8').replace(
		/\s+/g,
		' '
	)
	assert.doesNotMatch(readme, /gripforge-only`[^.;]{0,20}(?:keeps|garde)/)
	for (const code of ['asset.pack_items_private', 'asset.license_private'])
		for (const language of ['en', 'fr']) {
			assert.match(fix(code)[language], /private-only/, code)
			assert.doesNotMatch(fix(code)[language], /gripforge-only/, code)
		}

	const { steps } = contract.guides.find(({ id }) => id === 'publish')
	const publish = steps.findIndex(({ call }) => call?.arguments.published === true)
	const choice = steps.findIndex(({ text }) => /which license/.test(text.en))
	assert.ok(choice >= 0 && choice < publish, 'the choice comes before the publication')
	for (const said of Object.values(steps[choice].text))
		for (const named of ['`gripforge-only`', '`private-only`'])
			assert.ok(said.includes(named), named)
	assert.match(steps[choice].text.en, /by default.*does not stop.*publication/s)
	assert.match(steps[choice].text.fr, /par défaut.*n'empêche pas.*publication/s)
	// At the import too: leaving the licenses out protects nothing.
	const { steps: imports } = contract.guides.find(({ id }) => id === 'import')
	assert.ok(
		imports.some(({ text }) => /`gripforge-only`: the asset can be published/.test(text.en))
	)
	assert.ok(
		imports.some(({ text }) => /`gripforge-only` : l'asset peut être publié/.test(text.fr))
	)
	assert.ok(
		imports.some(({ text }) => /`private-only`/.test(text.en) && /`private-only`/.test(text.fr))
	)
})

test('a studio job says when to read it, as every other job that runs', () => {
	for (const { id, output } of tool('studio_open').examples)
		if (output.job) assert.ok(output.job.poll_after_s > 0, id)
})

test('the images of a generation are read in its job, and keep is told with the tags it needs', () => {
	const { sections } = contract.guides.find(({ id }) => id === 'generate')
	const { text } = sections.find(({ id }) => id === 'a-3d-model-from-a-text')
	for (const said of Object.values(text)) {
		assert.match(said, /`result\.assets`/)
		assert.ok(said.indexOf('`result.assets`') < said.indexOf('`proposals: true`'))
		assert.match(said, /`keep`[^.]*`tags`/)
	}
})

test('an image of a page that is refused goes back to the page, never to an import', () => {
	const codes = [
		'upload.type_refused',
		'upload.too_large',
		'upload.not_found',
		'upload.not_pending',
		'upload.content_refused'
	]
	for (const code of codes) {
		// These codes are shared: a file to import keeps its way, an image of a page has its own.
		assert.ok(tool('media_upload').errors.includes(code), code)
		const { en, fr } = fix(code)
		if (code !== 'upload.not_pending') assert.match(en, /upload_start, or asset_upload/, code)
		assert.match(en, /For an image of an asset page.*media_upload/, code)
		assert.match(fr, /Pour une image de fiche.*media_upload/, code)
		assert.match(en, /upload_start with use: media/, code)
		assert.match(fr, /upload_start avec use : media/, code)
	}
	assert.match(fix('upload.type_refused').en, /import nothing.*PNG, JPEG or WebP/)
	assert.match(fix('upload.type_refused').fr, /ne rien importer.*PNG, JPEG ou WebP/)
})

test('every refusal a server can answer is declared by the tool that gives it', () => {
	const refusals = {
		// The image it puts on the page is checked and stored by the same call.
		asset_update: ['upload.content_refused', 'disk_usage.quota_exceeded'],
		// The copy is a new asset: the site may have closed what the first one was given.
		asset_add: [
			'asset.category_not_found',
			'asset.kind_category',
			'asset.license_invalid',
			'asset.license_conflict'
		],
		clip_add: ['asset.conversion_failed'],
		clip_extract: ['asset.category_not_found', 'asset.conversion_failed'],
		material_extract: [
			'asset.category_not_found',
			'asset.conversion_unavailable',
			'asset.conversion_failed'
		],
		material_update: ['asset.conversion_failed'],
		pack_save: ['asset.category_not_found']
	}
	for (const [name, codes] of Object.entries(refusals))
		for (const code of codes) assert.ok(tool(name).errors.includes(code), `${name}, ${code}`)
	// These codes were written for a file to import: without a file nor a choice, the way out is another one.
	const said = {
		'asset.category_not_found': ['asset_add', 'clip_extract', 'material_extract', 'pack_save'],
		'asset.kind_category': ['asset_add'],
		'asset.license_invalid': ['asset_add'],
		'asset.license_conflict': ['asset_add'],
		'asset.conversion_unavailable': ['material_extract'],
		'asset.conversion_failed': [
			'clip_add',
			'clip_extract',
			'material_extract',
			'material_update'
		]
	}
	for (const [code, names] of Object.entries(said))
		for (const [lang, nothing] of [
			['en', /nothing was made/],
			['fr', /rien n'a été créé/]
		]) {
			assert.match(fix(code)[lang], nothing, code)
			for (const name of names)
				assert.ok(fix(code)[lang].includes(name), `${code}, ${lang}, ${name}`)
		}
})

test('an item of a pack from another space is read with community_id alone', () => {
	const { sections } = contract.guides.find(({ id }) => id === 'export')
	const { text } = sections.find(({ id }) => id === 'a-pack')
	assert.match(text.en, /give its `community_id` alone, without `version`/)
	assert.match(text.fr, /donner son `community_id` seul, sans `version`/)
})
