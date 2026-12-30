// The hosted server of a game, followed by a client: a fake that remembers what it was told, in the shapes of the contract.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { startFakeBackend } from '#support/fake-backend/index.mjs'
import { connectClient } from '#support/mcp-client.mjs'

const SETTINGS = {
	...{ machine: 'small', region: 'europe', idleMinutes: 2, maxMatchMinutes: 60 },
	...{ playersPerMatch: 8, keepReady: false, backupMinutes: 5, autoWake: true },
	...{ capDay: 5, capMonth: null }
}
const GAME = {
	...{ game_id: 'g1', name: 'Castle', head: null, size_bytes: 0 },
	...{ updated_at: '2026-12-30T18:00:00Z', trashed_at: null, url: null }
}

const CONFIRM_MS = 10 * 60_000

/** One game, online, and its server. `price` null: no price yet. `agreed` false: the user has never accepted a cost. */
function fakeServer({ price = 0.25, balance = 40, agreed = true } = {}) {
	const at = '2026-12-30T18:00:00Z'
	const server = { state: 'off', settings: SETTINGS, now: 0, agreement: null }
	Object.assign(server, { price, sent: 0.5, disk: 0.25 })
	/** What the user pays: the machine, the data sent, the disk. */
	const prices = () => ({
		...{ creditsPerHour: server.price, creditsPerGibSent: server.sent },
		diskCreditsPerMonth: server.disk
	})
	if (agreed) server.agreement = { at, ...prices(), creditsPerHour: price ?? 0.25 }
	const backups = [
		{
			...{ id: 'b1', createdAt: '2026-12-29T21:00:00Z', kind: 'closing' },
			...{ sizeBytes: 16384, version: 'v2', versionNumber: 2, current: true }
		}
	]
	const needsAgreement = () =>
		!server.agreement ||
		Object.entries(prices()).some(([name, price]) => price > server.agreement[name])
	const state = () => {
		const { agreement, settings } = server
		return {
			...{ state: server.state, reason: null, settings },
			...{
				address: null,
				version: 'v3',
				versionNumber: 3,
				players: 0,
				creditsPerHour: server.price
			},
			...{ canManage: true, agreement, needsAgreement: needsAgreement() }
		}
	}
	const save = (kind) => {
		for (const one of backups) one.current = false
		const id = `b${backups.length + 1}`
		backups.unshift({ ...backups[0], id, kind, current: true })
	}
	/** What a yes is given to: this very call, the three prices, the settings, and the server as it is. */
	const told = (input) =>
		JSON.stringify([{ ...input, confirm: null }, prices(), server.settings, server.state])
	const waiting = new Map()
	/** @returns whether this yes is good. It leaves here: it is never good twice. */
	const said = (input) => {
		const given = waiting.get(input.confirm)
		waiting.delete(input.confirm)
		return given?.what === told(input) && server.now < given.until
	}
	const announce = (input, more) => {
		const confirm = randomUUID()
		waiting.set(confirm, { what: told(input), until: server.now + CONFIRM_MS })
		return answer({ ...more, confirm })
	}
	const estimate = ({ capDay } = server.settings) => ({
		...prices(),
		...{ creditsPerDayMax: capDay ?? server.price * 24, balance },
		hoursLeft: balance / server.price
	})
	const refuse = (code) => ({ error: { code } })
	const answer = (more = {}) => ({ game: GAME, server: state(), ...more, warnings: [] })
	const commands = {
		share() {
			const [code, message] = ['server.agreement_needed', 'The server is not open yet.']
			const warnings = needsAgreement() ? [{ code, message, how_to_fix: 'set_server' }] : []
			return { game: GAME, warnings }
		},
		set_server(input) {
			if (server.price === null) return refuse('server.price_missing')
			const settings = { ...server.settings, ...input.settings }
			if (!said(input)) return announce(input, { estimate: estimate(settings) })
			server.settings = settings
			server.agreement = { at, ...prices() }
			return answer()
		},
		start_server(input) {
			// Already open: its state, and nothing more to pay.
			if (!['off', 'paused', 'failed'].includes(server.state)) return answer()
			if (server.broken) return refuse('server.broken')
			if (server.price === null) return refuse('server.price_missing')
			if (needsAgreement()) return refuse('server.agreement_needed')
			if (balance < server.price) return refuse('server.no_credits')
			if (!said(input)) return announce(input, { estimate: estimate() })
			server.state = 'starting'
			return answer()
		},
		stop_server() {
			save('closing')
			server.state = 'off'
			return answer()
		},
		back_up_server() {
			if (server.state === 'off') return refuse('server.not_ready')
			save('manual')
			return answer()
		},
		restore_server(input) {
			if (!backups.some(({ id }) => id === input.backup_id))
				return refuse('server.backup_unknown')
			if (!said(input)) return announce(input)
			save('restore')
			for (const one of backups) one.current = one.id === input.backup_id
			return answer()
		}
	}
	const reads = { state, backups: () => ({ data: backups }) }
	return {
		server,
		playerArrives() {
			if (server.settings.autoWake && !needsAgreement()) server.state = 'starting'
		},
		answers: {
			game_save: (input) => commands[input.command](input),
			game_list: ({ server: asked }) => ({
				...{ games: [GAME], details: null, server: reads[asked]() },
				...{ next_cursor: null, warnings: [] }
			})
		}
	}
}

