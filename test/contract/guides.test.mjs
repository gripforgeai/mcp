// The recipes: what a file may hold, then the recipes that this repository declares. Nothing here asks a model: these
// tests say that a recipe calls what exists and waits for the user where it must, not that it is understood.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import {
	createManifest,
	docIdOf,
	GUIDES_DOC_ID,
	LIMITS,
	loadContract,
	needsYes,
	sectionIdOf,
	STEPS_SECTION,
	textsOfGuide
} from '@gripforgeai/mcp-contract'
import {
	CONTRACT,
	contractOf,
	findingsOf,
	guide,
	jobTool,
	naming,
	parameter,
	readTool,
	spendingTool,
	startTool
} from '#support/contract.mjs'
import { readManifest } from '#support/fake-backend/index.mjs'

const texts = (en) => ({ en, fr: `${en} (fr)` })
const step = (tool, given, changes = {}) => ({
	text: texts('Do it.'),
	call: { tool, arguments: given },
	...changes
})
/** Messages about the recipes of a small contract whose instructions name them. */
const messages = (guides, tools = [readTool()]) =>
	findingsOf({ tools, guides, files: naming(...guides) }).map(({ message }) => message)
const deleting = readTool({
	name: 'asset_delete',
	access: { scope: 'delete' },
	annotations: {
		readOnlyHint: false,
		destructiveHint: true,
		idempotentHint: true,
		openWorldHint: false
	}
})
const twoSteps = {
	...deleting,
	input: {
		...deleting.input,
		properties: { ...deleting.input.properties, confirm: parameter() }
	}
}

test('a recipe is loaded, and the manifest gives it the id that doc_get takes and the tools it calls', () => {
	const contract = contractOf({ guides: [guide()], files: naming(guide()) })
	assert.deepEqual(
		contract.guides.map(({ id, file }) => [id, file]),
		[['read', 'guides/read.guide.json']]
	)
	const { guides, guideIndex } = JSON.parse(JSON.stringify(createManifest(contract, '1.0.0')))
	assert.equal(guideIndex.doc_id, GUIDES_DOC_ID)
	// The id of a page is the one that the server gives to its file: docs/guides/<language>/read.md.
	assert.equal(GUIDES_DOC_ID, 'mcp/guides')
	assert.equal(guides[0].doc_id, 'mcp/guides/read')
	assert.equal(docIdOf('read'), 'mcp/guides/read')
	assert.deepEqual(guides[0].tools, ['asset_get'])
	assert.deepEqual(guides[0].named, [])
	for (const key of ['schema', '$schema', 'file']) assert.ok(!(key in guides[0]), key)
	assert.deepEqual(messages([guide()]), [])
})

test('a recipe is written in the file of its id, once, with a skill of its own', () => {
	const moved = findingsOf({ files: { 'guides/other.guide.json': guide(), ...naming(guide()) } })
	assert.deepEqual(
		moved.map(({ message }) => message),
		['must be guides/read.guide.json']
	)
	const twice = findingsOf({
		files: {
			'guides/read.guide.json': guide(),
			'guides/again.guide.json': guide({ id: 'again' }),
			...naming(guide(), guide({ id: 'again' }))
		}
	})
	assert.deepEqual(
		twice.map(({ message }) => message),
		['skill "gripforge-read" is written twice']
	)
	assert.deepEqual(messages([guide({ title: { en: 'Read' } })]), [
		"/title must have required property 'fr'"
	])
})

test('a call names a tool that exists, with arguments that its schema takes', () => {
	const calling = (tool, given) =>
		messages([guide({ steps: [step(tool, given), step('asset_get', { asset_id: 'a' })] })])
	assert.deepEqual(calling('asset_find', {}), ['step 1: "asset_find" is not a tool'])
	assert.deepEqual(calling('asset_get', {}), [
		"step 1, asset_get: / must have required property 'asset_id'"
	])
	assert.deepEqual(calling('asset_get', { asset_id: 'a', colour: 'red' }), [
		'step 1, asset_get: / must NOT have additional properties (colour)'
	])
	assert.deepEqual(calling('asset_get', { asset_id: '$any' }), [
		'step 1: "$any" is not a placeholder allowed here'
	])
	assert.deepEqual(calling('asset_get', { asset_id: '$fixture.asset' }), [])
})

