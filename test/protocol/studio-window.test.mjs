// studio_open through the published program: the page in a window of this computer, or the link and why. The
// window is a fake program, started for real.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import {
	appendFileSync,
	chmodSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync
} from 'node:fs'
import { createServer } from 'node:net'
import { join } from 'node:path'
import { homedir, tmpdir } from 'node:os'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import {
	createClosedWindows,
	createOpenStudio,
	createStudioWindow,
	downloadsFolder,
	hasGraphicalSession,
	LIMITS
} from '#mcp/studio/index.js'
import { readManifest, startFakeBackend } from '#support/fake-backend/index.mjs'
import {
	examined,
	failure,
	fakeStudioWindow,
	isRunning,
	loaded,
	OPENED
} from '#support/fake-studio-window.mjs'
import { connectProgram, fakeScreen, leaveDuringCall } from '#support/mcp-client.mjs'

const SCREEN = await fakeScreen()
const KEY = ['gf', 'test', 'only'].join('_')
const real = readManifest()
const manifest = {
	...real,
	tools: real.tools.map((tool) => ({ ...tool, availability: 'stable' }))
}
const URL_OF_PAGE = 'https://embed.gripforge.ai/embed/studio/a/?token=SECRET'
/** What the hosted server answers. */
const ANSWER = {
	job: { id: 'stu_1', kind: 'studio', status: 'waiting_user', progress: null },
	url: URL_OF_PAGE,
	opened: 'link',
	expires_at: '2026-12-23T10:00:00Z',
	warnings: [{ code: 'studio.said_by_server', message: 'Before.', how_to_fix: 'Nothing.' }]
}
/** The same work, once the user has saved. */
const SAVED = { job: { ...ANSWER.job, status: 'succeeded', progress: 100 }, warnings: [] }
const CALL = { name: 'studio_open', arguments: { asset_id: 'a' } }

async function backendFor(t, answer = ANSWER, answers = {}) {
	const backend = await startFakeBackend({
		manifest,
		keys: { [KEY]: ['read', 'write'] },
		answers: { studio_open: () => answer, job_get: () => SAVED, ...answers }
	})
	t.after(() => backend.close())
	return backend
}
const env = (url, program) => ({
	DISPLAY: SCREEN,
	GRIPFORGE_API_URL: url,
	GRIPFORGE_API_KEY: KEY,
	GRIPFORGE_STUDIO_WINDOW: program
})

const linuxOnly = { skip: process.platform !== 'linux' }

/** Calls studio_open with this value of GRIPFORGE_STUDIO_WINDOW. */
async function openWith(t, program, answer, more = {}, answers = {}) {
	const { url } = await backendFor(t, answer, answers)
	const variables = { ...env(url, program), ...more }
	const { client, journal } = await connectProgram(t, { env: variables, manifest })
	// Listed, whatever is missing for the window. With the list in hand, the client checks the result against the
	// outputSchema, and connectProgram against the whole form.
	const { tools } = await client.listTools()
	assert.ok(tools.some(({ name }) => name === 'studio_open'))
	const { isError, content, structuredContent } = await client.callTool(CALL)
	assert.ok(!journal().includes('SECRET'), 'the address is in the journal')
	if (!isError)
		assert.deepEqual(
			content.map(({ text }) => JSON.parse(text)),
			[structuredContent]
		)
	return { client, output: structuredContent }
}

/** The link, the answer of the server untouched, and one more warning. @returns that warning */
function linkOf(output) {
	const { warnings, ...rest } = output
	const { warnings: before, ...expected } = ANSWER
	assert.deepEqual(rest, expected)
	assert.deepEqual(warnings.slice(0, -1), before)
	assert.match(warnings.at(-1).how_to_fix, /^Give "url" to the user/)
	return warnings.at(-1)
}

