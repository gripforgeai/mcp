// A game kept on GripForge: declared before any server gives it, so the contract alone holds these rules.
import assert from 'node:assert/strict'
import test from 'node:test'
import { createValidator, loadContract, problemsOf } from '@gripforgeai/mcp-contract'
import { CONTRACT } from '#support/contract.mjs'

const contract = loadContract(CONTRACT)
const tool = (name) => contract.tools.find((item) => item.name === name)
const validator = createValidator()
const asks = (name) => {
	const validate = validator.compile(tool(name).input)
	return (input) => problemsOf(validate, input)
}
const NAMES = ['game_list', 'game_save', 'game_publish', 'game_sync']
const HEAD = 'a'.repeat(40)
const recipe = contract.guides.find(({ id }) => id === 'game')
const section = (id) => recipe.sections.find((item) => item.id === id).text

test('four tools, all in preview, and none that deletes: a trash and a version can be undone', () => {
	for (const name of NAMES) {
		const { availability, annotations } = tool(name)
		assert.equal(availability, 'preview', name)
		// Only an image taken off the page of a game is gone for good, as for an asset.
		assert.equal(annotations.destructiveHint, name === 'game_save', name)
	}
	assert.equal(tool('game_sync').runs, 'local')
	assert.equal(tool('game_sync').cost, 'free')
	assert.ok(!tool('game_save').input.properties.command.enum.includes('delete'))
})

test('every command of a game has an argument to say it, and nothing else is taken', () => {
	const save = asks('game_save')
	const id = { game_id: 'g1' }
	for (const input of [
		{ command: 'create', name: 'Castle' },
		{ command: 'rename', ...id, name: 'Old castle' },
		{ command: 'trash', ...id },
		{ command: 'restore', ...id },
		{ command: 'accept', ...id, branch: 'ia/moat', commit: HEAD, base: HEAD },
		{ command: 'roll_back', ...id, version_id: 'v1', base: HEAD },
		{ command: 'preview', ...id }
	])
		assert.deepEqual(save(input), [], input.command)
	for (const input of [
		{},
		{ command: 'delete', ...id },
		{ command: 'accept', ...id, branch: '--force', base: HEAD },
		{ command: 'accept', ...id, branch: 'ia/moat', base: 'main' },
		{ command: 'accept', ...id, branch: 'ia/moat', commit: 'ia/moat', base: HEAD }
	])
		assert.notDeepEqual(save(input), [], JSON.stringify(input))
	// What is merged is what the user looked at, even if the branch has moved since.
	const { input: form, examples } = tool('game_save')
	assert.match(form.properties.commit.description, /user saw/)
	assert.ok(
		examples
			.filter(({ input }) => input.command === 'accept')
			.every(({ input }) => input.commit)
	)
	const sync = asks('game_sync')
	for (const wrong of [{ branch: '-u' }, { token: 'x' }, { git_url: 'x' }, { force: true }])
		assert.notDeepEqual(sync({ command: 'push', folder: '/projects/castle', ...wrong }), [])
})

test('the page of a game is read and changed as the one of an asset, and costs nothing', () => {
	const { input, output, access, cost, errors, examples } = tool('game_save')
	assert.deepEqual([access.scope, cost], ['write', 'free'])
	// confirm is for the server of a game only.
	assert.match(input.properties.confirm.description, /^…_server: /)
	const { title, summary, description, media } = input.properties.page.properties
	assert.deepEqual(
		[title, summary, description].map((text) => text.maxLength),
		[120, 300, 20000]
	)
	for (const text of [title, summary, description])
		assert.deepEqual(text.type, ['string', 'null'])
	// The same changes, with the same limits: only the texts are shorter, and lead to asset_update.
	const bare = (form) =>
		Object.fromEntries(
			Object.entries(form).filter(([key]) => !['description', 'x-fr'].includes(key))
		)
	const same = tool('asset_update').input.properties.media
	assert.deepEqual([media.minItems, media.maxItems], [same.minItems, same.maxItems])
	assert.deepEqual(
		Object.entries(media.items.properties).map(([name, form]) => [name, bare(form)]),
		Object.entries(same.items.properties).map(([name, form]) => [name, bare(form)])
	)
	assert.match(media.description, /asset_update/)
	const page = contract.shapes['game/page']
	assert.deepEqual(page.required, ['title', 'summary', 'description', 'media'])
	assert.deepEqual(page.properties.media.items, contract.shapes['media/media'])
	assert.deepEqual(contract.shapes['game/details'].properties.page, page)
	assert.deepEqual(output.properties.page, page)
	const save = asks('game_save')
	const given = { command: 'present', game_id: 'g1' }
	for (const change of [
		{ upload_id: 'u1', caption: 'The keep', cover: true },
		{ video_url: 'https://example.com/watch' },
		{ media_id: 'm1', position: 0 },
		{ media_id: 'm1', remove: true }
	])
		assert.deepEqual(save({ ...given, page: { media: [change] } }), [])
	assert.deepEqual(save({ ...given, page: { title: null, summary: 'Hold the keep.' } }), [])
	for (const wrong of [
		{},
		{ media: [] },
		{ media: [{}] },
		{ video: 'x' },
		{ title: 'x'.repeat(121) }
	])
		assert.notDeepEqual(save({ ...given, page: wrong }), [], JSON.stringify(wrong).slice(0, 60))
	for (const code of [
		...['asset.media_not_found', 'asset.media_video_url', 'asset.media_cover_image'],
		...['game_presentation.media_limit', 'game_project.trashed', 'upload.wrong_use']
	])
		assert.ok(errors.includes(code), code)
	assert.ok(examples.some(({ input }) => input.page?.media?.some(({ remove }) => remove)))
	for (const text of Object.values(section('the-page-of-the-game')))
		for (const word of ['present', 'media_id', 'upload_id', 'video_url', 'cover', 'position'])
			assert.ok(text.includes(`\`${word}`), word)
})