test('the manifest tells the tools that the steps call from those that a text only names', () => {
	const written = readTool({
		name: 'asset_start',
		access: { scope: 'write' },
		annotations: {
			readOnlyHint: false,
			destructiveHint: false,
			idempotentHint: true,
			openWorldHint: false
		}
	})
	const recipe = guide({
		sections: [
			{
				id: 'after',
				title: texts('After'),
				text: texts('Then `asset_start` may rename it, and `asset_get` reads it again.')
			}
		]
	})
	const contract = contractOf({
		tools: [readTool(), written],
		guides: [recipe],
		files: naming(recipe)
	})
	const [{ tools, named }] = createManifest(contract, '1.0.0').guides
	assert.deepEqual(tools, ['asset_get'])
	assert.deepEqual(named, ['asset_start'])
})

test('a section has the name that the server gives it, from its English title, and no text holds a title', () => {
	assert.equal(sectionIdOf('A 3D model from a text'), 'a-3d-model-from-a-text')
	assert.equal(sectionIdOf('Skeleton, LOD: grip & façade'), 'skeleton-lod-grip-facade')
	assert.equal(sectionIdOf('Steps'), STEPS_SECTION)
	const section = (id, en, text = 'A table.') => ({
		id,
		title: { en, fr: 'Titre' },
		text: texts(text)
	})
	assert.deepEqual(messages([guide({ sections: [section('what-stays', 'What stays')] })]), [])
	assert.deepEqual(messages([guide({ sections: [section('site', 'What stays')] })]), [
		'section "site" must be "what-stays": the server names a section after its English title'
	])
	assert.deepEqual(
		messages([
			guide({ sections: [section('what-stays', 'What stays', 'One.\n\n## Two\n\nThree.')] })
		]),
		['section what-stays: no title inside a text: it would be a section of its own']
	)
})

test('a step that deletes, publishes, changes a team or changes what pays says that it waits for a yes', () => {
	for (const scope of ['delete', 'publish', 'team', 'spend']) {
		const tool = { ...deleting, access: { scope } }
		const steps = (changes) => [
			{ text: texts('Ask the user.') },
			step('asset_delete', { asset_id: 'a' }, changes)
		]
		assert.deepEqual(messages([guide({ steps: steps() })], [tool]), [
			'step 2: asset_delete acts for good, spends or decides for the user: the step must say needs_yes, after a step that asks the user'
		])
		assert.deepEqual(messages([guide({ steps: steps({ needs_yes: true }) })], [tool]), [])
	}
	assert.deepEqual(
		messages([
			guide({
				steps: [step('asset_get', { asset_id: 'a' }), step('asset_get', { asset_id: 'b' })]
			})
		]),
		[]
	)
	// Reading changes nothing, whatever the scope: the list of a team is read with the scope team.
	const reading = readTool({ access: { scope: 'team' } })
	assert.deepEqual(
		messages(
			[
				guide({
					steps: [{ text: texts('Ask.') }, step('asset_get', { asset_id: 'a' })]
				})
			],
			[reading]
		),
		[]
	)
})

test('a call that makes a version current or replaces a file waits for a yes, whatever the scope of its tool', () => {
	const input = {
		type: 'object',
		additionalProperties: false,
		required: ['asset_id'],
		properties: {
			asset_id: parameter(),
			current_version: parameter({ type: 'number' }),
			overwrite: parameter({ type: 'boolean' }),
			notes: parameter()
		}
	}
	const tool = { ...deleting, name: 'asset_start', access: { scope: 'write' }, input }
	const of = (given, changes) =>
		messages(
			[
				guide({
					steps: [{ text: texts('Ask the user.') }, step('asset_start', given, changes)]
				})
			],
			[tool]
		)
	const refused = [
		'step 2: asset_start acts for good, spends or decides for the user: the step must say needs_yes, after a step that asks the user'
	]
	assert.deepEqual(of({ asset_id: 'a', notes: 'Lighter roof' }), [])
	assert.deepEqual(of({ asset_id: 'a', overwrite: false }), [])
	assert.deepEqual(of({ asset_id: 'a', current_version: 3 }), refused)
	assert.deepEqual(of({ asset_id: 'a', overwrite: true }), refused)
	assert.deepEqual(of({ asset_id: 'a', current_version: 3 }, { needs_yes: true }), [])
})

