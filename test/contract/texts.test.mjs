// What an agent reads before it chooses a tool. Nothing here asks a model: these tests say that the texts name
// what exists, not that they are understood.
import assert from 'node:assert/strict'
import test from 'node:test'
import { loadContract, textsOfGuide } from '@gripforgeai/mcp-contract'
import { CONTRACT } from '#support/contract.mjs'

const contract = loadContract(CONTRACT)
const { tools, instructions } = contract
const tool = (searched) => tools.find(({ name }) => name === searched)

// The generators that the server offers. Written by hand until the contract carries their list: a generator that is
// added or removed there changes this list too.
const GENERATORS = [
	'animation.generate',
	'hud.concept',
	'hud.detect',
	'hud.edit',
	'hud.generate',
	'hud.theme',
	'image.generate',
	'model3d.autorig',
	'model3d.etalon',
	'model3d.face',
	'model3d.finish',
	'model3d.from-image',
	'model3d.generate',
	'model3d.grip',
	'model3d.lod',
	'sky.edit',
	'sky.generate',
	'texture.edit',
	'texture.generate',
	'texture.maps',
	'vfx.edit',
	'vfx.generate'
]
const familyOf = (generator) => generator.split('.')[0]
const FAMILIES = [...new Set(GENERATORS.map(familyOf))]

/** The words that name a family in a description. A family without words here fails the tests. */
const FAMILY_WORDS = {
	animation: { en: /\banimation\b/i, fr: /\banimation\b/i },
	hud: { en: /\bHUD\b/, fr: /\bHUD\b/ },
	image: { en: /\bimage\b/i, fr: /\bimage\b/i },
	model3d: { en: /\b3D model\b/i, fr: /\bmodèle 3D\b/i },
	sky: { en: /\bsky\b/i, fr: /\bciel\b/i },
	texture: { en: /\btexture\b/i, fr: /\btexture\b/i },
	vfx: { en: /\bvisual effect\b/i, fr: /\beffet visuel\b/i }
}