test('one publication takes several targets, and its cost gives the price of each', () => {
	const publish = asks('game_publish')
	const base = { game_id: 'g1' }
	const targets = ['web', 'windows', 'macos', 'linux', 'apk', 'aab', 'server']
	assert.deepEqual(publish({ ...base, targets }), [])
	assert.deepEqual(contract.shapes['game/target'].properties.target.enum, targets)
	// The server freezes the game as it is and numbers the version: nobody chooses either.
	for (const more of [{ version: 1 }, { commit: HEAD }])
		assert.notDeepEqual(publish({ ...base, targets, ...more }), [])
	for (const wrong of [[], ['web', 'web'], ['console'], ['android'], ['linux-x86_64']])
		assert.notDeepEqual(publish({ ...base, targets: wrong }), [])
	const { cost, examples, errors } = tool('game_publish')
	assert.equal(cost, 'confirmed')
	const { input, output } = examples.find(({ id }) => id === 'cost')
	assert.equal(output.job, null)
	assert.deepEqual(
		output.confirmation.parts.map(({ part }) => part),
		input.targets
	)
	// Always in credits: an included creation never pays a publication here.
	assert.equal(output.confirmation.pays, 'credits')
	assert.ok(errors.includes('game.export_soon'))
})

test('the server of a game is asked for like any target, and going online without it is said', () => {
	const text = (code) => contract.errors.find((error) => error.code === code).how_to_fix
	for (const lang of ['en', 'fr']) {
		// An agent can do what is advised: no detour by the site.
		for (const code of [
			'studio.server_missing',
			'studio.server_absent',
			'game.export_server_late'
		])
			assert.match(text(code)[lang], /game_publish.*web (and|et) server/, code)
		for (const code of ['studio.server_missing', 'studio.server_absent'])
			assert.ok(section('publish-the-game')[lang].includes(`\`${code}\``), code)
	}
	assert.match(text('studio.server_absent').en, /^The game is online/)
	assert.match(text('studio.server_missing').en, /^Players are using the server/)
	assert.ok(tool('game_save').errors.includes('studio.server_absent'))
})

test('a target without a price is unavailable, and every way to fail has its text', () => {
	const target = validator.compile(contract.shapes['game/target'])
	const soon = { target: 'apk', state: 'unavailable', credits: null, note: 'Coming soon.' }
	assert.deepEqual(problemsOf(target, { ...soon, reason: 'game.export_soon' }), [])
	const reasons = contract.errors.filter(({ code }) => code.startsWith('game.export_'))
	assert.equal(reasons.length, 16)
	// Why a target is not open: nothing was started, so there is nothing to give back.
	const closed = /_(soon|no_price|service_down|no_server|server_late)$/
	const refused = tool('game_publish').errors.filter((code) => closed.test(code))
	assert.equal(refused.length, 5)
	for (const { code, how_to_fix: fix } of reasons.filter(({ code }) => !closed.test(code))) {
		assert.match(fix.en, /credits are given back/, code)
		assert.match(fix.fr, /crédits sont rendus/, code)
	}
})

