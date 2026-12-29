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

test('four tools, all planned, and none that deletes: a trash and a version can be undone', () => {
	for (const name of NAMES) {
		const { availability, annotations } = tool(name)
		assert.equal(availability, 'planned', name)
		assert.equal(annotations.destructiveHint, false, name)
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
		{ command: 'accept', ...id, branch: 'ia/moat', base: HEAD },
		{ command: 'roll_back', ...id, version_id: 'v1', base: HEAD }
	])
		assert.deepEqual(save(input), [], input.command)
	for (const input of [
		{},
		{ command: 'delete', ...id },
		{ command: 'accept', ...id, branch: '--force', base: HEAD },
		{ command: 'accept', ...id, branch: 'ia/moat', base: 'main' }
	])
		assert.notDeepEqual(save(input), [], JSON.stringify(input))
	const sync = asks('game_sync')
	for (const wrong of [{ branch: '-u' }, { token: 'x' }, { git_url: 'x' }, { force: true }])
		assert.notDeepEqual(sync({ command: 'push', folder: '/projects/castle', ...wrong }), [])
})

test('one publication takes several targets, and its cost gives the price of each', () => {
	const publish = asks('game_publish')
	const base = { game_id: 'g1', idempotency_key: 'castle-1.0.0' }
	const targets = ['web', 'windows-x86_64', 'macos-arm64', 'linux-x86_64', 'android']
	assert.deepEqual(publish({ ...base, targets, version: '1.0.0', commit: HEAD }), [])
	for (const wrong of [[], ['web', 'web'], ['console']])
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
	assert.ok(errors.includes('game.target_unavailable'))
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
	for (const [language, text] of Object.entries(section('on-gripforge'))) {
		const [, example] = /```json\n([^`]+)```/.exec(text)
		assert.deepEqual(problemsOf(params, JSON.parse(example)), [], language)
	}
	const base = { gameId: 'g1', prompt: 'A castle.' }
	assert.deepEqual(problemsOf(params, { ...base, planJobId: 'gen_1', base: HEAD }), [])
	assert.notDeepEqual(problemsOf(params, { ...base, confirm: 'yes' }), [])
	assert.deepEqual(
		tool('game_plan').input.properties.sources,
		contract.shapes['game/buildParams'].properties.sources
	)
})

test('no result of a tool holds the right to use Git', () => {
	assert.ok(contract.shapes['game/gitAccess'].properties.token)
	for (const { name, output } of contract.tools)
		assert.doesNotMatch(JSON.stringify(output), /"(?:token|git_url)"/, name)
})