test('the calls of a game and of an asset that decide for the user wait for a yes, and no other', () => {
	const { tools } = readManifest()
	const asks = (name, given) =>
		needsYes(
			tools.find((tool) => tool.name === name),
			given
		)
	const { command } = tools.find(({ name }) => name === 'game_save').input.properties
	assert.deepEqual(
		command.enum.filter((one) => asks('game_save', { command: one })),
		['trash', 'accept', 'roll_back', 'share', 'unshare']
	)
	const add = [{ upload_id: 'a' }, { media_id: 'b', caption: null }]
	const remove = [...add, { media_id: 'c', remove: true }]
	assert.equal(asks('game_save', { command: 'present', page: { media: add } }), false)
	assert.equal(asks('game_save', { command: 'present', page: { media: remove } }), true)
	assert.equal(asks('asset_update', { asset_id: 'a', media: add }), false)
	assert.equal(asks('asset_update', { asset_id: 'a', media: remove }), true)
	assert.equal(asks('asset_update', { asset_id: 'a', licenses: ['cc0'] }), true)
	// A new asset has no license yet: nothing is replaced.
	assert.equal(asks('upload_finish', { upload_id: 'a', licenses: ['cc0'] }), false)
	assert.equal(asks('project_save', { project_id: 'none', asset_ids: ['a'] }), true)
	assert.equal(asks('project_save', { project_id: 'b', asset_ids: ['a'] }), true)
	assert.equal(asks('project_save', { project_id: 'b', name: 'Castle' }), false)
	// The command does not check the arguments before: the server refuses them.
	for (const given of [{}, { page: null }, { page: { media: {} } }, { media: [null] }])
		for (const name of ['game_save', 'asset_update']) assert.equal(asks(name, given), false)
})

test('a tool in two steps announces first: the call with confirm comes after the same call without it', () => {
	const preview = step('asset_delete', { asset_id: 'a' })
	const confirmed = (changes) =>
		step('asset_delete', { asset_id: 'a', confirm: '$fixture.confirm' }, changes)
	const of = (...steps) => messages([guide({ steps })], [twoSteps])
	// The first call deletes nothing: it needs no yes.
	assert.deepEqual(of(preview, confirmed({ needs_yes: true })), [])
	assert.deepEqual(of(preview, confirmed()), [
		'step 2: asset_delete acts for good, spends or decides for the user: the step must say needs_yes, after a step that asks the user'
	])
	assert.deepEqual(of({ text: texts('Ask.') }, confirmed({ needs_yes: true })), [
		'step 2: asset_delete with confirm needs the same call without it in a step before'
	])
})

test('a start that costs is confirmed in a step that waits for a yes, after the call that announces the cost', () => {
	const start = (given, changes) => step('job_start', given, changes)
	const of = (...steps) => messages([guide({ steps })], [spendingTool(), jobTool(), startTool()])
	// While the weekly usage pays, the first call starts: nothing to ask.
	assert.deepEqual(of(start({ size: 1 }), { text: texts('Read the job.') }), [])
	assert.deepEqual(
		of(
			start({ size: 1 }),
			start({ size: 1, confirm: '$fixture.confirm' }, { needs_yes: true })
		),
		[]
	)
	assert.deepEqual(of(start({ size: 1 }), start({ size: 1, confirm: '$fixture.confirm' })), [
		'step 2: job_start acts for good, spends or decides for the user: the step must say needs_yes, after a step that asks the user'
	])
	assert.deepEqual(
		of(
			{ text: texts('Ask.') },
			start({ size: 1, confirm: '$fixture.confirm' }, { needs_yes: true })
		),
		['step 2: job_start with confirm needs the same call without it in a step before']
	)
})

