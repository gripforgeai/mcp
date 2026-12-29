// `gripforge doctor`, run as npm installs it, against a server and a channel on this computer.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { startFakeBackend } from '#support/fake-backend/index.mjs'
import { computer, ONLY } from './sdk-computer.mjs'

const KEY = 'gf_test_key_123456'
const byName = ({ checks }) => Object.fromEntries(checks.map((check) => [check.name, check]))

test('doctor says what is missing, and calls nothing without a key', async (t) => {
	const { run } = await computer(t)
	const { code, out } = await run(['doctor', '--json'])
	assert.equal(code, 4)
	const { ok, checks } = JSON.parse(out)
	assert.equal(ok, false)
	assert.equal(byName({ checks }).key.ok, false)
	assert.equal(byName({ checks }).rights, undefined)
})

test('doctor says that the server did not answer, and never the key', async (t) => {
	const { run } = await computer(t)
	const { code, out, err } = await run(['doctor'], { more: { GRIPFORGE_API_KEY: KEY } })
	assert.equal(code, 4)
	assert.match(out, /ok key /)
	assert.match(out, /!! rights /)
	assert.doesNotMatch(out + err, new RegExp(KEY))
})

test('doctor names another gripforge of the PATH, and the agents that are there', async (t) => {
	if (process.platform === 'win32') return t.skip('the names of the programs differ')
	const { home, run } = await computer(t)
	for (const name of ['gripforge', 'codex'])
		writeFileSync(join(home, name), '#!/bin/sh\nexit 9\n', { mode: 0o755 })
	const { out } = await run(['doctor', '--json'], { more: { PATH: home, CODEX_HOME: home } })
	const { command, agent } = byName(JSON.parse(out))
	assert.match(command.found, new RegExp(`${home}/gripforge$`))
	assert.equal(agent.found, 'Codex: not connected')
	assert.equal(agent.fix, 'gripforge connect codex')
})

test('doctor shows the rights of the key, and ends well when all is there', ONLY, async (t) => {
	const backend = await startFakeBackend({ keys: { [KEY]: ['read', 'write'] } })
	t.after(() => backend.close())
	const { channel, game, run } = await computer(t)
	const more = { GRIPFORGE_API_KEY: KEY, GRIPFORGE_API_URL: String(backend.url) }
	channel.publish('v1.2.0')

	const before = await run(['doctor'], { more })
	assert.match(before.out, /!! sdk +not installed\n +gripforge sdk install/)

	await run(['sdk', 'install'])
	writeFileSync(join(game, 'project.gripforge'), '{}')
	await run(['sdk', 'use', 'v1.2.0'], { cwd: game })
	const after = await run(['doctor', '--json'], { more, cwd: game })
	assert.equal(after.code, 0, after.out + after.err)
	const found = byName(JSON.parse(after.out))
	assert.equal(found.rights.ok, true)
	assert.match(found.game.found, /v1\.2\.0/)
	assert.doesNotMatch(after.out, new RegExp(KEY))
	assert.doesNotMatch(after.out, /@/)
})
