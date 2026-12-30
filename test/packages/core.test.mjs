import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { isAbsolute } from 'node:path'
import test from 'node:test'
import {
	contractFailure,
	createHttpClient,
	DEFAULT_ADDRESS,
	DEFAULT_SDK_ADDRESS,
	readSettings,
	SettingsError,
	UnsafeAddressError
} from '@gripforgeai/mcp-core'
import { readManifest } from '#support/fake-backend/index.mjs'

const KEY = ['gf', 'test', 'only'].join('_')
const addressOf = (value) => readSettings({ GRIPFORGE_API_URL: value }).address.href

test('settings: the address has a default, and may leave the path out', () => {
	assert.equal(readSettings({}).address.href, DEFAULT_ADDRESS)
	assert.equal(addressOf(''), DEFAULT_ADDRESS)
	assert.equal(addressOf('https://gripforge.ai'), DEFAULT_ADDRESS)
	assert.equal(addressOf('http://localhost:3000/other'), 'http://localhost:3000/other')
	const loopback = `http:${'//'}[::1]:3000`
	assert.equal(addressOf(loopback), `${loopback}/mcp`)
})

test('settings: an address that would expose the key is refused, and not repeated', () => {
	for (const value of [
		'gripforge.ai',
		'http://gripforge.ai/mcp',
		'http://gripforge.ai/mcp'.replace('//', '//localhost.'),
		`https://gripforge.ai/mcp?apiKey=${KEY}`,
		`https://gripforge.ai/mcp#${KEY}`,
		'https://gripforge.ai/mcp'.replace('//', `//${KEY}@`)
	])
		assert.throws(
			() => addressOf(value),
			(error) => error instanceof SettingsError && !error.message.includes(KEY),
			value
		)
})

test('settings: no key, a usable key, a key that cannot be one', () => {
	const read = (value) => {
		const { key, refusal } = readSettings({ GRIPFORGE_API_KEY: value })
		return [key, refusal]
	}
	for (const value of [undefined, '', '  ', '${GRIPFORGE_API_KEY}', '${env:GRIPFORGE_API_KEY}'])
		assert.deepEqual(read(value), [null, 'auth.missing'])
	assert.deepEqual(read(` ${KEY}\n`), [KEY, null])
	for (const value of ['gf_…', `${KEY} ${KEY}`, 'short'])
		assert.deepEqual(read(value), [null, 'auth.invalid'])
})

test('settings: the studio window has a default place, another one, or is turned off', () => {
	const read = (env) => readSettings(env).studioWindow
	const usual = read({})
	assert.ok(isAbsolute(usual))
	assert.match(usual, /gripforge.bin.gripforge-studio-window(?:\.exe)?$/)
	assert.equal(read({ GRIPFORGE_STUDIO_WINDOW: ' ', XDG_DATA_HOME: 'relative' }), usual)
	assert.equal(read({ GRIPFORGE_STUDIO_WINDOW: ' /a/window ' }), '/a/window')
	assert.equal(read({ GRIPFORGE_STUDIO_WINDOW: 'Off' }), null)
	// Asked for by the user only.
	assert.equal(readSettings({}).studioGpu, null)
	assert.equal(readSettings({ GRIPFORGE_STUDIO_GPU: ' NVIDIA ' }).studioGpu, 'nvidia')
})

test('settings: the pages of another server are those of the origin that the user gives', () => {
	const read = (value) => readSettings({ GRIPFORGE_STUDIO_ORIGIN: value }).studioOrigin
	assert.equal(readSettings({}).studioOrigin, null)
	assert.equal(read(' https://embed.example.com/ '), 'https://embed.example.com')
	assert.equal(read('http://embed.localhost:3000'), 'http://embed.localhost:3000')
	for (const refused of [
		'http://embed.example.com',
		'http://localhost.example.com',
		'https://SECRET@embed.example.com',
		'https://embed.example.com/SECRET',
		'https://embed.example.com/?SECRET',
		'SECRET'
	])
		assert.throws(
			() => read(refused),
			(error) => error instanceof SettingsError && !error.message.includes('SECRET')
		)
	// They would have nowhere to go.
	const headers = { GRIPFORGE_STUDIO_HEADERS: 'X-Key: SECRET' }
	assert.throws(
		() => readSettings(headers),
		(error) => error instanceof SettingsError && !error.message.includes('SECRET')
	)
	const both = { ...headers, GRIPFORGE_STUDIO_ORIGIN: 'https://embed.example.com' }
	assert.ok(!JSON.stringify(readSettings(both)).includes('SECRET'))
})

test('settings: the key never goes to a name that only a browser keeps on the computer', () => {
	assert.throws(
		() => readSettings({ GRIPFORGE_API_URL: 'http://embed.localhost:3000' }),
		SettingsError
	)
})

test('settings: the files of the window go to a complete path, or nowhere', () => {
	const read = (value) => readSettings({ GRIPFORGE_STUDIO_DOWNLOADS: value }).studioDownloads
	assert.deepEqual([read(undefined), read(' '), read('OFF')], [null, null, 'off'])
	assert.equal(read(' /a/folder '), '/a/folder')
	assert.throws(() => read('folder'), SettingsError)
})