async function play(t, options) {
	const fake = fakeServer(options)
	const backend = await startFakeBackend({ planned: true, answers: fake.answers })
	t.after(() => backend.close())
	const client = await connectClient(t, backend.url)
	// With the list in hand, the client checks each answer against it.
	await client.listTools()
	const call = async (name, input) =>
		(await client.callTool({ name, arguments: { game_id: 'g1', ...input } })).structuredContent
	return {
		fake,
		act: (command, more) => call('game_save', { command, ...more }),
		read: async (server) => (await call('game_list', { server })).server
	}
}

test('online for free: no player opens the server, and nothing is paid, before the user accepts its cost', async (t) => {
	const { fake, act, read } = await play(t, { agreed: false })
	const { warnings } = await act('share', { base: 'c'.repeat(40) })
	assert.deepEqual(
		warnings.map(({ code }) => code),
		['server.agreement_needed']
	)
	fake.playerArrives()
	const before = await read('state')
	assert.deepEqual([before.state, before.needsAgreement], ['off', true])
	// The choice of the user is kept as it is: needsAgreement is what keeps the server closed.
	assert.equal(before.settings.autoWake, true)
	assert.equal((await act('start_server')).error.code, 'server.agreement_needed')

	const settings = { machine: 'small', region: 'europe', capDay: 5 }
	const { confirm, estimate } = await act('set_server', { settings })
	assert.deepEqual([estimate.creditsPerDayMax, estimate.creditsPerGibSent], [5, 0.5])
	fake.playerArrives()
	assert.equal((await read('state')).state, 'off')
	const { server } = await act('set_server', { settings, confirm })
	assert.deepEqual([server.agreement.creditsPerHour, server.needsAgreement], [0.25, false])
	fake.playerArrives()
	assert.equal((await read('state')).state, 'starting')
})

test('starting tells the cost first, and only the yes to that cost opens the server', async (t) => {
	const { fake, act, read } = await play(t)
	const asked = await act('start_server')
	assert.equal(asked.estimate.creditsPerHour, 0.25)
	assert.equal(asked.estimate.hoursLeft, 160)
	assert.equal((await read('state')).state, 'off')
	// The price moves between the two calls: nothing starts, and the new cost is announced.
	fake.server.price = 0.2
	const again = await act('start_server', { confirm: asked.confirm })
	assert.equal(again.estimate.creditsPerHour, 0.2)
	assert.equal(again.server.state, 'off')
	// Above what was accepted: the cost has to be accepted again.
	fake.server.price = 0.5
	const { error } = await act('start_server', { confirm: again.confirm })
	assert.equal(error.code, 'server.agreement_needed')
	fake.server.price = 0.2
	const { confirm } = await act('start_server')
	const started = await act('start_server', { confirm })
	assert.equal(started.server.state, 'starting')
	assert.ok(!('confirm' in started))
	const twice = await act('start_server', { confirm })
	assert.deepEqual([twice.server.state, 'confirm' in twice], ['starting', false])
})

test('each of the three prices counts: a yes does not hold when one moves, nor the agreement when one goes up', async (t) => {
	const { fake, act, read } = await play(t)
	const settings = { capDay: 10 }
	for (const name of ['price', 'sent', 'disk']) {
		const before = fake.server[name]
		const { confirm } = await act('set_server', { settings })
		fake.server[name] = before / 2
		assert.ok((await act('set_server', { settings, confirm })).confirm)
		assert.equal((await read('state')).needsAgreement, false)
		fake.server[name] = before * 2
		assert.equal((await read('state')).needsAgreement, true)
		assert.equal((await act('start_server')).error.code, 'server.agreement_needed')
		fake.server[name] = before
	}
	assert.equal((await read('state')).settings.capDay, 5)
})

test('a paused server is started like a closed one: told first, opened after the yes', async (t) => {
	const { fake, act } = await play(t)
	fake.server.state = 'paused'
	const { confirm, server } = await act('start_server')
	assert.equal(server.state, 'paused')
	assert.equal((await act('start_server', { confirm })).server.state, 'starting')
})

test('a yes is good once: start, stop, then the same yes only announces the cost again', async (t) => {
	const { act, read } = await play(t)
	const { confirm } = await act('start_server')
	await act('start_server', { confirm })
	await act('stop_server')
	const again = await act('start_server', { confirm })
	assert.ok(again.confirm && again.confirm !== confirm)
	assert.equal((await read('state')).state, 'off')
})

