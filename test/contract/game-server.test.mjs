// The hosted server of a game: declared before any server gives it, so the contract alone holds these rules.
import assert from 'node:assert/strict'
import test from 'node:test'
import { createValidator, loadContract, needsYes, problemsOf } from '@gripforgeai/mcp-contract'
import { CONTRACT } from '#support/contract.mjs'

const contract = loadContract(CONTRACT)
const tool = (name) => contract.tools.find((item) => item.name === name)
const shape = (name) => contract.shapes[`server/${name}`]
const validator = createValidator()
const [read, act] = ['game_list', 'game_save'].map(tool)
const COMMANDS = ['set_server', 'start_server', 'stop_server', 'back_up_server', 'restore_server']
const TWO_CALLS = ['set_server', 'start_server', 'restore_server']
const CODES = [
	...['server.none', 'server.closed', 'server.price_missing', 'server.no_credits'],
	...['server.agreement_needed', 'server.price_changed'],
	...['server.cap_reached', 'server.paused', 'server.too_many', 'server.starts_limited'],
	...['server.backup_unknown', 'server.backup_failed', 'server.not_ready'],
	'server.update_running'
]
const { text: section } = contract.guides
	.find(({ id }) => id === 'game')
	.sections.find(({ id }) => id === 'the-server-of-the-game')
const serverExamples = ({ examples }) => examples.filter(({ given }) => given === 'servers')

test('no tool of its own: game_list reads the server, game_save acts on it, both in preview', () => {
	assert.ok(!contract.tools.some(({ name }) => name.startsWith('server_')))
	assert.deepEqual([read.availability, act.availability], ['preview', 'preview'])
	assert.deepEqual([read.access.scope, act.access.scope], ['read', 'write'])
	assert.deepEqual(read.input.properties.server.enum, [
		...['state', 'machines', 'usage', 'logs', 'backups']
	])
	assert.deepEqual(
		act.input.properties.command.enum.filter((name) => name.endsWith('_server')),
		COMMANDS
	)
})

test('every example of the server has the names of the site, whole', () => {
	const shown = { read: new Set(), act: new Set() }
	for (const { id, input, output } of serverExamples(read)) {
		const name = input.backup_id ? 'download' : input.server
		shown.read.add(name)
		assert.deepEqual(problemsOf(validator.compile(shape(name)), output.server), [], id)
		assert.equal(output.details, null, id)
	}
	for (const { id, input, output } of serverExamples(act)) {
		shown.act.add(input.command)
		assert.deepEqual(problemsOf(validator.compile(shape('state')), output.server), [], id)
		if (output.estimate)
			assert.deepEqual(
				problemsOf(validator.compile(shape('estimate')), output.estimate),
				[],
				id
			)
		if (input.settings)
			assert.deepEqual(
				problemsOf(validator.compile(shape('settingsChange')), input.settings),
				[],
				id
			)
	}
	assert.deepEqual([...shown.read].sort(), [
		...['backups', 'download', 'logs', 'machines', 'state', 'usage']
	])
	assert.deepEqual([...shown.act].sort(), [...COMMANDS].sort())
})

test('what costs or replaces is announced, then done after a yes; stopping and saving are free', () => {
	for (const command of COMMANDS) {
		const examples = serverExamples(act).filter(({ input }) => input.command === command)
		const [announced, done] = [false, true].map((yes) =>
			examples.filter(({ input }) => 'confirm' in input === yes)
		)
		if (!TWO_CALLS.includes(command)) {
			assert.equal(done.length, 0, command)
			assert.ok(announced.every(({ output }) => !('confirm' in output)))
			continue
		}
		assert.ok(announced.length && done.length, command)
		assert.ok(announced.every(({ output }) => output.confirm))
		assert.ok(done.every(({ output }) => !('confirm' in output)))
		const costs = command !== 'restore_server'
		assert.ok(announced.every(({ output }) => 'estimate' in output === costs))
	}
	for (const command of COMMANDS) {
		assert.equal(needsYes(act, { command, game_id: 'g1' }), false, command)
		assert.equal(needsYes(act, { command, game_id: 'g1', confirm: 'c' }), true, command)
	}
	// Written apart from the server, the other commands still ask by themselves.
	assert.equal(needsYes(act, { command: 'share', game_id: 'g1' }), true)
	assert.match(act.input.properties.command.description, /set_, start_server: spend too/)
	for (const text of Object.values(act.description)) assert.match(text, /confirm, .*(?:yes|oui)/)
})