test('a text names tools and recipes that exist, in both languages, and the code of an error is not a tool', () => {
	const saying = (en, fr = en) => messages([guide({ intro: { en, fr } })])
	assert.deepEqual(saying('Then call asset_find.'), ['intro: "asset_find" is not a tool'])
	assert.deepEqual(saying('The key needs project_read, and project_write.'), [])
	assert.deepEqual(saying('Change asset_find.rs only.'), [])
	assert.deepEqual(saying('Call asset_get.', 'Appeler.'), [
		'intro: "asset_get" is named in one language only'
	])
	assert.deepEqual(saying('See mcp/guides/other.'), ['intro: "mcp/guides/other" is not a recipe'])
	assert.deepEqual(saying('See mcp/guides/read.', 'Voir.'), [
		'intro: "mcp/guides/read" is named in one language only'
	])
	assert.deepEqual(
		saying(
			'Call asset_get with asset_id; asset.not_found says it is gone. See mcp/guides/read, listed by mcp/guides.'
		),
		[]
	)
})

test('no price in a recipe, in the list of the recipes or in the instructions', () => {
	const refused = ['intro: no price in a recipe: the server tells what a start costs']
	for (const en of ['It costs 10 credits.', 'About $5.', 'Soit 2,5 €.', 'Coûte 3 crédits.'])
		assert.deepEqual(messages([guide({ intro: { en, fr: en } })]), refused, en)
	for (const en of ['Say "N credits".', 'Say "1 model, 4 of 5 left".', 'Wait 15 minutes.'])
		assert.deepEqual(messages([guide({ intro: { en, fr: en } })]), [], en)
	const instructions = (text) =>
		findingsOf({ files: { 'instructions.en.md': text } }).map(({ message }) => message)
	assert.deepEqual(instructions('A model costs 40 credits.'), [
		'no price here: the server tells what a start costs'
	])
	assert.deepEqual(instructions('Tell the cost that the answer gives.'), [])
})

test('a recipe that nothing names would never be read, and a recipe that is named exists', () => {
	const of = (files, guides = [guide()], tools) =>
		findingsOf({ guides, tools, files }).map(({ message }) => message)
	assert.deepEqual(of({}), [
		'nothing sends an agent to "mcp/guides/read": name it in the instructions or in the description of a tool'
	])
	assert.deepEqual(of({ 'instructions.en.md': 'Recipe: mcp/guides/read.' }), [])
	const described = readTool({
		description: {
			en: 'Read. Recipe: mcp/guides/read.',
			fr: 'Lire. Recette : mcp/guides/read.'
		}
	})
	assert.deepEqual(of({}, [guide()], [described]), [])
	assert.deepEqual(of({ 'instructions.en.md': 'Recipes: mcp/guides/read, mcp/guides/write.' }), [
		'"mcp/guides/write" is not a recipe'
	])
	// The instructions are short: they give the beginning of the id once, then the names.
	const listed = (names) => ({
		'instructions.en.md': `Recipes (asset_get mcp/guides/<name>): ${names}. All: mcp/guides.`
	})
	assert.deepEqual(of(listed('read')), [])
	assert.deepEqual(of(listed('read, write')), ['"mcp/guides/write" is not a recipe'])
	assert.deepEqual(of(listed('write')), [
		'"mcp/guides/write" is not a recipe',
		'nothing sends an agent to "mcp/guides/read": name it in the instructions or in the description of a tool'
	])
})

test(`budget: ${LIMITS.guides} recipes at most`, () => {
	const letters = (index) => `x${String.fromCharCode(97 + index)}`
	const many = (count) =>
		Array.from({ length: count }, (_, i) =>
			guide({
				id: letters(i),
				skill: { name: `gripforge-${letters(i)}`, description: 'Read.' }
			})
		)
	assert.deepEqual(messages(many(LIMITS.guides)), [])
	assert.deepEqual(messages(many(LIMITS.guides + 1)), [
		`${LIMITS.guides + 1} recipes, ${LIMITS.guides} at most`
	])
})

// ---- The recipes of this repository.

const contract = loadContract(CONTRACT)
const { guides, instructions, tools } = contract
const recipe = (searched) => guides.find(({ id }) => id === searched)
const everyText = (item) => textsOfGuide(item).flatMap(([, { en, fr }]) => [en, fr])