test('settings: the SDK has a usual place and channel, or the ones that are given', () => {
	const usual = readSettings({})
	assert.equal(usual.sdkAddress.href, DEFAULT_SDK_ADDRESS)
	assert.match(usual.sdkFolder, /gripforge.sdk$/)
	assert.ok(isAbsolute(usual.sdkFolder))
	const read = (value) => readSettings({ GRIPFORGE_SDK_URL: value }).sdkAddress.href
	assert.equal(read('http://localhost:3000/sdk'), 'http://localhost:3000/sdk/')
	for (const value of ['http://gripforge.ai/sdk/', 'data:,sdk', 'https://gripforge.ai/sdk/?a'])
		assert.throws(() => read(value), SettingsError, value)
	assert.equal(readSettings({ GRIPFORGE_SDK_DIR: usual.sdkFolder }).sdkFolder, usual.sdkFolder)
	assert.throws(() => readSettings({ GRIPFORGE_SDK_DIR: 'sdk' }), SettingsError)
})

test('the key is sent to the configured origin, and to no other one', async (t) => {
	const seen = []
	const http = createServer((request, response) => {
		seen.push(request.headers.authorization)
		response.writeHead(302, { location: '/next' }).end()
	}).listen(0, '127.0.0.1')
	await once(http, 'listening')
	t.after(() => http.close())
	const { port } = http.address()
	const address = new URL(`http://127.0.0.1:${port}/mcp`)
	const client = createHttpClient({ address, key: KEY }, 'test')
	assert.equal((await client.fetch(address)).status, 302)
	// Another host name is another origin, even when it is the same machine.
	await client.fetch(`http://localhost:${port}/mcp`)
	await createHttpClient({ address, key: null }, 'test').fetch(address)
	assert.deepEqual(seen, [`Bearer ${KEY}`, undefined, undefined])
})

test('a signed address never gets the key, and must be encrypted or on this computer', async (t) => {
	const seen = []
	const http = createServer((request, response) => {
		seen.push(request.headers.authorization)
		response.end()
	}).listen(0, '127.0.0.1')
	await once(http, 'listening')
	t.after(() => http.close())
	const address = new URL(`http://127.0.0.1:${http.address().port}/mcp`)
	const local = createHttpClient({ address, key: KEY }, 'test')
	assert.equal((await local.fetchSigned(address.href)).status, 200)
	assert.deepEqual(seen, [undefined])

	const hosted = createHttpClient({ address: new URL(DEFAULT_ADDRESS), key: KEY }, 'test')
	for (const [client, wrong] of [
		[local, 'http://media.gripforge.ai/file'],
		[local, 'data:,file'],
		[local, 'file'],
		[local, 'https://media.gripforge.ai/file'.replace('//', '//user@')],
		// What the hosted server gives must not reach the services of the computer.
		[hosted, address.href]
	])
		await assert.rejects(
			client.fetchSigned(wrong),
			(error) => error instanceof UnsafeAddressError && !error.message.includes(wrong),
			wrong
		)
	assert.equal(seen.length, 1)

	// A public file, such as an archive of the SDK: the same rule for the key.
	assert.equal((await hosted.fetchPublic(address)).status, 200)
	assert.deepEqual(seen, [undefined, undefined])
	for (const wrong of ['http://media.gripforge.ai/file', 'data:,file'])
		await assert.rejects(hosted.fetchPublic(new URL(wrong)), UnsafeAddressError, wrong)
})

test('an error that cannot be explained becomes service.no_answer', () => {
	const errorOf = (failure) => contractFailure(readManifest(), failure).structuredContent.error
	const unknown = errorOf({ code: 'new.code', message: 'Something new.' })
	assert.equal(unknown.code, 'service.no_answer')
	assert.match(unknown.message, /\(new\.code\)$/)
	// "Wait {retry_after_s} seconds" cannot be said without the number.
	assert.equal(errorOf({ code: 'rate.limited', message: 'Slow.' }).code, 'service.no_answer')
	const limited = errorOf({ code: 'rate.limited', message: 'Slow.', retry_after_s: 3 })
	assert.match(limited.how_to_fix, /^Wait 3 seconds/)
})

test('an error that this version does not know keeps what the server says of it', () => {
	const errorOf = (failure) => contractFailure(readManifest(), failure).structuredContent.error
	const said = { code: 'new.code', message: 'Something new.', how_to_fix: 'Do this.' }
	const more = { url: 'https://gripforge.ai/', fields: { '/a': ['b'] } }
	assert.deepEqual(errorOf({ ...said, ...more }), { ...said, ...more })
	// The server may be newer than the package: its instruction wins.
	assert.equal(errorOf({ ...said, code: 'job.not_found' }).how_to_fix, 'Do this.')
	const otherwise = { code: 'auth.invalid' }
	assert.equal(errorOf({ code: 'new.code', message: 'New.', otherwise }).code, 'auth.invalid')
	assert.equal(errorOf({ ...said, otherwise }).code, 'new.code')
})