/** Processes of a 3D model that nobody would guess from the name of the family. */
const PROCESS_WORDS = {
	'model3d.autorig': { en: /\bskeleton\b/i, fr: /\bsquelette\b/i },
	'model3d.etalon': { en: /\breal size\b/i, fr: /\btaille réelle\b/i },
	'model3d.lod': { en: /\bLOD\b/, fr: /\bLOD\b/ },
	'model3d.finish': { en: /\bfinish\b/i, fr: /\bfinition\b/i },
	'model3d.grip': { en: /\bweapon grip\b/i, fr: /\bprise d'arme\b/i },
	'model3d.face': { en: /\bface\b/i, fr: /\bvisage\b/i }
}

/** The only words that announce texture.edit, sky.edit, hud.edit and vfx.edit. */
const EDIT_WORDS = { en: /\bedit by a sentence\b/i, fr: /\bretouche par une phrase\b/i }

const ERRORS = contract.errors.map(({ code }) => code)

/**
 * `model3d.generate` in a text, whatever its family: an unknown family is a mistake too. `asset.not_found`,
 * `docs/README.md` and the codes of the errors are not generators.
 */
const generatorsIn = (text) =>
	(text.match(/(?<![\w./-])[a-z][a-z0-9]*\.[a-z][a-z-]*(?![\w/-])/g) ?? []).filter(
		(word) => !ERRORS.includes(word)
	)
const unknownGenerators = (text) =>
	generatorsIn(text).filter((generator) => !GENERATORS.includes(generator))

/** Words of the instructions that are written like a tool, and are fields. */
const FIELDS = ['poll_after_s', 'how_to_fix']
const toolsIn = (text) =>
	(text.match(/\b[a-z]+(?:_[a-z]+)+\b/g) ?? []).filter((word) => !FIELDS.includes(word))
const unknownTools = (text) => toolsIn(text).filter((name) => !tool(name))

test('every generator that the contract names is in the list of the generators', () => {
	const inExamples = tools.flatMap(({ examples }) =>
		examples.flatMap(({ input, output }) => [
			input.generator,
			output.generator?.generator,
			...(output.generators ?? []).map(({ generator }) => generator)
		])
	)
	const onPages = contract.studioUrls.pages.flatMap(({ generators }) =>
		(generators ?? []).map(({ tag }) => tag)
	)
	const known = [
		...inExamples,
		...onPages,
		...tool('generation_open').input.properties.generator.enum
	].filter(Boolean)
	assert.ok(known.length > 0)
	const unknown = known.filter((generator) => !GENERATORS.includes(generator))
	assert.deepEqual([...new Set(unknown)], [])
})

test('generator_list names every family of generators, and the processes of a model, in both languages', () => {
	assert.deepEqual(Object.keys(FAMILY_WORDS).sort(), FAMILIES.sort())
	const { description } = tool('generator_list')
	for (const [name, words] of Object.entries({
		...FAMILY_WORDS,
		...PROCESS_WORDS,
		edit: EDIT_WORDS
	}))
		for (const language of ['en', 'fr'])
			assert.match(description[language], words[language], `${name}, ${language}`)
})

test('every generator named in the instructions or in a description exists', () => {
	const texts = [
		instructions,
		...tools.flatMap(({ description }) => [description.en, description.fr])
	]
	assert.ok(texts.flatMap(generatorsIn).includes('model3d.autorig'))
	assert.deepEqual(texts.flatMap(unknownGenerators), [])
	assert.deepEqual(
		unknownGenerators('Call model3d.rig, sky.edit, then vfx.create. Sound: audio.sfx.'),
		['model3d.rig', 'vfx.create', 'audio.sfx']
	)
	assert.deepEqual(unknownGenerators('job.lost, asset.not_found, docs/README.md'), [])
})

test('every tool named in the instructions is declared', () => {
	assert.ok(toolsIn(instructions).includes('generator_list'))
	assert.deepEqual(unknownTools(instructions), [])
	assert.deepEqual(unknownTools('asset_find, asset_open, asset_search, with how_to_fix'), [
		'asset_find',
		'asset_open'
	])
})

test('generator_list tells what makes a new asset from what processes one that exists', () => {
	const { description } = tool('generator_list')
	const [, made, processed] = description.en.match(
		/New asset: ([^.]*)\. New version of an asset: ([^.]*)\./
	)
	const [, madeFr, processedFr] = description.fr.match(
		/Nouvel asset : ([^.]*)\. Nouvelle version d'un asset : ([^.]*)\./
	)
	for (const { en, fr } of Object.values(FAMILY_WORDS)) {
		assert.match(made, en)
		assert.match(madeFr, fr)
		assert.doesNotMatch(processed, en)
		assert.doesNotMatch(processedFr, fr)
	}
	for (const { en, fr } of [...Object.values(PROCESS_WORDS), EDIT_WORDS]) {
		assert.match(processed, en)
		assert.match(processedFr, fr)
		assert.doesNotMatch(made, en)
		assert.doesNotMatch(madeFr, fr)
	}
})

test('studio_open tells that a link may open without signing in', () => {
	const { description } = tool('studio_open')
	assert.match(description.en, /open without signing in/)
	assert.match(description.fr, /s'ouvrent sans connexion/)
})

// Only an answer of GripForge knows a price: prices change without a new version of the texts.
const PRICE = /\bfree\b|\bgratuit|\d+(?:[.,]\d+)?\s*(?:credits?|crédits?|€|\$)|[€$]\s*\d/i

test('no price, nor "free", is written in the instructions or where a generation is described', () => {
	for (const text of ['It is free.', 'It costs 10 credits.', 'Coûte 2 crédits.', 'About $5.'])
		assert.match(text, PRICE)
	assert.doesNotMatch(instructions, PRICE)
	for (const { name, category, description } of tools)
		if (category === 'create')
			for (const text of [description.en, description.fr])
				assert.doesNotMatch(text, PRICE, name)
})

test('the weekly usage asks nothing; a cost to confirm, a publication and a deletion each ask for a clear yes', () => {
	assert.match(
		instructions,
		/Publishing and deleting each need a clear yes from the user, each time/
	)
	assert.match(instructions, /weekly usage of the subscription pays: ask nothing/)
	assert.match(
		instructions,
		/returns confirmation, nothing started: tell the user that cost, get a clear yes, then call again with confirm/
	)
	assert.match(instructions, /One yes, one start/)
	assert.match(instructions, /Never buy\./)
	// Every tool that may spend, publish or delete, and every one that changes the team: not a list of names, so that
	// the next one is held too. Changing what pays is the only one that is asked for by the user instead.
	const asking = tools.filter(
		({ access: { scope }, annotations: { readOnlyHint } }) =>
			['spend', 'publish', 'delete'].includes(scope) || (scope === 'team' && !readOnlyHint)
	)
	for (const name of ['generation_start', 'asset_publish', 'asset_delete'])
		assert.ok(
			asking.some((tool) => tool.name === name),
			name
		)
	for (const { name, description } of asking) {
		const [en, fr] =
			name === 'account_update'
				? [/Only when the user explicitly asks/, /Seulement quand l'utilisateur le demande/]
				: [/a clear yes from the user/, /un oui clair de l'utilisateur/]
		assert.match(description.en, en, name)
		assert.match(description.fr, fr, name)
	}
	const { description } = tool('generation_start')
	assert.match(description.en, /weekly usage of the subscription pays: do not ask/)
	assert.match(description.fr, /usage de la semaine de l'abonnement paie : ne rien demander/)
	assert.match(description.en, /nothing starts.*confirmation.*call again with confirm/)
	assert.match(description.fr, /rien ne part.*confirmation.*rappeler avec confirm/)
})

test('a new version is never said to replace the current one, nor to be where a process starts by default', () => {
	assert.match(instructions, /does not become the current one/)
	assert.match(instructions, /starts from the latest ready version.*give versionId/)
	const { description } = tool('asset_get')
	assert.match(description.en, /not current.*starts from the latest ready version.*version_id/s)
	assert.match(description.fr, /non courante.*part de la dernière version prête.*version_id/s)
	assert.match(tool('asset_update').description.en, /A new version is not current/)
	assert.match(tool('asset_update').description.fr, /Une nouvelle version n'est pas courante/)
	for (const name of ['upload_finish', 'asset_upload']) {
		const { asset_id } = tool(name).input.properties
		assert.match(asset_id.description, /does not become the current one/, name)
		assert.match(asset_id['x-fr'], /ne devient pas la courante/, name)
	}
})

test('the instructions say what GripForge does not make, in words that cannot be read otherwise', () => {
	const first = instructions.split('\n', 1)[0]
	assert.match(
		first,
		/It does not generate sounds, nor publish a game without a listed tool: say so/
	)
})

test('no generator is announced as unfinished: LOD, finish, weapon grip, face and visual effects are processes like the others', () => {
	const { description } = tool('generator_list')
	const texts = [
		instructions,
		description.en,
		description.fr,
		...contract.guides.flatMap((guide) =>
			textsOfGuide(guide).flatMap(([, { en, fr }]) => [en, fr])
		)
	]
	for (const text of texts) {
		assert.doesNotMatch(text, /may fail|unfinished|still being completed/i)
		assert.doesNotMatch(text, /peu(?:ven)?t échouer|pas encore au point/i)
	}
	assert.doesNotMatch(description.en, /\*/)
	assert.doesNotMatch(description.fr, /\*/)
	assert.match(instructions, /LOD, finish, weapon grip, face: processes of generator_list\./)
})

test('every generator named in a recipe exists', () => {
	// A recipe also names fields (`result.assets`): only a word that starts like a family of generators is one.
	const inRecipes = (text) =>
		generatorsIn(text).filter((word) => FAMILIES.includes(familyOf(word)))
	const texts = contract.guides.flatMap((guide) => [
		...textsOfGuide(guide).flatMap(([, { en, fr }]) => [en, fr]),
		...guide.steps.flatMap(({ call }) =>
			typeof call?.arguments.generator === 'string' ? [call.arguments.generator] : []
		)
	])
	const named = [...new Set(texts.flatMap(inRecipes))]
	for (const generator of ['model3d.autorig', 'model3d.etalon', 'animation.generate'])
		assert.ok(named.includes(generator), generator)
	assert.deepEqual(
		named.filter((generator) => !GENERATORS.includes(generator)),
		[]
	)
	assert.deepEqual(inRecipes('Start model3d.rig, read result.assets and job.result.'), [
		'model3d.rig'
	])
})

test('the instructions say to analyse before an import, and never to guess where a file comes from', () => {
	assert.match(instructions, /Import: analyze first; never guess an origin or a license/)
	for (const name of ['upload_finish', 'asset_upload']) {
		const { origin } = tool(name).input.properties
		assert.match(origin.description, /as the user says\. Never invent it/, name)
		assert.match(origin['x-fr'], /selon l'utilisateur\. Ne jamais l'inventer/, name)
	}
})

test('compiled is said to be the file for the game wherever roles are chosen or shown', () => {
	const texts = [
		tool('asset_get').output.properties.files.items.properties.role,
		tool('asset_download').input.properties.roles
	]
	for (const text of texts) {
		assert.match(text.description, /compiled: the HUD as the game takes it/)
		assert.match(text['x-fr'], /compiled : le HUD prêt pour le jeu/)
	}
})

test('no error gives an address of the site: the same contract is served by several sites', () => {
	const { errors } = loadContract(CONTRACT)
	for (const { code, how_to_fix: fix, message } of errors)
		for (const text of [fix, message ?? {}].flatMap((texts) => Object.values(texts)))
			assert.doesNotMatch(text, /https?:|gripforge\.ai/, code)
	const fixOf = (code) => errors.find((error) => error.code === code).how_to_fix
	for (const code of ['auth.missing', 'auth.invalid', 'auth.scope']) {
		assert.match(fixOf(code).en, /page "API keys"/, code)
		assert.match(fixOf(code).fr, /page « Clés d'API »/, code)
	}
})