test('the recipe of a game names no page of the SDK: another version may not have it', () => {
	const text = everyText(recipe('game')).join('\n')
	assert.doesNotMatch(text, /[\w-]{3,}\.(?:en\.)?md\b/)
	assert.match(text, /docs\//)
})

test('a game in another engine is said to come soon, before anything starts, with what can be done today', () => {
	const { skill, intro, steps, sections } = recipe('game')
	const { limits } = contract.guideIndex
	const section = sections.find(({ id }) => id === 'other-engines')
	for (const engine of ['Godot', 'Unreal', 'Unity']) {
		assert.match(skill.description, new RegExp(engine))
		for (const { en, fr } of [intro, steps[0].text, section.text, limits[1]]) {
			assert.match(en, new RegExp(`${engine}.*coming soon`), engine)
			assert.match(fr, new RegExp(`${engine}.*très prochainement`), engine)
		}
	}
	assert.match(
		section.text.en,
		/give no date.*Write no code for them.*gamekits.*mcp\/guides\/export.*GLB/s
	)
	assert.match(
		section.text.fr,
		/sans donner de date.*aucun code pour eux.*gamekits.*mcp\/guides\/export.*GLB/s
	)
})

test('one recipe per task asked for, each named in the instructions', () => {
	assert.deepEqual(guides.map(({ id }) => id).sort(), [
		'credits',
		'elements',
		'export',
		'game',
		'generate',
		'import',
		'packs',
		'place',
		'publish',
		'rig',
		'studio',
		'team',
		'versions'
	])
	const [, listed] = instructions.match(
		/\nRecipes \(doc_get mcp\/guides\/<name>\): ([^.]*)\. All: mcp\/guides\./
	)
	// The one of a game has its own line: a server that has not opened the games leaves that line out.
	assert.match(instructions, /^Games: mcp\/guides\/game\.$/m)
	assert.deepEqual([...listed.split(', '), 'game'].sort(), guides.map(({ id }) => id).sort())
	const { description } = tools.find(({ name }) => name === 'doc_get')
	assert.match(
		description.en,
		/A recipe per task of several steps: the doc_id mcp\/guides lists them/
	)
	assert.match(
		description.fr,
		/Une recette par tâche à plusieurs étapes : le doc_id mcp\/guides les liste/
	)
})

test('the instructions keep what an agent must know without reading a recipe', () => {
	assert.match(instructions, /By hand, by the user \(paint, bones, face\)/)
	assert.match(
		instructions,
		/does not become the current one\. Read it by its number, from the job\./
	)
	assert.match(instructions, /studio_open, if listed\. No job: look with asset_get\./)
	assert.match(
		instructions,
		/Errors carry how_to_fix: do it before any retry\. Warnings never block\./
	)
	// Room is kept for the next change: the ceiling is not the target.
	assert.ok([...instructions].length <= LIMITS.instructions - 10, [...instructions].length)
})

test('doc_get shows how to list the recipes and how to read the steps of one that exists', () => {
	const { examples } = tools.find(({ name }) => name === 'doc_get')
	const read = examples.map(({ input }) => input)
	assert.ok(read.some(({ doc_id }) => doc_id === GUIDES_DOC_ID))
	const steps = read.find(({ section }) => section === STEPS_SECTION)
	assert.ok(
		guides.some(({ id }) => docIdOf(id) === steps.doc_id),
		steps.doc_id
	)
})

/** The tools by which a task starts or acts, and the recipe that their description sends to. */
const RECIPE_OF = {
	account_get: 'credits',
	account_update: 'credits',
	asset_delete: 'versions',
	asset_download: 'export',
	asset_publish: 'publish',
	asset_update: 'versions',
	asset_upload: 'import',
	clip_add: 'elements',
	clip_extract: 'elements',
	element_list: 'elements',
	game_list: 'game',
	game_plan: 'game',
	game_publish: 'game',
	game_sync: 'game',
	generation_start: 'generate',
	generator_list: 'generate',
	material_extract: 'elements',
	material_update: 'elements',
	member_delete: 'team',
	member_list: 'team',
	member_save: 'team',
	pack_save: 'packs',
	project_delete: 'packs',
	project_list: 'packs',
	project_save: 'packs',
	sdk_list: 'game',
	upload_finish: 'import',
	upload_start: 'import'
}

test('a description sends to the recipe of its task, and stays short', () => {
	for (const [name, id] of Object.entries(RECIPE_OF)) {
		const { description } = tools.find((tool) => tool.name === name)
		assert.match(description.en, new RegExp(`Recipe: mcp/guides/${id}\\.$`), name)
		assert.match(description.fr, new RegExp(`Recette : mcp/guides/${id}\\.$`), name)
	}
	// The recipes that no description names are those that the instructions list: studio_open and job_get keep their
	// whole text, which says what a tab asks for.
	const named = [...new Set(Object.values(RECIPE_OF))]
	assert.deepEqual(
		guides
			.map(({ id }) => id)
			.filter((id) => !named.includes(id))
			.sort(),
		['place', 'rig', 'studio']
	)
	// A description that sends to a recipe leaves the detail to it. generator_list names every family: it stays whole.
	for (const name of Object.keys(RECIPE_OF)) {
		const { description } = tools.find((tool) => tool.name === name)
		const most = name === 'generator_list' ? 400 : 370
		assert.ok(description.en.length <= most, `${name}: ${description.en.length}`)
	}
})

test('the recipes of a skeleton and of a place are named where an agent looks for them', () => {
	const of = (name) => tools.find((tool) => tool.name === name).description
	assert.match(
		recipe('generate')
			.sections.map(({ text }) => text.en)
			.join('\n'),
		/mcp\/guides\/rig/
	)
	assert.match(
		recipe('studio')
			.sections.map(({ text }) => text.en)
			.join('\n'),
		/mcp\/guides\/place/
	)
	assert.match(of('job_get').en, /the place shown by the user/)
})

test('a generation asks for no quote: it starts, or announces a cost that the user accepts', () => {
	const { intro, steps } = recipe('generate')
	assert.match(intro.en, /There is no quote to ask for/)
	assert.match(intro.fr, /Il n'y a aucun devis à demander/)
	const starts = steps.filter(({ call }) => call?.tool === 'generation_start')
	assert.equal(starts.length, 2)
	assert.ok(!('confirm' in starts[0].call.arguments) && !starts[0].needs_yes)
	assert.ok('confirm' in starts[1].call.arguments && starts[1].needs_yes)
	// The same key in both calls: the confirmed start is the one that was announced.
	assert.equal(starts[0].call.arguments.idempotency_key, starts[1].call.arguments.idempotency_key)
	const asked = steps[steps.indexOf(starts[1]) - 1]
	assert.ok(!asked.call)
	assert.match(asked.text.en, /"N credits".*"1 model, 4 of 5 left".*Wait for a clear yes/)
	assert.match(asked.text.fr, /« N crédits ».*« 1 modèle, reste 4 sur 5 ».*Attendre un oui clair/)
	for (const text of guides.flatMap(everyText)) assert.doesNotMatch(text, /generation_quote/)
})

test('the weekly usage is told in percent, and what pays first only changes when the user asks', () => {
	const { steps, sections } = recipe('credits')
	const texts = steps.map(({ text }) => text.en).join('\n')
	assert.match(texts, /a percentage, never a number of credits/)
	assert.match(texts, /credits\.quota_near.*Nothing is blocked/s)
	const change = steps.find(({ call }) => call?.tool === 'account_update')
	assert.ok(change.needs_yes)
	assert.match(change.text.en, /only when the user explicitly asks/)
	assert.match(change.text.fr, /seulement quand l'utilisateur le demande explicitement/)
	assert.match(sections[0].text.en, /Buying credits.*on the site/)
})

test('publishing and deleting wait for a yes in every recipe that does them', () => {
	const acting = guides.flatMap(({ id, steps }) =>
		steps
			.filter(({ call }) => ['asset_publish', 'asset_delete'].includes(call?.tool))
			.filter(({ call }) => call.tool === 'asset_publish' || 'confirm' in call.arguments)
			.map((found) => [id, found])
	)
	assert.deepEqual([...new Set(acting.map(([id]) => id))].sort(), ['publish', 'versions'])
	// Making a version current is the decision of the user too, wherever a recipe does it.
	const current = guides.flatMap(({ id, steps }) =>
		steps
			.filter(({ call }) => call && 'current_version' in call.arguments)
			.map((found) => [id, found])
	)
	assert.deepEqual(current.map(([id]) => id).sort(), ['rig', 'versions'])
	for (const [id, found] of current) assert.ok(found.needs_yes, id)
	for (const [id, found] of acting) assert.ok(found.needs_yes, id)
	assert.match(recipe('publish').intro.en, /an import or a generation publishes nothing/)
})

test('what an agent cannot do is told with the list of the recipes, and sends to the site', () => {
	const limits = contract.guideIndex.limits.map(({ en }) => en).join('\n')
	for (const words of [/No sound/, /no game/, /Subscription, payment/, /password/, /API keys/])
		assert.match(limits, words)
	assert.match(limits, /Giving a space to someone else/)
	// Said on a line that names no recipe of a game: it stays on a server that has not opened the games.
	const [first] = limits.split('\n')
	assert.match(first, /no game is published as long as `game_publish` is not in your list/)
	assert.doesNotMatch(first, /mcp\/guides/)
	assert.equal(limits.match(/on the site/g).length, 4)
})

test('the elements of a 3D model have their recipe: clips, materials and maps, in and out', () => {
	const called = recipe('elements').steps.map(({ call }) => call?.tool)
	for (const name of [
		'element_list',
		'clip_extract',
		'material_extract',
		'clip_add',
		'material_update'
	])
		assert.ok(called.includes(name), name)
	const bones = recipe('elements').sections.find(({ id }) => id === 'bones-and-clips').text
	assert.match(bones.en, /never renames or translates one/)
	assert.match(bones.fr, /n'en renomme ni n'en traduit aucun/)
})

test('an import never shows a license to copy: the user gives the origin and the licenses', () => {
	const { steps } = recipe('import')
	for (const { call } of steps) {
		assert.ok(!call || !('origin' in call.arguments), 'origin')
		assert.ok(!call || !('licenses' in call.arguments), 'licenses')
	}
	const texts = steps.map(({ text }) => text.en).join('\n')
	assert.match(texts, /Never guess an origin or a license/)
	assert.match(texts, /Add `origin` and `licenses` exactly as the user gave them/)
	assert.doesNotMatch(JSON.stringify(recipe('import')), /cc-by/i)
})

test('the team of a space has its recipe: each change waits for a yes, and e-mail addresses stay with the user', () => {
	const { intro, steps, sections } = recipe('team')
	const called = steps.map(({ call }) => call?.tool).filter(Boolean)
	assert.deepEqual([...new Set(called)].sort(), ['member_delete', 'member_list', 'member_save'])
	for (const name of ['member_save', 'member_delete']) {
		const [first, second] = steps.filter(({ call }) => call?.tool === name)
		assert.ok(!('confirm' in first.call.arguments) && !first.needs_yes, name)
		assert.ok('confirm' in second.call.arguments && second.needs_yes, name)
	}
	assert.match(intro.en, /only when the user asks/)
	assert.match(intro.fr, /seulement quand l'utilisateur le demande/)
	assert.match(steps.map(({ text }) => text.en).join('\n'), /Never guess an e-mail address/)
	assert.match(sections[0].text.en, /Leaving a space, or giving it to someone else.*on the site/s)
	assert.match(contract.guideIndex.intro.en, /mcp\/guides\/<id>/)
})

test('every section of a recipe has the name that doc_get takes, and none is called steps', () => {
	for (const { id, sections = [] } of guides) {
		for (const section of sections) {
			assert.equal(section.id, sectionIdOf(section.title.en), id)
			assert.notEqual(section.id, STEPS_SECTION, id)
		}
	}
})

test('the pages written for the server have, in both languages, the sections that the recipes declare', () => {
	const page = (language, name) =>
		readFileSync(join(CONTRACT, '..', 'docs/guides', language, `${name}.md`), 'utf8')
	const titles = (text) =>
		text
			.split('\n\n')
			.filter((block) => block.startsWith('## '))
			.map((block) => block.slice(3))
	for (const { id, sections = [] } of guides) {
		const english = titles(page('en', id))
		assert.deepEqual(
			english.map(sectionIdOf),
			[STEPS_SECTION, ...sections.map((section) => section.id)],
			id
		)
		assert.equal(titles(page('fr', id)).length, english.length, id)
		// What doc_search shows of the page: its first paragraph is the summary of the recipe.
		assert.ok(page('en', id).includes(`\n\n${recipe(id).summary.en}\n\n`), id)
	}
	assert.deepEqual(titles(page('en', 'README')).map(sectionIdOf), ['what-an-agent-cannot-do'])
	assert.equal(titles(page('fr', 'README')).length, 1)
})
