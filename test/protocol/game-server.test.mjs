// The hosted server of a game, followed by a client: a fake that remembers what it was told, in the shapes of the contract.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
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

/** One game and its server. `price` null: no price yet. */
function fakeServer({ price = 0.25, balance = 40 } = {}) {
	const server = { state: 'off', settings: SETTINGS, price }
	const backups = [
		{
			...{ id: 'b1', createdAt: '2026-12-29T21:00:00Z', kind: 'closing' },
			...{ sizeBytes: 16384, version: '2', current: true }
		}
	]
	const state = () => ({
		...{ state: server.state, reason: null, settings: server.settings, address: null },
		...{ version: '3', players: 0, creditsPerHour: server.price, canManage: true }
	})
	const save = (kind) => {
		for (const one of backups) one.current = false
		const id = `b${backups.length + 1}`
		backups.unshift({ ...backups[0], id, kind, current: true })
	}
	/** The yes is worth something for this very call only: same arguments, same price, same settings. */
	const announced = (input) =>
		createHash('sha256')
			.update(
				JSON.stringify([{ ...input, confirm: undefined }, server.price, server.settings])
			)
			.digest('hex')
	const waits = (input) => input.confirm !== announced(input)
	const estimate = () => ({
		creditsPerHour: server.price,
		creditsPerDayMax: server.price * 24,
		balance,
		hoursLeft: balance / server.price
	})
	const refuse = (code) => ({ error: { code } })
	const answer = (more = {}) => ({ game: GAME, server: state(), ...more, warnings: [] })
	const commands = {
		set_server(input) {
			if (waits(input)) return answer({ estimate: estimate(), confirm: announced(input) })
			server.settings = { ...server.settings, ...input.settings }
			return answer()
		},
		start_server(input) {
			if (server.price === null) return refuse('server.price_missing')
			if (balance < server.price) return refuse('server.no_credits')
			if (server.state !== 'off') return refuse('server.starting')
			if (waits(input)) return answer({ estimate: estimate(), confirm: announced(input) })
			server.state = 'starting'
			return answer()
		},
		stop_server() {
			save('closing')
			server.state = 'off'
			return answer()
		},
		back_up_server() {
			save('manual')
			return answer()
		},
		restore_server(input) {
			if (waits(input)) return answer({ confirm: announced(input) })
			save('restore')
			for (const one of backups) one.current = one.id === input.backup_id
			return answer()
		}
	}
	const reads = { state, backups: () => ({ data: backups }) }
	return {
		server,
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

test('starting tells the cost first, and only the yes to that cost opens the server', async (t) => {
	const { fake, act, read } = await play(t)
	const asked = await act('start_server')
	assert.equal(asked.estimate.creditsPerHour, 0.25)
	assert.equal(asked.estimate.hoursLeft, 160)
	assert.equal((await read('state')).state, 'off')
	// The price moves between the two calls: nothing starts, and the new cost is announced.
	fake.server.price = 0.5
	const again = await act('start_server', { confirm: asked.confirm })
	assert.equal(again.estimate.creditsPerHour, 0.5)
	assert.equal(again.server.state, 'off')
	const started = await act('start_server', { confirm: again.confirm })
	assert.equal(started.server.state, 'starting')
	assert.ok(!('confirm' in started))
	assert.equal((await act('start_server')).error.code, 'server.starting')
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

test('a higher limit is never set without a yes, nor with the yes given to another one', async (t) => {
	const { act, read } = await play(t)
	const { confirm } = await act('set_server', { settings: { capDay: 10 } })
	assert.equal((await read('state')).settings.capDay, 5)
	assert.ok((await act('set_server', { settings: { capDay: 1000 }, confirm })).confirm)
	assert.equal((await read('state')).settings.capDay, 5)
	const { server } = await act('set_server', { settings: { capDay: 10 }, confirm })
	assert.deepEqual(server.settings, { ...SETTINGS, capDay: 10 })
})

test('a backup comes back after a yes, and the present state is kept', async (t) => {
	const { act, read } = await play(t)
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