test('what is simplified, postponed or assumed is told before the yes', () => {
	const { notes } = contract.shapes['spend/confirmation'].properties
	assert.deepEqual(notes, contract.shapes['game/notes'])
	assert.deepEqual(notes.required, ['simplified', 'postponed', 'assumed'])
	for (const text of Object.values(section('make-and-change-a-game-on-gripforge')))
		for (const word of ['notes', 'confirmation', 'assumptions', 'later'])
			assert.ok(text.includes(`\`${word}\``), word)
})

test('the free publication of the site is told with its link, never made here', () => {
	const { how_to_fix: fix } = contract.errors.find(({ code }) => code === 'game.first_free')
	assert.match(fix.en, /only from the page of the game on the site: \{url\}/)
	assert.match(fix.fr, /seulement depuis la page du jeu sur le site : \{url\}/)
	for (const text of Object.values(section('publish-the-game')))
		assert.match(text, /game\.first_free/)
})

test('game.build: the example of the recipe is what the shape takes, in both languages', () => {
	const params = validator.compile(contract.shapes['game/buildParams'])
	for (const [language, text] of Object.entries(section('make-and-change-a-game-on-gripforge'))) {
		const [, example] = /```json\n([^`]+)```/.exec(text)
		assert.deepEqual(problemsOf(params, JSON.parse(example)), [], language)
	}
	const base = { projectId: 'g1' }
	const agreed = 'a'.repeat(24)
	assert.deepEqual(problemsOf(params, { ...base, planJobId: 'gen_1', quality: 'high' }), [])
	assert.deepEqual(problemsOf(params, { ...base, change: 'Dig a moat.', agreed }), [])
	const sources = { games: ['g2'], assets: ['a1'] }
	assert.deepEqual(problemsOf(params, { ...base, planJobId: 'gen_1', sources }), [])
	for (const wrong of [
		{ planJobId: 'gen_1', change: 'Dig a moat.' },
		{ change: 'Dig a moat.', agreed: 'yes' },
		{ change: 'x'.repeat(8001) },
		{ gameId: 'g1' }
	])
		assert.notDeepEqual(problemsOf(params, { ...base, ...wrong }), [], JSON.stringify(wrong))
})

test('a change that stopped goes on with the same change and the same agreed, word for word', () => {
	const { en, fr } = section('make-and-change-a-game-on-gripforge')
	assert.match(
		en,
		/- `blocked`, `limit`: .*same `change` again, and `agreed` too .*word for word: .*not paid again/
	)
	assert.match(
		fr,
		/- `blocked`, `limit` : .*même `change`, et `agreed` aussi .*mot pour mot : .*pas repayé/
	)
	assert.match(en, /`limit`: .*"go on", are another change/)
	assert.match(fr, /`limit` : .*« continue », sont une autre modification/)
})

test('an agent reads one section at a time: each half of the work on GripForge says when it applies, and accept is whole in one', () => {
	const make = section('make-and-change-a-game-on-gripforge')
	const get = section('get-send-and-merge-a-game-or-go-back')
	for (const { en, fr } of [make, get]) {
		assert.match(en, /^When `game_list` is in your list/)
		assert.match(fr, /^Quand `game_list` est dans votre liste/)
	}
	for (const word of [
		'`base`',
		'`commit`',
		'`roll_back`',
		'`game_sync`',
		'`game.behind`',
		'`accept`'
	])
		for (const text of Object.values(get)) assert.ok(text.includes(word), word)
	// Read alone, a section names the tool of each command it gives.
	for (const text of Object.values(get))
		assert.match(text, /`game_save` `roll_back`.*\n- \*\*`base`\*\*.*`game_save`/)
	for (const text of Object.values(make))
		assert.match(text, /`game_sync` `pull`.*`game_save` `accept`/)
	assert.match(make.en, /`accept` only after a clear yes: the section on merging/)
	assert.match(make.fr, /`accept` seulement après un oui clair : la section sur la fusion/)
})

test('a build says what is left undone, and a large change waits for a yes', () => {
	const built = validator.compile(contract.shapes['game/built'])
	const base = {
		branch: 'ia/0a1b2c3d',
		commit: null,
		reason: null,
		steps: [],
		remaining: 2,
		later: []
	}
	const proposal = {
		id: 'a'.repeat(24),
		change: 'Dig a moat.',
		steps: ['Dig', 'Fill'],
		later: null
	}
	assert.deepEqual(problemsOf(built, { ...base, state: 'proposed', proposal }), [])
	assert.notDeepEqual(problemsOf(built, { ...base, state: 'proposed' }), [])
	const aside = { id: 'boat', state: 'aside', commit: null, reason: 'Needs code.' }
	const steps = [{ ...aside, unverified: [], summary: null, changed: [] }]
	const later = [{ title: 'Boat', what: 'A boat that floats.' }]
	const partial = { ...base, state: 'partial', steps, later, proposal: null }
	assert.deepEqual(problemsOf(built, partial), [])
	assert.notDeepEqual(problemsOf(built, { ...partial, later: undefined }), [])
	for (const text of Object.values(section('make-and-change-a-game-on-gripforge')))
		for (const state of contract.shapes['game/built'].properties.state.enum)
			assert.ok(text.includes(`\`${state}\``), state)
})