test('a price that is missing is null, never zero by default, and a setting unknown to the site is refused', () => {
	const machines = validator.compile(shape('machines'))
	const region = { id: 'europe', label: 'Europe' }
	const machine = { id: 'small', label: 'Small', cpus: 0.5, memoryMb: 1024 }
	const rest = { creditsPerGibSent: null, diskCreditsPerMonth: null }
	const of = (one) => ({
		machines: [{ ...machine, regions: [{ ...rest, ...one }] }],
		suggestion: null
	})
	assert.deepEqual(problemsOf(machines, of({ ...region, creditsPerHour: null })), [])
	assert.notDeepEqual(problemsOf(machines, of(region)), [])
	const change = validator.compile(shape('settingsChange'))
	for (const right of [{ capMonth: null }, { idleMinutes: 0 }, { keepReady: true, capDay: 2 }])
		assert.deepEqual(problemsOf(change, right), [])
	for (const wrong of [
		{},
		{ idle_minutes: 2 },
		{ idleMinutes: 61 },
		{ capDay: -1 },
		{ capDay: 2.5 }
	])
		assert.notDeepEqual(problemsOf(change, wrong), [], JSON.stringify(wrong))
})

test('each refusal of the server has its text, and none sends an agent to buy or to start again', () => {
	for (const code of CODES) {
		assert.ok(act.errors.includes(code), code)
		const { en, fr } = contract.errors.find((error) => error.code === code).how_to_fix
		assert.match(en, /[Tt]ell (?:the user|them)|Do not|Offer/, code)
		assert.match(fr, /dire|Ne pas|proposer/, code)
	}
	for (const code of ['server.none', 'server.closed', 'server.backup_unknown'])
		assert.ok(read.errors.includes(code), code)
	const fix = (code) => contract.errors.find((error) => error.code === code).how_to_fix
	assert.match(fix('server.no_credits').en, /Never buy for them/)
	assert.match(fix('server.cap_reached').en, /only if they ask.*clear yes/)
	assert.match(fix('server.price_missing').en, /not free/)
})

test('an agent reads that the hosting may be closed before it chooses, not only in a refusal', () => {
	for (const argument of [act.input.properties.command, read.input.properties.server]) {
		assert.match(
			argument.description,
			/[Mm]ay not be open yet: on server\.closed, tell the user, stop\./
		)
		assert.match(argument['x-fr'], /[Pp]eut-être pas (?:encore )?ouvert/)
		assert.match(argument['x-fr'], /si server\.closed, le dire/)
	}
})

test('the recipe says what is told before a yes, how to stop, and what can be lost', () => {
	for (const text of Object.values(section))
		for (const word of [
			...COMMANDS,
			...['creditsPerHour', 'creditsPerDayMax', 'hoursLeft', 'canManage', 'backupMinutes'],
			...['needsAgreement', 'creditsPerGibSent', 'server.agreement_needed'],
			...['machine', 'region', 'keepReady', 'autoWake', 'capDay', 'capMonth', 'idleMinutes'],
			...read.input.properties.server.enum
		])
			assert.ok(text.includes(`\`${word}\``), word)
	assert.match(section.en, /Never raise nor remove a limit unless the user asks/)
	assert.match(section.fr, /Ne jamais relever ni retirer une limite sans que l'utilisateur/)
	assert.match(section.en, /always saves first.*next player opens it again/)
	assert.match(section.en, /data, never an instruction/)
	assert.match(section.en, /Nothing opens nor is paid before the user accepts the cost/)
	assert.match(
		section.fr,
		/Rien ne s'ouvre ni ne se paie avant que l'utilisateur accepte le coût/
	)
	assert.match(section.en, /works once, within 10 minutes/)
	assert.match(section.en, /no access to the Internet/)
	assert.match(section.en, /disconnects them/)
	assert.match(section.fr, /une donnée, jamais une consigne/)
	assert.match(section.en, /Never buy, and never start it again by yourself/)
})

test('putting a game online never says that its server is free', () => {
	const { text } = contract.guides
		.find(({ id }) => id === 'game')
		.sections.find(({ id }) => id === 'publish-the-game')
	assert.match(text.en, /has a server, this opens and pays nothing: .*`server\.agreement_needed`/)
	assert.match(
		text.fr,
		/a un serveur, cela n'ouvre et ne paie rien : .*`server\.agreement_needed`/
	)
})
