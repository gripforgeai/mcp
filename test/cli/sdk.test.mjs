// `gripforge sdk`, run as npm installs it, with a channel of the SDK on this computer.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { sdkEntries } from '#support/fake-sdk.mjs'
import { NO_TERMINAL, terminal } from '#support/gripforge.mjs'
import { computer, ONLY } from './sdk-computer.mjs'

const KEY = 'gf_test_key_123456'

test('install, versions and use go through the tools of the SDK', ONLY, async (t) => {
	const { channel, game, run } = await computer(t)
	channel.publish('v1.1.0')
	channel.publish('v1.2.0')

	const current = await run(['sdk', 'install'])
	assert.equal(current.code, 0, current.err)
	assert.match(current.out, /^SDK v1\.2\.0 is installed in /)
	const older = await run(['sdk', 'install', '1.1.0', '--json'])
	assert.equal(JSON.parse(older.out).version, 'v1.1.0')

	const list = await run(['sdk', 'versions'])
	assert.match(list.out, /v1\.2\.0 {2}\(current, installed, \d+ MB\)/)
	for (const args of [
		['sdk', 'versions', '--json'],
		['--json', 'sdk', 'versions']
	]) {
		const { installed } = JSON.parse((await run(args)).out)
		assert.deepEqual(installed.map(({ version }) => version).sort(), ['v1.1.0', 'v1.2.0'])
	}

	writeFileSync(join(game, 'project.gripforge'), '{}')
	const used = await run(['sdk', 'use', 'v1.1.0'], { cwd: game })
	assert.equal(used.out, `${game} now uses SDK v1.1.0\n`)
	assert.match((await run(['sdk', 'versions'], { cwd: game })).out, /v1\.1\.0 {2}\(used by /)

	const unknown = await run(['sdk', 'use', 'v9.9.9'], { cwd: game })
	assert.equal(unknown.code, 4)
	assert.match(unknown.err, /gripforge sdk install/)
	assert.equal((await run(['sdk', 'install', '9.9.9'])).code, 1)
	const refused = await run(['sdk', 'install', '9.9.9', '--json'])
	assert.equal(refused.err, '')
	assert.equal(JSON.parse(refused.out).error.code, 'sdk.version_unknown')
	assert.equal((await run(['sdk', 'use'])).code, 2)
	assert.equal((await run(['sdk'])).code, 2)
})

test('a list of versions that cannot be read is a failure, not an empty list', ONLY, async (t) => {
	let isBroken = false
	const { channel, run } = await computer(t, {
		disturb: (_request, response) => isBroken && response.writeHead(404).end()
	})
	const empty = await run(['sdk', 'versions'])
	assert.equal(empty.code, 0, empty.err)
	assert.match(empty.out, /Published:\n {2}none/)
	channel.publish('v1.1.0')
	assert.equal((await run(['sdk', 'install'])).code, 0)

	isBroken = true
	const typed = await run(['sdk', 'versions'])
	assert.equal(typed.code, 1)
	assert.match(
		typed.err,
		/could not be read\. \(versions\.json: HTTP 404\)\nCheck the connection/
	)
	assert.doesNotMatch(typed.out, /none/)
	assert.match(typed.out, /Installed:\n {2}v1\.1\.0/, 'what is installed is still said')
	const script = await run(['sdk', 'versions', '--json'])
	assert.equal(script.code, 1)
	const { ok, error, installed } = JSON.parse(script.out)
	assert.equal(ok, false)
	assert.equal(error.code, 'sdk.channel_unavailable')
	assert.equal(installed[0].version, 'v1.1.0')
})

/** Says what it was given, on both outputs, and ends with the code it was asked for. */
const ECHO = `
import { readFileSync } from 'node:fs'
const seen = { args: process.argv.slice(2), cwd: process.cwd(), key: process.env.GRIPFORGE_API_KEY ?? null }
const input = seen.args.includes('--read') ? readFileSync(0, 'utf8') : ''
process.stdout.write(JSON.stringify({ ...seen, input }))
process.stderr.write('beside')
if (seen.args.includes('--die')) process.kill(process.pid, 'SIGTERM')
else process.exitCode = seen.args.includes('--read') ? 7 : 0
`

test('any other command goes to bin/sdk with everything untouched', ONLY, async (t) => {
	const { channel, game, run } = await computer(t)
	const entries = sdkEntries().map((entry) =>
		entry.name === './bin/sdk' ? { ...entry, content: ECHO } : entry
	)
	channel.publish('v1.2.0', { entries })
	await run(['sdk', 'install'])

	const listed = await run(['sdk', 'list', '--json'])
	assert.deepEqual(JSON.parse(listed.out).args, ['list', '--json'])
	const args = ['template', 'walk', '--port', '0', '--json', '--help', '--', '--read']
	const passed = await run(['sdk', ...args], {
		cwd: game,
		more: { GRIPFORGE_API_KEY: KEY },
		input: 'typed'
	})
	assert.equal(passed.code, 7)
	assert.equal(passed.err, 'beside')
	assert.deepEqual(JSON.parse(passed.out), { args, cwd: game, key: null, input: 'typed' })
	assert.equal((await run(['sdk', 'demo', '--die'])).code, 143)
})

test('a game keeps the version that made it', ONLY, async (t) => {
	const { channel, home, game, run } = await computer(t)
	channel.publish('v1.1.0')
	await run(['sdk', 'install'])

	assert.equal((await run(['sdk', 'new', 'game'], { cwd: home })).code, 0)
	channel.publish('v1.2.0')
	await run(['sdk', 'install'])

	const checked = await run(['sdk', 'check', game])
	assert.equal(JSON.parse(checked.out).seen.version, '1.1.0')
})

test('an interruption sent to the command alone stops the one of the SDK', ONLY, async (t) => {
	const { channel, run } = await computer(t)
	const entries = sdkEntries().map((entry) =>
		entry.name === './bin/sdk'
			? { ...entry, content: "console.log('ready'); setTimeout(() => {}, 20_000)" }
			: entry
	)
	channel.publish('v1.2.0', { entries })
	await run(['sdk', 'install'])
	assert.equal((await run(['sdk', 'demo'], { interrupt: true })).code, 130)
})

test(
	'Ctrl+C comes once, when the input is a file too',
	{ skip: ONLY.skip || NO_TERMINAL },
	async (t) => {
		const { channel, env, run } = await computer(t)
		const content = `let seen = 0
process.on('SIGINT', () => { if (seen++ === 0) setTimeout(() => process.exit(40 + seen), 500) })
setTimeout(() => {}, 20_000)
console.log('ready')`
		const entries = sdkEntries().map((entry) =>
			entry.name === './bin/sdk' ? { ...entry, content } : entry
		)
		channel.publish('v1.2.0', { entries })
		await run(['sdk', 'install'])
		const replies = () => [[/ready/, '\x03']]
		for (const input of [undefined, '/dev/null']) {
			const { code, out } = await terminal(t, ['sdk', 'demo'], {
				env,
				input,
				replies: replies()
			})
			assert.equal(code, 41, out)
		}
	}
)

test('a new game takes the latest version, and a refused one keeps nothing', ONLY, async (t) => {
	const { channel, home, game, run } = await computer(t)
	const says = (code) => `console.log(import.meta.url); process.exitCode = ${code}`
	const entries = (code) =>
		sdkEntries().map((entry) =>
			entry.name === './bin/sdk' ? { ...entry, content: says(code) } : entry
		)
	const versionOf = ({ out }) => /v1\.\d\.0/.exec(out)?.[0]
	const seenHere = async () => versionOf(await run(['sdk', 'template', 'x'], { cwd: game }))
	channel.publish('v1.1.0', { entries: entries(1) })
	await run(['sdk', 'install'])
	writeFileSync(join(game, 'project.gripforge'), '{}')
	assert.equal((await run(['sdk', 'new', 'game'], { cwd: home })).code, 1)
	channel.publish('v1.2.0', { entries: entries(0) })
	await run(['sdk', 'install'])
	assert.equal(await seenHere(), 'v1.2.0')

	await run(['sdk', 'use', 'v1.1.0'], { cwd: game })
	assert.equal(await seenHere(), 'v1.1.0')
	assert.equal(versionOf(await run(['sdk', 'new', 'game'], { cwd: home })), 'v1.2.0')
	assert.equal(await seenHere(), 'v1.2.0')
})

test('without a version installed, a command says what to do', ONLY, async (t) => {
	const { run } = await computer(t)
	const { code, out, err } = await run(['sdk', 'check', '.'])
	assert.equal(code, 4)
	assert.equal(out, '')
	assert.match(err, /not installed[^]*gripforge sdk install/)
})