test('no result of a tool holds the right to use Git', () => {
	assert.ok(contract.shapes['game/gitAccess'].properties.token)
	for (const { name, output } of contract.tools)
		assert.doesNotMatch(JSON.stringify(output), /"(?:token|git_url)"/, name)
})

test('with the subscription, a game is planned, made and changed without a price nor an agreement; no 3D by itself', () => {
	const { steps, sections } = recipe
	const choose = steps.find(({ text }) => /`answers`/.test(text.en)).text
	assert.match(choose.en, /With the subscription it starts at once: say no price, ask nothing/)
	assert.match(choose.fr, /ne dire aucun prix, ne rien demander/)
	const { en, fr } = section('make-and-change-a-game-on-gripforge')
	assert.match(en, /With the subscription, no price and no agreement/)
	assert.match(fr, /Avec l'abonnement, ni prix ni accord/)
	const all = [steps, sections].flat().map(({ text }) => text)
	for (const text of all) {
		assert.doesNotMatch(text.en, /new agreement|own agreement/)
		assert.doesNotMatch(text.fr, /nouvel accord|propre accord/)
	}
	assert.match(section('the-assets-of-the-game').en, /Never start a 3D generation by yourself/)
	assert.match(
		section('the-assets-of-the-game').fr,
		/Ne jamais lancer une génération 3D de soi-même/
	)
	// An included creation is confirmed too: the answer decides, not the kind of account.
	assert.match(section('the-assets-of-the-game').en, /only when the answer has `confirmation`/)
	assert.match(section('the-assets-of-the-game').fr, /que si la réponse porte `confirmation`/)
	assert.match(tool('game_plan').description.en, /with the subscription, ask nothing/)
})

test('a game on the computer: the subscription or the game unlocked, never a game made for free, and an agent never pays', () => {
	const { errors } = tool('game_sync')
	for (const code of ['game.subscriber_only', 'game.free_not_cloned']) {
		assert.ok(errors.includes(code), code)
		const { en, fr } = contract.errors.find((error) => error.code === code).how_to_fix
		assert.match(en, /"url".*Never pay/, code)
		assert.match(fr, /« url ».*Ne jamais (?:rien )?payer/, code)
	}
	const { en, fr } = section('get-send-and-merge-a-game-or-go-back')
	assert.match(
		en,
		/unlocked with credits.*made for free is not cloned.*Never pay for the unlocking yourself/
	)
	assert.match(
		fr,
		/déblocage de ce jeu en crédits.*gratuitement ne se clone pas.*Ne jamais payer ce déblocage/
	)
	for (const text of [en, fr])
		assert.doesNotMatch(text, /reserved to subscribers|réservé aux abonnés/)
})

test('without assets, a plan uses those of the user and the free ones of the community; never a purchase', () => {
	const { assets } = tool('game_plan').input.properties
	assert.match(
		assets.description,
		/Left out: theirs and free community ones.*generation: only if asked/
	)
	assert.match(assets['x-fr'], /Absent : les siens et les gratuits de la communauté/)
	assert.match(
		section('the-assets-of-the-game').en,
		/free ones of the community whose license fits.*Never buy one/
	)
	assert.match(section('the-assets-of-the-game').fr, /licence convient.*Ne jamais en acheter/)
	for (const text of Object.values(recipe.steps[0].text))
		assert.doesNotMatch(text, /only what they allow|seulement ce qu'il permet/)
})

test('a game goes online only by its own command, free, after a clear yes; publishing never does it', () => {
	const { input, description, errors, cost, examples } = tool('game_save')
	const save = asks('game_save')
	assert.deepEqual(save({ command: 'share', game_id: 'g1', base: HEAD }), [])
	assert.deepEqual(save({ command: 'unshare', game_id: 'g1' }), [])
	assert.equal(cost, 'free')
	assert.match(input.properties.base.description, /share/)
	assert.match(description.en, /online for free or take it off/)
	assert.match(description.en, /Before share, unshare, .*clear yes/)
	assert.match(description.fr, /Avant share, unshare, .*oui clair/)
	for (const code of ['studio.share_unavailable', 'studio.web_missing', 'revision_stale'])
		assert.ok(errors.includes(code), code)
	for (const id of ['share', 'unshare'])
		assert.ok(
			examples.some((example) => example.id === id),
			id
		)
	assert.doesNotMatch(tool('game_publish').description.en, /link to play/)
	assert.match(contract.shapes['game/publication'].properties.play_url.description, /not online/)
	const text = recipe.sections.map((part) => part.text.en).join('')
	assert.match(text, /puts nothing online by itself. Never stop there.*`share`/)
	assert.match(tool('game_publish').description.en, /web ready: offer game_save share/)
})

test('a merge that is refused says where: the places in conflict, or what would break the game', () => {
	const { errorResult, error, refusal } = Object.fromEntries(
		['errorResult', 'error', 'refusal'].map((name) => [name, contract.shapes[`error/${name}`]])
	)
	const check = validator.compile(errorResult)
	const accept = (code, more) =>
		check({ error: { code, message: 'Not merged.', how_to_fix: 'Tell the user.', ...more } })
	const piece = { path: 'project.gripforge', at: 'world.gravity', kind: 'value', used_by: null }
	const problem = { kind: 'lost_ref', path: null, at: 'scenes.port', what: 'tower' }
	const url = 'https://gripforge.ai/create/game/g1/'
	assert.ok(accept('game_project.conflict', { pieces: [piece], pieces_total: 1, url }))
	assert.ok(accept('game_project.conflict', {}))
	assert.ok(accept('game_project.broken', { problems: [problem], url }))
	assert.ok(!accept('game_project.conflict', { pieces: Array(21).fill(piece) }))
	for (const code of ['game_project.conflict', 'game_project.broken'])
		assert.ok(tool('game_save').errors.includes(code), code)
	// The same fields as every error, and those three: an error of a job stays short in tools/list.
	const { pieces, pieces_total, problems, ...common } = refusal.properties
	assert.ok(pieces && pieces_total && problems)
	assert.deepEqual(common, error.properties)
})

test('what is seen by everybody needs the scope publish too: share, and present for a game online', () => {
	const { access, input } = tool('game_save')
	assert.equal(access.scope, 'write')
	assert.match(
		input.properties.command.description,
		/^share: needs the publish scope\. stop: its build\. set_, start_server: spend too\./
	)
	assert.match(
		input.properties.command['x-fr'],
		/^share : portée publish en plus\. stop : la construction\./
	)
	const { text } = recipe.sections.find((part) => part.id === 'publish-the-game')
	assert.match(text.en, /key also needs the scope `publish`; `unshare` does not/)
	assert.match(text.fr, /clé doit avoir aussi la portée `publish` ; pas pour `unshare`/)
	const page = recipe.sections.find(({ text }) => /`details\.page`/.test(text.en)).text
	assert.match(page.en, /online .*`present` also needs the scope `publish`/)
	assert.match(page.fr, /en ligne .*`present` demande aussi la portée `publish`/)
})

test('game_sync needs project_read to take a game, and project_write too to send it', () => {
	const { access, input } = tool('game_sync')
	assert.equal(access.scope, 'project_read')
	assert.match(input.properties.command.description, /^push: needs project_write too\.$/)
	assert.match(input.properties.command['x-fr'], /^push : portée project_write en plus\.$/)
	// The recipe gives the names that the user reads on the site.
	const { text } = recipe.sections.find(({ text }) => /`game_sync` needs/.test(text.en))
	assert.match(
		text.en,
		/`project_read` \("Get my games" .*`project_write` too for `push` \("Send my games"/
	)
	assert.match(
		text.fr,
		/`project_read` \(« Récupérer mes jeux » .*`project_write` en plus pour `push` \(« Envoyer mes jeux »/
	)
})

test('a game has the name the site takes, 80 characters at most, and each tool names the refusals of the server', () => {
	assert.equal(tool('game_save').input.properties.name.maxLength, 80)
	for (const [name, ...codes] of [
		[
			'game_save',
			'game_project.push_refused',
			'game_project.git_unavailable',
			'disk_usage.over'
		],
		['game_list', 'game_project.git_unavailable'],
		['game_publish', 'game_project.git_unavailable', 'disk_usage.over']
	])
		for (const code of codes) assert.ok(tool(name).errors.includes(code), `${name} ${code}`)
})

test('game_list says beforehand whether a game may be cloned, and why not', () => {
	const { clone } = contract.shapes['game/details'].properties
	assert.deepEqual(clone.required, ['allowed', 'can_push', 'reason', 'unlock_credits', 'url'])
	assert.deepEqual(clone.properties.reason.enum, [
		...['generation_unpaid', 'unlock_required', 'subscription_required', null]
	])
})

test('a merge that went well may still have to be tried: a warning, never a refusal', () => {
	assert.ok(tool('game_save').errors.includes('game_project.merged_to_try'))
	const { en, fr } = contract.errors.find(
		({ code }) => code === 'game_project.merged_to_try'
	).how_to_fix
	assert.match(en, /^The change is merged\..*roll_back after a clear yes/)
	assert.match(fr, /^Le changement est fusionné\..*roll_back après un oui clair/)
})

test('game_save stops the build of a game, with the scope of the tool, and says when there is none', () => {
	const { command } = tool('game_save').input.properties
	assert.ok(command.enum.includes('stop'))
	assert.match(command.description, /stop: its build/)
	assert.equal(tool('game_save').access.scope, 'write')
	for (const code of ['studio.nothing_to_stop', 'studio.build_starting'])
		assert.ok(tool('game_save').errors.includes(code), code)
	assert.ok(tool('game_save').examples.some(({ input }) => input.command === 'stop'))
	const { text } = recipe.sections.find(({ text }) => text.en.includes('**Stop it.**'))
	const { en, fr } = contract.errors.find(({ code }) => code === 'job.stopped').how_to_fix
	assert.match(en, /^Do not start it again, even when the subscription pays/)
	assert.match(fr, /^Ne pas relancer, même si l'abonnement paie/)
	assert.match(text.en, /started here or on the site\. Only when the user asks/)
	assert.match(text.fr, /lancée d'ici ou du site\. Seulement si l'utilisateur le demande/)
})

test('game_list gives the automatic try of a game: null, left out, or whole', () => {
	const { playtest } = contract.shapes['game/details'].properties
	assert.ok(!contract.shapes['game/details'].required.includes('playtest'))
	const isValid = validator.compile(playtest)
	const passed = { state: 'passed', message: 'It starts.', branch: 'main', commit: null }
	for (const given of [null, passed, { ...passed, state: 'not_played', commit: HEAD }])
		assert.ok(isValid(given), JSON.stringify(given))
	for (const given of [
		{ ...passed, state: 'running' },
		{ state: 'passed' },
		{ ...passed, log: '' }
	])
		assert.ok(!isValid(given), JSON.stringify(given))
	const { text } = recipe.sections.find(({ text }) => text.en.includes('details.playtest'))
	assert.match(text.en, /`not_played`.*no fault of the game: correct nothing/)
	assert.match(text.fr, /`not_played`.*pas un défaut du jeu : ne rien corriger/)
})

test('what is simpler is told as a warning when nothing is to confirm, and nothing is asked', () => {
	for (const name of ['game_plan', 'generation_start'])
		assert.ok(tool(name).errors.includes('game.simpler'), name)
	const { en, fr } = contract.errors.find(({ code }) => code === 'game.simpler').how_to_fix
	assert.match(en, /Nothing is blocked.*ask nothing/)
	assert.match(fr, /Rien n'est bloqué.*sans rien demander/)
})

test('the branch of the examples is at one commit', () => {
	const { branches } = tool('game_list').examples.find(({ id }) => id === 'one').output.details
	assert.equal(
		tool('game_save').examples.find(({ id }) => id === 'accept').input.commit,
		branches[0].commit
	)
})

test('a preview is free, says who can play and until when, and is no version', () => {
	const { access, cost, errors, output } = tool('game_save')
	assert.deepEqual([access.scope, cost], ['write', 'free'])
	const { preview } = output.properties
	assert.deepEqual(preview.required, ['state'])
	assert.match(preview.properties.url.description, /Anyone who has it/)
	assert.ok(!output.required.includes('preview'))
	for (const code of ['game.preview_running', 'rate.limited', 'disk_usage.over'])
		assert.ok(errors.includes(code), code)
	const said = section('publish-the-game')
	for (const part of [/`preview`/, /anyone who has it/, /never a version/])
		assert.match(said.en, part)
})
