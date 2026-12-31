// The plan of a game: what an agent may ask, what it reads back, what is free, and the recipe that follows it.
import assert from 'node:assert/strict'
import test from 'node:test'
import {
	createManifest,
	createValidator,
	loadContract,
	problemsOf
} from '@gripforgeai/mcp-contract'
import { localGuide, localRecipe } from '#mcp/local/recipe.js'
import { CONTRACT } from '#support/contract.mjs'
import { fillPlaceholders } from '#support/fake-backend/examples.mjs'

const contract = loadContract(CONTRACT)
const plan = contract.tools.find(({ name }) => name === 'game_plan')
const start = contract.tools.find(({ name }) => name === 'generation_start')
const shape = contract.shapes['game/planned']
const validator = createValidator()
const asked = validator.compile(plan.input)
const planned = validator.compile(shape)
const example = (id) => plan.examples.find((item) => item.id === id)
const valuesOf = ({ output }) => output.job?.result?.values
const given = plan.examples.filter(valuesOf)
/** The values of an example, with real ones in place of the placeholders. */
const filled = (id) => fillPlaceholders(valuesOf(example(id)), shape)

test('game_plan is in preview, and says what it costs as generation_start does', () => {
	assert.deepEqual(
		[plan.availability, plan.runs, plan.access.scope, plan.cost, plan.long],
		['preview', 'hosted', 'spend', 'confirmed', 'job']
	)
	assert.deepEqual(plan.output, start.output)
	assert.deepEqual(plan.annotations, start.annotations)
	for (const code of ['credits.cannot_pay', 'credits.payment_changed', 'tool.outcome_unknown'])
		assert.ok(plan.errors.includes(code), code)
	const { confirm } = plan.input.properties
	assert.match(confirm.description, /generation_start.*clear yes of the user/)
	assert.match(confirm['x-fr'], /generation_start.*oui clair de l'utilisateur/)
})

test('a few words are enough, and every way to ask is taken', () => {
	const base = { prompt: 'A castle.', idempotency_key: 'castle-1' }
	const ways = [
		{},
		{ prompt: 'x'.repeat(20_000) },
		{ plan: 'x'.repeat(60_000) },
		{ mode: 'full', answers: [{ question_id: 'engine', choice: 'gripforge' }] },
		{ mode: 'step', answers: [{ question_id: 'view', choice: 'pointer' }] },
		{ answers: Array(40).fill({ question_id: 'kits', choice: 'game.inventory' }) },
		...['all', 'templates', 'kits', 'templates+kits', 'docs'].map((scope) => ({ scope })),
		...['gripforge', 'godot', 'unreal', 'unity'].map((choice) => ({
			answers: [{ question_id: 'engine', choice }]
		})),
		{ assets: [] },
		{ assets: ['generation', 'community'] },
		{ sources: { games: ['g1'], assets: ['a1', 'a2'] } },
		{ sdk_version: 'v1.2.0', language: 'fr', calculated_only: true }
	]
	for (const way of ways)
		assert.deepEqual(
			problemsOf(asked, { ...base, ...way }),
			[],
			JSON.stringify(way).slice(0, 80)
		)
	const refused = [
		{ prompt: 'x'.repeat(20_001) },
		{ plan: 'x'.repeat(60_001) },
		// One way to say it: in answers.
		{ engine: 'gripforge' },
		{ platforms: ['web'] },
		{ assets: ['bought'] },
		{ sources: ['g1'] },
		{ answers: Array(41).fill({ question_id: 'kits', choice: 'a' }) },
		{ answers: [{ question_id: 'need.combat', choice: 'yes' }] },
		{ confirm: '' }
	]
	for (const way of refused)
		assert.notDeepEqual(problemsOf(asked, { ...base, ...way }), [], Object.keys(way)[0])
	// The descriptions of the arguments: each one has an example.
	const shown = new Set(plan.examples.flatMap(({ input }) => Object.keys(input)))
	assert.deepEqual([...shown].sort(), Object.keys(plan.input.properties).sort())
})

test('what the account may do is no argument: one that says it is refused as unknown', () => {
	const base = { prompt: 'A castle.', idempotency_key: 'castle-1' }
	for (const name of ['offer', 'subscription', 'credits', 'quality'])
		assert.match(problemsOf(asked, { ...base, [name]: 'any' }).join(), new RegExp(name))
})

test('a finished job gives a plan, a question or an engine that is coming soon, in one closed form', () => {
	const kinds = given.map((item) => valuesOf(item).status)
	assert.deepEqual([...new Set(kinds)].sort(), ['coming_soon', 'planned', 'question'])
	for (const { id } of given) assert.deepEqual(problemsOf(planned, filled(id)), [], id)
	const refusedFor = (id, change) => {
		const values = filled(id)
		change(values)
		return problemsOf(planned, values)
	}
	for (const [id, change] of [
		['calculated', (values) => (values.file = null)],
		['calculated', (values) => (values.plan = null)],
		['calculated', (values) => (values.summary = filled('kits-only').summary)],
		['calculated', (values) => (values.question = filled('suggestions').question)],
		['kits-only', (values) => (values.summary = null)],
		['kits-only', (values) => delete values.summary.suggestions],
		['kits-only', (values) => delete values.summary.warnings],
		['kits-only', (values) => delete values.summary.optional_kits],
		['suggestions', (values) => (values.question = null)],
		['suggestions', (values) => delete values.question.options[0].why],
		['suggestions', (values) => (values.questions = filled('step-by-step').questions)],
		['suggestions', (values) => ((values.plan = null), (values.file = null))],
		['step-by-step', (values) => delete values.questions],
		['step-by-step', (values) => delete values.questions[0].options[0].why],
		['coming-soon', (values) => (values.coming_soon = null)],
		['coming-soon', (values) => (values.plan = {})],
		['coming-soon', (values) => (values.price = 0)]
	])
		assert.notDeepEqual(refusedFor(id, change), [], `${id}: ${change}`)
})

test('the plan is closed: a field that the contract does not name is refused, wherever it is', () => {
	const refusedWith = (change) => {
		const values = filled('calculated')
		change(values.plan)
		return problemsOf(planned, values)
	}
	const need = { id: 'gate', category: 'model3d', name: 'Gate', description: '' }
	const kit = { id: 'core.input', version: '1.0.0', path: 'kits/core_input', why: 'The base.' }
	const kits = (more) => ({ game: [{ ...kit, ...more }], optional: [], development: [] })
	const policy = { generation: true, community: false }
	const assets = (more, allowed) => ({
		policy: { ...policy, ...allowed },
		needs: [{ ...need, lookIn: ['official', 'import'], ...more }]
	})
	for (const change of [
		(whole) => (whole.kits = kits()),
		(whole) => (whole.assets = assets()),
		(whole) => (whole.steps[0].project = { installed: [], data: {} })
	])
		assert.deepEqual(refusedWith(change), [], String(change))
	for (const change of [
		(whole) => (whole.writing = { available: true, maxCalls: 2 }),
		(whole) => (whole.anything = 1),
		(whole) => (whole.kits = kits({ from: 'required' })),
		(whole) => (whole.assets = assets({}, { offer: 'credits' })),
		(whole) => (whole.assets = assets({ sources: [] })),
		(whole) => (whole.steps[0].anything = 1),
		(whole) => (whole.content[0].anything = 1),
		(whole) => (whole.decisions = { next: null, settled: [], nextCallPaid: true })
	])
		assert.notDeepEqual(refusedWith(change), [], String(change))
	assert.match(contract.shapes['game/plan'].description, /^A plan, whole\. Closed/)
})

test('what the plan assumed, and what comes later, is told with the plan, free, whatever its size', () => {
	for (const { id } of given) {
		const { assumptions, later } = filled(id)
		assert.ok(Array.isArray(assumptions) && Array.isArray(later), id)
		for (const name of ['assumptions', 'later']) {
			const values = filled(id)
			delete values[name]
			assert.notDeepEqual(problemsOf(planned, values), [], `${id}: ${name}`)
		}
	}
	const told = filled('kits-only')
	assert.equal(told.plan, null)
	told.assumptions = [{ id: 'view', choice: 'flight', text: 'The ship is seen from behind.' }]
	told.later = [
		{ title: 'Two players', what: 'Playing together online.', step: null },
		{ title: 'Boats', what: 'Waves that carry them.', step: 'boats' }
	]
	assert.deepEqual(problemsOf(planned, told), [])
	// Deprecated: a server may still send false. Nothing is made simpler than asked, so true is refused.
	told.later[0].simpler = false
	assert.deepEqual(problemsOf(planned, told), [])
	told.later[0].simpler = true
	assert.notDeepEqual(problemsOf(planned, told), [])
	// The request goes with the plan that a builder reads again, word for word.
	const values = filled('calculated')
	values.plan.request = { prompt: 'A castle', plan: '- A moat' }
	assert.deepEqual(problemsOf(planned, values), [])
	values.plan.request = { prompt: 'A castle', user: 'u1' }
	assert.notDeepEqual(problemsOf(planned, values), [])
	const { sections } = contract.guides.find(({ id }) => id === 'game')
	for (const id of ['the-plan', 'make-and-change-a-game-on-gripforge'])
		for (const text of Object.values(sections.find((section) => section.id === id).text))
			for (const word of ['`assumptions`', '`later`']) assert.ok(text.includes(word), id)
})

test('a plan that is too long gives a summary and its file, and the file always has it whole', () => {
	const { plan: whole, file } = shape.properties
	assert.match(whole.description, /up to 20,000 characters.*null, see summary and file/)
	assert.match(whole['x-fr'], /jusqu'à 20 000 caractères.*null, voir summary et file/)
	assert.match(file.description, /^The whole plan, whatever its size/)
	const [short, long] = ['calculated', 'kits-only'].map((id) => valuesOf(example(id)))
	assert.ok(short.plan && short.file && !short.summary)
	assert.ok(!long.plan && long.file && long.summary)
	assert.deepEqual(Object.keys(long.summary), [
		'title',
		'steps',
		'decisions',
		'templates',
		'kits',
		'optional_kits',
		'suggestions',
		'warnings'
	])
})

test('without a choice, the free answer suggests, asks and has no steps; with the choices, it has them', () => {
	const first = valuesOf(example('suggestions'))
	assert.equal(example('suggestions').input.answers, undefined)
	assert.equal(first.status, 'question')
	assert.equal('steps' in first.plan, false)
	for (const list of [first.plan.suggestions.templates, first.plan.suggestions.kits])
		for (const suggested of list)
			assert.deepEqual(Object.keys(suggested), ['id', 'title', 'why'])
	const chosen = example('calculated').input.answers
	const ids = [...first.plan.suggestions.templates, ...first.plan.suggestions.kits].map(
		({ id }) => id
	)
	assert.deepEqual(
		chosen
			.filter(({ question_id: id }) => ['template', 'kits'].includes(id))
			.map(({ choice }) => choice),
		ids
	)
	assert.equal(chosen.filter(({ question_id: id }) => id === 'kits').length, 2)
	assert.ok(valuesOf(example('calculated')).plan.steps.length > 0)
	assert.match(shape.properties.status.description, /NOT finished, no steps yet/)
	assert.match(shape.properties.status['x-fr'], /PAS fini, pas encore d'étapes/)
	const { answers } = plan.input.properties
	assert.match(answers.description, /kits: one entry per kit/)
	assert.match(answers['x-fr'], /kits : une entrée par kit/)
	// The answers go with both modes.
	assert.doesNotMatch(answers.description, /mode/i)
})

test('the recipe: suggestions first, free, then the choices of the agent and the user, then the plan', () => {
	const { steps, sections } = contract.guides.find(({ id }) => id === 'game')
	const [first, second] = steps.map(({ call }) => call.arguments)
	assert.deepEqual([first.calculated_only, second.calculated_only], [true, true])
	assert.deepEqual([first.answers, second.answers.length], [undefined, 4])
	assert.notEqual(first.idempotency_key, second.idempotency_key)
	assert.match(steps[1].text.en, /the server suggests, it does not guess/)
	assert.match(steps[1].text.fr, /le serveur propose, il ne devine pas/)
	const { text } = sections.find(({ id }) => id === 'the-plan')
	assert.match(text.en, /the plan is not finished: it has no steps, and must not be followed yet/)
	assert.match(text.fr, /le plan n'est pas fini : il n'a pas d'étapes, et ne se suit pas encore/)
	assert.match(text.en, /Do not answer in place of the user/)
	assert.match(text.fr, /Ne pas répondre à la place de l'utilisateur/)
	// What nothing covers is told, never invented.
	assert.match(text.en, /no suggestion covers: tell the user before starting.*Never invent a kit/)
	assert.match(
		text.fr,
		/aucune suggestion ne couvre : le dire à l'utilisateur.*Ne jamais inventer un kit/
	)
	// No suggestion is a normal result: the agent looks in the catalogue.
	assert.match(steps[0].text.en, /No suggestion is a normal result: look in the catalogue/)
	assert.match(steps[0].text.fr, /Aucune suggestion est un résultat normal : chercher/)
	assert.match(text.en, /its lists are empty.*`sdk_run` with `list`/)
	assert.match(text.fr, /ses listes sont vides.*`sdk_run` avec `list`/)
	for (const { choice } of valuesOf(example('suggestions')).question.options)
		for (const said of [text.en, text.fr]) assert.ok(said.includes(`\`${choice}\``), choice)
})

test('a question, a calculated plan, a part alone and another engine are free, without a cost to confirm', () => {
	for (const { id, output } of given) {
		assert.deepEqual([output.job.cost, output.job.charged], [0, 0], id)
		assert.equal(output.confirmation, null, id)
	}
	const announced = example('credits-announced')
	const { confirm, ...same } = example('credits-confirmed').input
	assert.match(confirm, /^\$fixture\./)
	assert.deepEqual(same, announced.input)
	assert.deepEqual([announced.output.job, announced.output.confirmation.pays], [null, 'credits'])
	const { job, confirmation } = example('usage-pays').output
	// A question always comes before a cost: every request that may cost has the view.
	for (const { id, input } of plan.examples.filter((item) => !valuesOf(item)))
		assert.ok(
			input.answers.some(({ question_id: asked }) => asked === 'view'),
			id
		)
	// No platform was said: the web, told with the cost, before anything is paid.
	for (const { input, output } of [announced, example('credits-confirmed')]) {
		assert.ok(input.answers.every(({ question_id: asked }) => asked !== 'platforms'))
		assert.deepEqual(
			output.warnings.map(({ code }) => code),
			['game.platform_web']
		)
	}
	const web = contract.errors.find(({ code }) => code === 'game.platform_web').how_to_fix
	assert.match(web.en, /for the web\. Tell the user with the cost\. Another platform is free/)
	assert.match(
		web.fr,
		/pour le web\. Le dire à l'utilisateur avec le coût\. En essayer une autre est gratuit/
	)
	assert.match(shape.properties.questions.description, /Always empty when a model wrote the plan/)
	const { text } = contract.guides
		.find(({ id }) => id === 'game')
		.sections.find(({ id }) => id === 'the-plan')
	assert.match(text.en, /still ask for the engine.*even with `view`.*its `questions` is empty/)
	assert.match(text.fr, /encore demander le moteur.*même avec `view`.*ses `questions` sont vides/)
	assert.match(text.en, /A question always comes before a cost\..*Without the choice `view`/)
	assert.match(text.fr, /Une question vient toujours avant un coût\..*Sans le choix `view`/)
	assert.deepEqual([job.cost, confirmation], [null, null])
	// Another engine in the words: said before anything is paid.
	const engine = contract.errors.find(({ code }) => code === 'game.engine_unclear').how_to_fix
	assert.match(engine.en, /^Only the free plan was made.*engine, in answers/)
	assert.match(engine.fr, /^Seul le plan gratuit a été fait.*engine, dans answers/)
	assert.match(text.en, /names another engine.*`game\.engine_unclear`/)
	assert.match(text.fr, /nomme un autre moteur.*`game\.engine_unclear`/)
})

test('each answer is a new request: a new key, with every answer so far', () => {
	const keys = plan.examples
		.filter(({ input }) => !('confirm' in input))
		.map(({ input }) => input.idempotency_key)
	assert.equal(new Set(keys).size, keys.length)
	const { idempotency_key: key, answers } = plan.input.properties
	assert.match(key.description, /new for each request, each answer and after a failed job/)
	assert.match(key.description, /the same to confirm, or after an error without a job/)
	assert.match(
		key['x-fr'],
		/nouvelle à chaque demande, à chaque réponse et après un travail en échec/
	)
	assert.match(answers.description, /^Every choice so far/)
})

test('a refusal says that no plan was made and that it is free, and a failure that nothing is paid', () => {
	const fix = (code) => contract.errors.find((error) => error.code === code).how_to_fix
	for (const code of [
		...['not_a_game', 'unknown_choice', 'choice_conflict', 'sdk_version_unknown'],
		...['sdk_unavailable', 'sdk_publishing']
	]) {
		assert.ok(plan.errors.includes(`game.${code}`), code)
		assert.match(fix(`game.${code}`).en, /^No plan was made, and it is free/, code)
		assert.match(fix(`game.${code}`).fr, /^Aucun plan n'a été fait, et c'est gratuit/, code)
	}
	assert.match(fix('game.plan_failed').en, /they pay nothing.*Do not start it again by yourself/)
	assert.match(fix('game.plan_failed').fr, /débité de rien.*Ne pas relancer de soi-même/)
})

test('the recipe starts with the plan, follows its steps with a check each time, and goes on without a key', () => {
	const { steps, sections } = contract.guides.find(({ id }) => id === 'game')
	const called = steps.map(({ call }) => call?.arguments.command ?? call?.tool)
	assert.deepEqual(called, [
		...[
			'game_plan',
			'game_plan',
			'sdk_list',
			'sdk_download',
			'new',
			'list',
			'check',
			'demo',
			'stop'
		]
	])
	const check = steps[6].text
	assert.match(
		check.en,
		/the steps of the plan, one at a time.*Check after each one, before the next/
	)
	assert.match(
		check.fr,
		/les étapes du plan, une à la fois.*Vérifier après chacun, avant le suivant/
	)
	assert.match(steps[0].text.en, /Without a key.*go on without a plan/)
	assert.match(steps[0].text.fr, /Sans clé.*continuer sans plan/)
	// The local program leaves out a step that is planned: a number would then name another one.
	for (const { text } of [...steps, ...sections])
		assert.doesNotMatch(`${text.en} ${text.fr}`, /\b(?:step|étape) \d/)
	assert.match(
		steps[0].text.en,
		/not to install the SDK, take up a game again or correct a detail/
	)
	assert.match(steps[1].text.en, /refuse or cannot pay.*`calculated_only`/)
	const { text } = sections.find(({ id }) => id === 'the-plan')
	for (const said of [text.en, text.fr]) {
		assert.match(
			said,
			/`project\.gripforge` (?:and|et) `game_code\.rs`, (?:directly in|directement dans)/
		)
		for (const field of ['read', 'project', 'install', 'content', 'files', 'done'])
			assert.match(said, new RegExp(`^- \`${field}\``, 'm'))
	}
	assert.match(text.en, /An error without a job uses nothing.*same `idempotency_key`/)
	assert.match(text.en, /a new `idempotency_key`.*`validation\.failed`/)
	assert.match(text.fr, /une nouvelle `idempotency_key`.*`validation\.failed`/)
	assert.match(text.en, /Run only the commands of `sdk_run`/)
	assert.match(text.en, /needs a key that may spend, even for a free plan/)
	assert.match(text.fr, /demande une clé qui peut dépenser, même pour un plan gratuit/)
})

test('the local program gives this recipe by itself, with the step of the plan once a server has the tool', () => {
	const manifest = JSON.parse(JSON.stringify(createManifest(contract, '1.0.0')))
	const input = { doc_id: 'mcp/guides/game', section: 'steps' }
	const guide = localGuide(manifest, input)
	const stepsOf = (...opened) =>
		localRecipe(manifest, guide, input, new Set(opened)).text.match(/^\d+\. /gm)
	assert.equal(stepsOf().length, 7)
	assert.equal(stepsOf('game_list').length, 7)
	assert.equal(stepsOf('game_plan').length, 9)
	// The other recipes call the hosted server: it gives them.
	for (const { doc_id } of manifest.guides.filter(({ id }) => id !== 'game'))
		assert.equal(localGuide(manifest, { doc_id }), null, doc_id)
})

test('remaining counts every question left: engine, view, platforms', () => {
	const left = (id) => valuesOf(example(id)).question.remaining
	assert.deepEqual([left('which-engine'), left('suggestions')], [3, 2])
})

test('a step shows what to install and what to write, and each content is in the plan', () => {
	const { steps, content } = valuesOf(example('calculated')).plan
	const chosen = example('calculated').input.answers.map(({ choice }) => choice)
	assert.ok(steps[0].project)
	assert.ok(steps.some(({ install }) => install.some((kit) => chosen.includes(kit))))
	const written = steps.flatMap((step) => step.content)
	assert.deepEqual(
		written,
		content.map(({ id }) => id)
	)
	assert.ok(content.every(({ at, name }) => at && name))
	const { text } = contract.guides
		.find(({ id }) => id === 'game')
		.sections.find(({ id }) => id === 'the-plan')
	for (const said of [text.en, text.fr])
		for (const word of ['`paths`', '`at`', '`skipped`']) assert.ok(said.includes(word), word)
	// Finished, a part alone has no steps, and the form says so.
	assert.deepEqual(valuesOf(example('kits-only')).summary.steps, [])
	assert.match(shape.properties.status.description, /steps, except for a part alone \(scope\)/)
})

test('what the user wants comes first: their plan kept, ours a help, nothing imposed, suggestions told', () => {
	const { steps, sections } = contract.guides.find(({ id }) => id === 'game')
	const { text } = sections.find(({ id }) => id === 'what-the-user-wants')
	for (const [said, words] of [
		[
			text.en,
			[
				/keep it as it is.*how to make it.*Suggestion.*How.*Useful kits/s,
				/No plan.*propose one.*a help.*change/s,
				/Impose nothing.*goal.*ending.*levels.*score.*difficulty.*maximum/s,
				/Their request comes first.*`project\.gripforge`.*use the kits as much as you can.*exception.*Keys are written in the game/s,
				/request and their plan come first and are not changed.*may be taken.*told in.*`summary`.*want none.*in their request/s,
				/whole and in their words.*`plan`.*`planJobId`/s,
				/https:\/\/gripforge\.ai\/docs\/games\/kits\//
			]
		],
		[
			text.fr,
			[
				/le garder tel quel.*comment le réaliser.*Suggestion.*Comment.*Kits utiles/s,
				/Pas de plan.*en proposer un.*une aide.*changer/s,
				/Ne rien imposer.*but.*fin.*niveaux.*score.*difficulté.*maximum/s,
				/Sa demande passe avant tout.*`project\.gripforge`.*utilise les kits au maximum.*exception.*Les touches s'écrivent dans le jeu/s,
				/demande et son plan passent d'abord et ne sont pas changés.*peuvent être prises.*dites dans.*`summary`.*n'en veut pas.*dans sa demande/s,
				/entiers et dans ses mots.*`plan`.*`planJobId`/s,
				/https:\/\/gripforge\.ai\/docs\/games\/kits\//
			]
		]
	]) {
		for (const word of words) assert.match(said, word)
		// The essential kits, then the advised ones, by their name.
		for (const kit of [
			...['game.engine', 'core.input', 'core.camera', 'core.light', 'core.webui'],
			...['core.settings', 'menu.main', 'asset.preload', 'core.scene', 'core.render'],
			...['input.virtual_joypad', 'settings.graphics', 'settings.input', 'core.physics'],
			...['core.audio', 'audio.cues', 'core.animation', 'core.i18n', 'render.post']
		])
			assert.ok(said.includes(`\`${kit}\``), kit)
	}
	// The first calls of the recipe send the agent there, and none of its words binds the user to our plan.
	for (const { text: step } of steps.slice(0, 2))
		for (const said of [step.en, step.fr]) assert.ok(said.includes('`what-the-user-wants`'))
	const all = JSON.stringify([steps, sections])
	assert.doesNotMatch(all, /that this game really needs|every check must be true/)
	assert.match(plan.input.properties.plan.description, /agreed to.*whole.*never rewritten/)
	assert.match(plan.input.properties.plan['x-fr'], /accept.*entier.*jamais réécrit/)
})

test('a game is never made simpler to save work: what stays impossible is said as partly made', () => {
	const { text } = contract.guides
		.find(({ id }) => id === 'game')
		.sections.find(({ id }) => id === 'make-and-change-a-game-on-gripforge')
	assert.match(
		text.en,
		/followed whole.*Nothing is made simpler to save work.*partly made \(`partial`\).*what is missing.*the rest of the game plays/s
	)
	assert.match(
		text.fr,
		/suivie en entier.*Rien n'est simplifié par facilité.*en partie \(`partial`\).*ce qui manque.*le reste du jeu marche/s
	)
	for (const word of ['`done`', '`partial`', '`todo`', '`possible`', '`sheet`'])
		for (const said of [text.en, text.fr]) assert.ok(said.includes(word), word)
	assert.doesNotMatch(shape.properties.later.description, /simpler/)
	// Code written for one game is not in service yet: it is not promised.
	assert.doesNotMatch(`${text.en} ${text.fr}`, /added in code|ajouté en code/)
	assert.doesNotMatch(
		`${text.en} ${text.fr}`,
		/a simpler one that plays|une version plus simple qui se joue/
	)
})