test('the page opens in a window, and the rest of the answer does not change', async (t) => {
	const window = fakeStudioWindow(t, { lines: [OPENED, loaded()], stays: true })
	const { client, output } = await openWith(t, window.path)
	assert.deepEqual(output, { ...ANSWER, opened: 'window' })
	const [{ args, env: variables, input, pid }] = window.journal()
	assert.equal(input, `${URL_OF_PAGE}\n`)
	assert.deepEqual(args.slice(0, 4), ['open', '--url-stdin', '--close-with-stdin', '--json'])
	assert.ok(!JSON.stringify([args, variables]).includes('SECRET'))
	assert.ok(!JSON.stringify(variables).includes(KEY), 'the window has the key')
	assert.ok(isRunning(pid))

	await client.close()
	await window.until(({ ended }) => ended)
	for (let i = 0; i < 100 && isRunning(pid); i++) await setTimeout(50)
	assert.ok(!isRunning(pid), 'the window outlives the client')
})

test('what was saved before the window was closed is not lost', async (t) => {
	const window = fakeStudioWindow(t, {
		lines: [OPENED, loaded(), { type: 'closed', by: 'user' }]
	})
	const { client, output } = await openWith(t, window.path)
	assert.equal(output.opened, 'window')
	await window.until(({ pid }) => pid && !isRunning(pid))
	const input = { job_id: output.job.id }
	const { structuredContent } = await client.callTool({ name: 'job_get', arguments: input })
	assert.deepEqual(structuredContent, SAVED)
})

test('a window closed by the system ends the work, as its own button does', async (t) => {
	const window = fakeStudioWindow(t, {
		lines: [OPENED, loaded(), { type: 'closed', by: 'user' }]
	})
	const next = { tool: 'job_get', args: { job_id: 'stu_1' } }
	const waiting = { ...ANSWER.job, poll_after_s: 5, next }
	const other = { ...waiting, id: 'stu_2' }
	const { client } = await openWith(
		t,
		window.path,
		ANSWER,
		{},
		{
			job_get: () => ({ job: waiting, warnings: [] }),
			job_list: () => ({ jobs: [waiting, other], next_cursor: null, warnings: [] })
		}
	)
	await window.until(({ pid }) => pid && !isRunning(pid))
	const read = async (name, input = {}) => {
		const { content, structuredContent } = await client.callTool({ name, arguments: input })
		assert.deepEqual(JSON.parse(content[0].text), structuredContent)
		return structuredContent
	}
	// Maybe something is still being saved.
	assert.deepEqual((await read('job_get', { job_id: 'stu_1' })).job, waiting)
	await setTimeout(10_500)
	const over = { ...waiting, status: 'cancelled', poll_after_s: null, next: null }
	assert.deepEqual((await read('job_get', { job_id: 'stu_1' })).job, over)
	assert.deepEqual((await read('job_list')).jobs, [over, other])
})

test('the word of the server comes first, and an open window is still waited for', async () => {
	const closed = createClosedWindows(0)
	const answer = (status) => {
		const structuredContent = { job: { ...ANSWER.job, status }, warnings: [] }
		return { content: [], structuredContent }
	}
	const read = (status) => closed.settle(answer(status)).structuredContent.job.status
	closed.follow('stu_2', Promise.resolve())
	closed.follow('stu_1', new Promise(() => {}))
	await setTimeout(1)
	assert.equal(read('waiting_user'), 'waiting_user')
	closed.follow('stu_1', Promise.resolve())
	await setTimeout(1)
	assert.equal(read('waiting_user'), 'cancelled')
	for (const status of ['succeeded', 'failed', 'cancelled']) assert.equal(read(status), status)
	const error = { ...answer('waiting_user'), isError: true }
	assert.equal(closed.settle(error), error)
})