test('a yes is good for ten minutes, and for the server as it was', async (t) => {
	const { fake, act, read } = await play(t)
	const settings = { capDay: 10 }
	const late = await act('set_server', { settings })
	fake.server.now += CONFIRM_MS
	assert.ok((await act('set_server', { settings, confirm: late.confirm })).confirm)
	const closed = await act('set_server', { settings })
	fake.playerArrives()
	assert.ok((await act('set_server', { settings, confirm: closed.confirm })).confirm)
	assert.equal((await read('state')).settings.capDay, 5)
})

test('stopping needs no yes, and saves first', async (t) => {
	const { act, read } = await play(t)
	const { confirm } = await act('start_server')
	await act('start_server', { confirm })
	const stopped = await act('stop_server')
	assert.ok(!('confirm' in stopped))
	const [last] = (await read('backups')).data
	assert.deepEqual([last.kind, last.current], ['closing', true])
})

test('a higher limit is never set without a yes, nor with the yes given to another one or used before', async (t) => {
	const { act, read } = await play(t)
	const limit = async (capDay, confirm) =>
		act('set_server', { settings: { capDay }, ...(confirm && { confirm }) })
	const first = await limit(10)
	assert.equal((await read('state')).settings.capDay, 5)
	assert.ok((await limit(1000, first.confirm)).confirm)
	assert.equal((await read('state')).settings.capDay, 5)
	const { confirm } = await limit(10)
	assert.deepEqual((await limit(10, confirm)).server.settings, { ...SETTINGS, capDay: 10 })
	// Lowered again, then the yes of before: the limit stays low.
	await limit(5, (await limit(5)).confirm)
	assert.ok((await limit(10, confirm)).confirm)
	assert.equal((await read('state')).settings.capDay, 5)
})

test('a backup comes back after a yes, and the present state is kept', async (t) => {
	const { act, read } = await play(t)
	assert.equal((await act('back_up_server')).error.code, 'server.not_ready')
	assert.equal(
		(await act('restore_server', { backup_id: 'b9' })).error.code,
		'server.backup_unknown'
	)
	await act('start_server', { confirm: (await act('start_server')).confirm })
	await act('back_up_server')
	const asked = await act('restore_server', { backup_id: 'b1' })
	assert.ok(!('estimate' in asked))
	assert.equal((await read('backups')).data.length, 2)
	await act('restore_server', { backup_id: 'b1', confirm: asked.confirm })
	const { data } = await read('backups')
	assert.equal(data.find(({ current }) => current).id, 'b1')
	assert.equal(data[0].kind, 'restore')
})

for (const [why, options, code] of [
	['without a price', { price: null }, 'server.price_missing'],
	['without credits', { balance: 0 }, 'server.no_credits']
])
	test(`${why}, nothing is announced nor started`, async (t) => {
		const { act, read } = await play(t, options)
		assert.equal((await act('start_server')).error.code, code)
		assert.equal((await read('state')).state, 'off')
	})

test('a machine that is broken is not started again by a call, and nothing is announced', async (t) => {
	const { fake, act, read } = await play(t)
	Object.assign(fake.server, { state: 'failed', broken: true })
	const { error, confirm } = await act('start_server')
	assert.equal(error.code, 'server.broken')
	assert.equal(confirm, undefined)
	assert.match(error.how_to_fix, /team/)
	assert.equal((await read('state')).state, 'failed')
	// Another failure starts again, as a server that is off does.
	fake.server.broken = false
	const again = await act('start_server')
	assert.equal((await act('start_server', { confirm: again.confirm })).server.state, 'starting')
})

test('no agreement is kept when the machine has no price, even one that goes away before the yes', async (t) => {
	const { fake, act, read } = await play(t, { agreed: false })
	const settings = { machine: 'small', region: 'europe' }
	const { confirm } = await act('set_server', { settings })
	fake.server.price = null
	for (const more of [{ confirm }, {}])
		assert.equal(
			(await act('set_server', { settings, ...more })).error.code,
			'server.price_missing'
		)
	const { agreement, needsAgreement } = await read('state')
	assert.deepEqual([agreement, needsAgreement], [null, true])
})

test('a server that does not use the names of the contract is not served', async (t) => {
	const list = { games: [GAME], details: null, next_cursor: null, warnings: [] }
	const answers = { game_list: () => ({ ...list, server: { status: 'off' } }) }
	const backend = await startFakeBackend({ planned: true, answers })
	t.after(() => backend.close())
	const client = await connectClient(t, backend.url)
	await assert.rejects(
		client.callTool({ name: 'game_list', arguments: { game_id: 'g1', server: 'state' } }),
		/\/server has not a shape/
	)
})