test('a studio that starts on a tab for the site opens on one that a window shows', async (t) => {
	const onSite = (path) => ({
		...ANSWER,
		job: null,
		url: new URL(path, 'https://gripforge.ai/').href,
		expires_at: null
	})
	const window = fakeStudioWindow(t, { lines: [OPENED, loaded()], stays: true })
	const asked = []
	const open = async (path, input = {}, second = ANSWER) => {
		asked.length = 0
		const studio = createOpenStudio({
			manifest,
			program: window.path,
			window: { ...windowOf(window), open: async () => ({ inWindow: true, ended: never }) }
		})
		const ask = async (args) => {
			asked.push(args)
			const answer = asked.length > 1 ? second : onSite(path)
			if (!answer) throw new Error('refused')
			return { content: [], structuredContent: answer, isError: Boolean(answer.error) }
		}
		const call = { asset_id: 'a', ...input }
		return (await studio(ask, call, new AbortController().signal)).structuredContent
	}
	const never = new Promise(() => {})
	for (const path of [
		'/studios/hud/a/request/',
		'/fr/studios/hud/a/request/',
		'/studios/hud/a'
	]) {
		assert.deepEqual((await open(path)).job, ANSWER.job, path)
		assert.deepEqual(asked, [{ asset_id: 'a' }, { asset_id: 'a', tab: 'settings' }])
	}
	// The tab of the agent is kept, and so is the first answer when the other one is no better.
	assert.equal((await open('/studios/hud/a/request/', { tab: 'request' })).job, null)
	assert.equal(asked.length, 1)
	assert.equal((await open('/account/')).job, null)
	assert.equal(asked.length, 1)
	for (const second of [null, { error: {} }, onSite('/elsewhere')]) {
		const { url } = await open('/studios/hud/a/request/', {}, second)
		assert.equal(url, 'https://gripforge.ai/studios/hud/a/request/')
	}
})

test('without the program, the link is given with the reason', async (t) => {
	const absent = join(import.meta.dirname, 'absent')
	const missing = linkOf((await openWith(t, absent)).output)
	assert.equal(missing.code, 'studio.window_missing')
	assert.ok(missing.message.includes(absent))
	assert.match(missing.how_to_fix, /GRIPFORGE_STUDIO_WINDOW/)
	// A name alone would be looked for in every folder of the system.
	const relative = linkOf((await openWith(t, 'node')).output)
	assert.equal(relative.code, 'studio.window_missing')
	assert.match(relative.message, /complete path/)
})

test('without a browser, the user gets the advice of the program, and nothing is downloaded', async (t) => {
	const advice = 'With the agreement of the user, run "browser install --accept-download".'
	const window = fakeStudioWindow(t, { lines: [failure('browser.missing', advice)] })
	const warning = linkOf((await openWith(t, window.path)).output)
	assert.equal(warning.code, 'studio.browser_missing')
	assert.ok(warning.how_to_fix.includes(window.path))
	assert.ok(warning.how_to_fix.endsWith(advice))
	assert.match(warning.how_to_fix, /install nothing without their agreement/)
	// Started once, to open: never to install.
	const started = window.journal().filter(({ args }) => args)
	assert.deepEqual(
		started.map(({ args }) => args[0]),
		['open']
	)
})

test('the window can be turned off', async (t) => {
	for (const value of ['off', ' OFF ']) {
		const warning = linkOf((await openWith(t, value)).output)
		assert.equal(warning.code, 'studio.window_off')
	}
})

const reasons = {
	'no graphical session': [[failure('display.missing')], 'studio.display_missing', /DISPLAY/],
	'a page that is not embedded': [
		[failure('address.origin_refused')],
		'studio.window_refused',
		/signed in/
	],
	'a browser that stops': [
		[OPENED, failure('browser.crashed')],
		'studio.window_failed',
		/call studio_open again/
	],
	'a page that refuses the link': [
		[OPENED, loaded(403)],
		'studio.window_failed',
		/call studio_open again/
	],
	'a program that says nothing': [[], 'studio.window_failed', /" doctor/]
}
for (const [name, [lines, code, fix]] of Object.entries(reasons)) {
	test(`${name}: the link is given with the reason`, async (t) => {
		const window = fakeStudioWindow(t, { lines })
		const warning = linkOf((await openWith(t, window.path)).output)
		assert.equal(warning.code, code)
		assert.match(warning.how_to_fix, fix)
		assert.ok(!JSON.stringify(warning).includes('SECRET'))
	})
}

// The fake program ends by itself once it has spoken, maybe while the test stops it. An error there would also skip the
// rest of the cleaning, and the test would never end.
for (const [code, isFine] of [
	['ESRCH', true],
	['EPERM', false]
]) {
	test(`the fake window is cleaned when stopping it gives ${code}`, (t) => {
		const cleaning = []
		const window = fakeStudioWindow({ after: (clean) => cleaning.push(clean) }, { lines: [] })
		appendFileSync(`${window.path}.log`, `${JSON.stringify({ pid: process.pid })}\n`)
		// Still there when asked, and gone when stopped.
		t.mock.method(process, 'kill', (pid, signal) => {
			if (signal === 0) return true
			throw Object.assign(new Error(`kill ${code}`), { code })
		})
		const clean = () => cleaning.forEach((step) => step())
		if (isFine) clean()
		else assert.throws(clean, { code })
		assert.ok(!existsSync(window.path))
	})
}

test('a page where the user signs in stays a link, with what the server says of it', async (t) => {
	const answer = {
		job: null,
		url: 'https://gripforge.ai/studio/a',
		opened: 'link',
		expires_at: null,
		warnings: [{ code: 'page.login_required', message: 'Sign in.', how_to_fix: 'Give "url".' }]
	}
	const window = fakeStudioWindow(t, { lines: [failure('address.origin_refused')] })
	const { warnings, ...rest } = (await openWith(t, window.path, answer)).output
	const { warnings: before, ...expected } = answer
	assert.deepEqual(rest, expected)
	assert.deepEqual(warnings.slice(0, -1), before)
	assert.equal(warnings.at(-1).code, 'studio.window_refused')
})

test('a file that cannot be started gives the link', async (t) => {
	const window = fakeStudioWindow(t, { lines: [] })
	chmodSync(window.path, 0o644)
	const warning = linkOf((await openWith(t, window.path)).output)
	assert.equal(warning.code, 'studio.window_failed')
	assert.ok(warning.message.includes(`chmod +x "${window.path}"`))
})

test('an error of the server goes through, and opens nothing', async (t) => {
	const window = fakeStudioWindow(t, { lines: [OPENED, loaded()], stays: true })
	const { output } = await openWith(t, window.path, { error: { code: 'asset.not_found' } })
	assert.equal(output.error.code, 'asset.not_found')
	assert.deepEqual(window.journal(), [])
})

test('the client leaves while the window opens: even a deaf program is stopped, but not too early', async (t) => {
	const window = fakeStudioWindow(t, { lines: [], deaf: true })
	const { url } = await backendFor(t)
	const asked = window.until(({ pid }) => pid)
	const variables = env(url, window.path)
	const leaving = { env: variables, manifest, call: CALL, asked, limit: 30_000 }
	const ended = leaveDuringCall(t, leaving)
	const { pid } = await asked
	const start = performance.now()
	assert.deepEqual(await ended, [0, null])
	assert.ok(!isRunning(pid))
	// The real one may need 12 seconds to close its browser and delete the profile.
	assert.ok(performance.now() - start > 12_000, 'killed while it may still be cleaning')
})

test('an open window does not keep the program there once the client has left', async (t) => {
	const window = fakeStudioWindow(t, { lines: [OPENED, loaded()], stays: true })
	const { url } = await backendFor(t)
	// Time for the answer: the call is over, and only the window is left.
	const asked = window.until(({ pid }) => pid).then(() => setTimeout(1000))
	const variables = env(url, window.path)
	assert.deepEqual(await leaveDuringCall(t, { env: variables, manifest, call: CALL, asked }), [
		0,
		null
	])
	await window.until(({ ended }) => ended)
})

/** The same window inside the test, to choose how long it waits. */
const windowOf = ({ path }) =>
	createStudioWindow({ program: path, env: process.env, allowLocal: false })
const PAGE = new URL(URL_OF_PAGE)

test('a slow page is in a window all the same; a program that shows none is stopped', async (t) => {
	const never = new AbortController().signal
	const slow = fakeStudioWindow(t, { lines: [OPENED], stays: true })
	const window = windowOf(slow)
	assert.equal((await window.open(PAGE, 2000, never)).inWindow, true)
	window.close()
	await slow.until(({ ended }) => ended)
	assert.equal((await window.open(PAGE, 2000, never)).inWindow, false)

	const silent = fakeStudioWindow(t, { lines: [], stays: true })
	const { inWindow, detail } = await windowOf(silent).open(PAGE, 2000, never)
	assert.deepEqual([inWindow, detail], [false, 'the browser had not started after 2 seconds'])
	await silent.until(({ ended }) => ended)
})

test('a browser that starts slowly is waited for, longer than a page', async (t) => {
	const { signal } = new AbortController()
	const slow = { lines: [OPENED, loaded()], stays: true, starting: 1500 }
	const early = await windowOf(fakeStudioWindow(t, slow)).open(PAGE, 500, signal)
	assert.match(early.detail, /^the browser had not started/)
	assert.equal(
		(await windowOf(fakeStudioWindow(t, slow)).open(PAGE, 500, signal, 10_000)).inWindow,
		true
	)
})

test('studio_open waits for a window that starts slowly, longer than for its page', async (t) => {
	const slow = fakeStudioWindow(t, { lines: [OPENED, loaded()], stays: true, starting: 1500 })
	const openStudio = createOpenStudio({
		manifest,
		program: slow.path,
		window: windowOf(slow),
		limits: { start: 10_000, open: 500, call: 20_000 }
	})
	const { structuredContent } = await openStudio(
		async () => ({ content: [], structuredContent: ANSWER }),
		CALL.arguments,
		new AbortController().signal
	)
	assert.equal(structuredContent.opened, 'window')
})

test('the window is given more time than the program gives its browser, within one call', () => {
	const source = readFileSync(
		fileURLToPath(import.meta.resolve('#studio-window/src/window.rs')),
		'utf8'
	)
	const [, seconds] = source.match(/const START: Duration = Duration::from_secs\((\d+)\)/)
	assert.ok(LIMITS.start > Number(seconds) * 1000)
	assert.ok(LIMITS.start + LIMITS.open < LIMITS.call)
})

test('a call that is cancelled closes the window that was opening', async (t) => {
	const program = fakeStudioWindow(t, { lines: [OPENED], stays: true })
	const call = new AbortController()
	const opening = windowOf(program).open(PAGE, 10_000, call.signal)
	await program.until(({ pid }) => pid)
	call.abort()
	assert.equal((await opening).inWindow, false)
	await program.until(({ ended }) => ended)
})

test('a program that takes its time to delete the profile is not killed', async (t) => {
	const program = fakeStudioWindow(t, {
		lines: [OPENED, loaded(403)],
		stays: true,
		cleaning: 4000
	})
	const { signal } = new AbortController()
	assert.equal((await windowOf(program).open(PAGE, 5000, signal)).detail, 'HTTP 403')
	await program.until(({ cleaned }) => cleaned)
})

test('a slow server and a silent window: the link is given before the client gives up', async (t) => {
	const silent = fakeStudioWindow(t, { lines: [], stays: true })
	const openStudio = createOpenStudio({
		manifest,
		program: silent.path,
		window: windowOf(silent),
		limits: { start: 30_000, open: 30_000, call: 2000 }
	})
	const start = performance.now()
	const { structuredContent } = await openStudio(
		async () => {
			await setTimeout(1000)
			return { content: [], structuredContent: ANSWER }
		},
		CALL.arguments,
		new AbortController().signal
	)
	assert.ok(performance.now() - start < 10_000, 'the call is too long')
	assert.equal(linkOf(structuredContent).code, 'studio.window_failed')
	await silent.until(({ ended }) => ended)
})

test('a page of this computer is admitted only when the server is there too', async (t) => {
	const { signal } = new AbortController()
	const local = 'http://localhost:3000/embed?token=SECRET'
	for (const [allowLocal, page, expected] of [
		[true, local, ['--allow-local-origin', 'http://localhost:3000']],
		[
			true,
			'http://embed.localhost:3000/a',
			['--allow-local-origin', 'http://embed.localhost:3000']
		],
		[true, 'http://localhost.example.com/a', []],
		[false, local, []],
		// The real program refuses this option for another origin.
		[true, URL_OF_PAGE, []]
	]) {
		const program = fakeStudioWindow(t, { lines: [OPENED, loaded()], stays: true })
		const window = createStudioWindow({ program: program.path, env: process.env, allowLocal })
		await window.open(new URL(page), 5000, signal)
		window.close()
		assert.deepEqual(program.journal()[0].args.slice(4), expected)
	}
})

test('another server is named by the user only, and its headers are never an argument', async (t) => {
	const window = fakeStudioWindow(t, { lines: [OPENED, loaded()], stays: true })
	const headers = 'X-Key: HIDDEN'
	const elsewhere = { ...ANSWER, url: 'https://embed.example.com/embed/a?token=SECRET' }
	const optionsWith = async (more) => {
		await openWith(t, window.path, elsewhere, { GRIPFORGE_STUDIO_DOWNLOADS: 'off', ...more })
		const { args, env: variables } = window.journal().findLast((event) => event.args)
		assert.ok(!args.join(' ').includes('HIDDEN'))
		assert.equal(variables.GRIPFORGE_STUDIO_HEADERS, more.GRIPFORGE_STUDIO_HEADERS)
		return args.slice(4)
	}
	// Whatever the server answers.
	assert.deepEqual(await optionsWith({}), [])
	const chosen = { GRIPFORGE_STUDIO_ORIGIN: 'https://embed.example.com' }
	const options = ['--allow-origin', 'https://embed.example.com']
	assert.deepEqual(await optionsWith(chosen), options)
	assert.deepEqual(await optionsWith({ ...chosen, GRIPFORGE_STUDIO_HEADERS: headers }), options)

	const refusing = fakeStudioWindow(t, { lines: [failure('usage.invalid')] })
	const more = { ...chosen, GRIPFORGE_STUDIO_HEADERS: headers }
	const warning = linkOf((await openWith(t, refusing.path, ANSWER, more)).output)
	assert.match(warning.message, /GRIPFORGE_STUDIO_HEADERS/)
	assert.ok(!JSON.stringify(warning).includes('HIDDEN'))
})

test('files are saved in the downloads of the user, elsewhere, or nowhere', async (t) => {
	const window = fakeStudioWindow(t, { lines: [OPENED, loaded()], stays: true })
	const folder = mkdtempSync(join(tmpdir(), 'home-'))
	t.after(() => rmSync(folder, { recursive: true, force: true }))
	const optionsWith = async (value) => {
		const more = { HOME: folder, GRIPFORGE_STUDIO_DOWNLOADS: value }
		await openWith(t, window.path, ANSWER, more)
		return window
			.journal()
			.findLast((event) => event.args)
			.args.slice(4)
	}
	const usual = join(folder, 'Downloads', 'GripForge')
	if (process.platform !== 'win32')
		assert.deepEqual(await optionsWith(''), ['--download-dir', usual])
	assert.deepEqual(await optionsWith('Off'), [])
	assert.deepEqual(await optionsWith(folder), ['--download-dir', folder])
	assert.ok(!existsSync(usual), 'nothing is made before there is a file')
})

test('on Linux, the downloads have the name that the desktop gives', linuxOnly, (t) => {
	const folder = mkdtempSync(join(tmpdir(), 'config-'))
	t.after(() => rmSync(folder, { recursive: true, force: true }))
	const read = () => downloadsFolder({ XDG_CONFIG_HOME: folder })
	const usual = join(homedir(), 'Downloads', 'GripForge')
	assert.equal(read(), usual)
	mkdirSync(folder, { recursive: true })
	for (const [value, expected] of [
		['$HOME/Téléchargements', join(homedir(), 'Téléchargements', 'GripForge')],
		['/data/files/', '/data/files/GripForge'],
		['$HOME/', usual],
		['relative', usual]
	]) {
		writeFileSync(join(folder, 'user-dirs.dirs'), `# Said\nXDG_DOWNLOAD_DIR="${value}"\n`)
		assert.equal(read(), expected)
	}
})

test('the graphics card is the one that the user asked for, and nothing is said otherwise', async (t) => {
	const window = fakeStudioWindow(t, { lines: [OPENED, loaded()], stays: true })
	const cardWith = async (value) => {
		const more = { GRIPFORGE_STUDIO_GPU: value, GRIPFORGE_STUDIO_DOWNLOADS: 'off' }
		const { output } = await openWith(t, window.path, ANSWER, more)
		assert.equal(output.opened, 'window')
		const { args } = window.journal().findLast((event) => event.args)
		return args.slice(4)
	}
	assert.deepEqual(await cardWith(''), [])
	assert.deepEqual(await cardWith(' NVIDIA '), ['--gpu', 'nvidia'])
	assert.deepEqual(await cardWith('integrated'), ['--gpu', 'integrated'])
})

test('a card that cannot be used gives the link, and says which setting to change', async (t) => {
	const window = fakeStudioWindow(t, { lines: [failure('gpu.unavailable')] })
	for (const [value, starts] of [
		['--url-file', 0],
		['nvidia', 1]
	]) {
		const { output } = await openWith(t, window.path, ANSWER, { GRIPFORGE_STUDIO_GPU: value })
		const warning = linkOf(output)
		assert.equal(warning.code, 'studio.window_failed')
		assert.match(warning.message, /GRIPFORGE_STUDIO_GPU/)
		assert.equal(window.journal().filter(({ args }) => args).length, starts)
	}
})

test('without a graphical session, no studio tool is there, nothing is started, and the rest works', async (t) => {
	const window = fakeStudioWindow(t, { lines: [OPENED, loaded()], stays: true })
	const backend = await backendFor(t)
	const variables = { ...env(backend.url, window.path), DISPLAY: '' }
	for (const more of [
		{},
		// A session that is announced and gone.
		{ DISPLAY: ':54321', WAYLAND_DISPLAY: 'absent', XDG_RUNTIME_DIR: tmpdir() },
		// The list of this package, given when there is no key.
		{ GRIPFORGE_API_KEY: '' }
	]) {
		const { client, journal } = await connectProgram(t, {
			env: { ...variables, ...more },
			manifest
		})
		const names = (await client.listTools()).tools.map(({ name }) => name)
		assert.deepEqual(
			names.filter((name) => name.startsWith('studio_')),
			[]
		)
		const hidden = new Set(manifest.tools.flatMap(({ hides = [] }) => hides))
		const expected = manifest.tools.filter(
			({ name, category }) => category !== 'studios' && !hidden.has(name)
		)
		assert.deepEqual(names.sort(), expected.map(({ name }) => name).sort())
		await assert.rejects(client.callTool(CALL), /Unknown tool: studio_open/)
		assert.match(journal(), /no graphical session/)
		if (!('GRIPFORGE_API_KEY' in more)) {
			const input = { job_id: 'stu_1' }
			const { structuredContent } = await client.callTool({
				name: 'job_get',
				arguments: input
			})
			assert.deepEqual(structuredContent, SAVED)
		}
	}
	assert.deepEqual(window.journal(), [])
})

test('every studio tool of the contract is recognised by its name', () => {
	for (const { name, category } of real.tools)
		assert.equal(name.startsWith('studio_'), category === 'studios', name)
})

test('a graphical session counts only when its server answers', async (t) => {
	const folder = mkdtempSync(join(tmpdir(), 'display-'))
	t.after(() => rmSync(folder, { recursive: true, force: true }))
	const linux = (variables) => hasGraphicalSession(variables, null, 'linux')
	const wayland = { XDG_RUNTIME_DIR: folder, WAYLAND_DISPLAY: 'here' }
	assert.equal(await linux({}), false)
	assert.equal(await linux({ DISPLAY: 'nonsense' }), false)
	assert.equal(await linux(wayland), false)
	const servers = ['here', 'wayland-0'].map((name) =>
		createServer((socket) => socket.destroy()).listen(join(folder, name))
	)
	t.after(() => servers.forEach((server) => server.close()))
	assert.equal(await linux(wayland), true)
	assert.equal(await linux({ WAYLAND_DISPLAY: join(folder, 'here') }), true)
	assert.equal(await linux({ XDG_RUNTIME_DIR: folder }), true)
	assert.equal(await linux({ WAYLAND_DISPLAY: 'here' }), false)
})

/** Listens there until the end of the test, or until it is closed. */
async function listening(t, ...where) {
	const server = createServer((socket) => socket.destroy()).listen(...where)
	await once(server, 'listening')
	t.after(() => server.close())
	return { server, close: () => new Promise((closed) => server.close(closed)) }
}
const seesX11 = (DISPLAY) => hasGraphicalSession({ DISPLAY }, null, 'linux')

// Such a name leaves no file, and only exists on Linux.
test('an X11 server of this computer counts as long as it answers', linuxOnly, async (t) => {
	const number = 1_000_000 + process.pid
	const names = [`:${number}`, `:${number}.0`, `unix:${number}`, `here/unix:${number}`]
	const see = () => Promise.all(names.map(seesX11))
	assert.deepEqual(await see(), [false, false, false, false])
	const { close } = await listening(t, `\0/tmp/.X11-unix/X${number}`)
	assert.deepEqual(await see(), [true, true, true, true])
	await close()
	assert.deepEqual(await see(), [false, false, false, false])
})

test('an X11 server of the network counts as long as it answers', async (t) => {
	const { server, close } = await listening(t, 0, '127.0.0.1')
	const number = server.address().port - 6000
	const names = [`127.0.0.1:${number}.0`, `tcp/127.0.0.1:${number}`]
	const see = () => Promise.all(names.map(seesX11))
	assert.deepEqual(await see(), [true, true])
	// The remote shell is closed, and its DISPLAY is still there.
	await close()
	assert.deepEqual(await see(), [false, false])
	assert.equal(await seesX11('127.0.0.1:99999999'), false)
})

test('on Windows and macOS, the program of the window says whether there is a session', async (t) => {
	for (const [scenario, expected] of [
		[{ lines: [examined(false)] }, false],
		[{ lines: [examined(true)] }, true],
		// It cannot tell: the tools stay, and a call says why there is no window.
		[{ lines: [] }, true],
		[{ lines: [failure('usage.invalid')] }, true],
		[{ lines: [], stays: true }, true]
	]) {
		const program = fakeStudioWindow(t, scenario)
		const window = createStudioWindow({
			program: program.path,
			env: { ...process.env, GRIPFORGE_API_KEY: KEY },
			allowLocal: false
		})
		const see = () => hasGraphicalSession({}, window, 'win32', async () => 'nonsense')
		assert.equal(await see(), expected)
		const [{ args, env: variables, pid }, ...others] = program.journal()
		assert.deepEqual([args, others], [['doctor', '--json'], []])
		assert.ok(!JSON.stringify(variables).includes(KEY), 'the program has the key')
		assert.ok(!isRunning(pid), 'the program is left running')
	}
	const nobody = () => assert.fail('the system is asked for nothing')
	const told = { findsSession: async () => false }
	assert.equal(await hasGraphicalSession({}, told, 'win32', nobody), false)
	const never = { findsSession: () => assert.fail('asked for nothing') }
	for (const platform of ['win32', 'darwin']) {
		const remote = { SSH_CONNECTION: 'a 1 b 22' }
		assert.equal(await hasGraphicalSession(remote, never, platform, nobody), false)
	}
	// Linux needs nobody.
	assert.equal(await hasGraphicalSession({}, never, 'linux'), false)
})

test('on Windows and macOS, the system tells it when the window is off, or its program is not there', async () => {
	const absent = createStudioWindow({
		program: join(import.meta.dirname, 'absent'),
		env: process.env,
		allowLocal: false
	})
	const process4 = (session, number) =>
		`\r\n"node.exe","4","${session}","${number}","50 000 K"\r\n`
	for (const [platform, answer, expected] of [
		['darwin', 'Aqua\n', true],
		['darwin', 'Background\n', false],
		['darwin', 'System\n', false],
		['win32', process4('Console', 1), true],
		['win32', process4('RDP-Tcp#3', 2), true],
		['win32', process4('Services', 0), false],
		// Nobody can tell: the tools stay.
		['darwin', '', true],
		['win32', 'INFO: No tasks are running.', true],
		['darwin', null, true],
		['win32', null, true]
	])
		for (const window of [null, absent]) {
			const asked = []
			const ask = async (command, args) => {
				asked.push([command, ...args])
				if (answer === null) throw new Error('refused')
				return answer
			}
			const env = { SYSTEMROOT: 'root' }
			assert.equal(await hasGraphicalSession(env, window, platform, ask), expected, answer)
			const command =
				platform === 'darwin'
					? ['/bin/launchctl', 'managername']
					: [
							'root\\System32\\tasklist.exe',
							...['/FI', `PID eq ${process.pid}`, '/FO', 'CSV', '/NH']
						]
			assert.deepEqual(asked, [command])
		}
	// A command is only looked for in the folder of the system.
	const nobody = () => assert.fail('asked without a folder')
	assert.equal(await hasGraphicalSession({}, null, 'win32', nobody), true)
})
