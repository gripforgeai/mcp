// What is written for a browser, and how the third-party tool is kept apart in this repository: read from the files.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import vm from 'node:vm'
import {
	build,
	framePolicy,
	hostPolicy,
	repositoryRoot,
	rereadToolOf,
	settingsOf,
	sheetsOf
} from '../build.mjs'
import { PATIENCE } from '../src/host/relay.js'
import { TEXTS } from '../src/host/texts.js'
import { temporaryFolder } from './temporary.mjs'

const here = join(import.meta.dirname, '..')
const root = repositoryRoot()
const json = (path) => JSON.parse(readFileSync(path, 'utf8'))
const pinned = json(join(here, 'vendor.json'))
const THIRD_PARTY = pinned.package

function built(t, options = {}) {
	const out = temporaryFolder('gfx-build-')
	t.after(() => rmSync(out, { recursive: true, force: true }))
	const result = build({ out, ...options })
	const read = (file) => readFileSync(join(out, file), 'utf8')
	return { ...result, read, files: readdirSync(out, { recursive: true }).map(String).sort() }
}

test('the third-party tool is declared in this folder only, at an exact version, with its hash', () => {
	const own = json(join(here, 'package.json'))
	assert.deepEqual(own.dependencies, { [THIRD_PARTY]: pinned.version })
	// What the tests import is declared too, at the version the repository uses: not left to what the tool brings.
	const client = '@modelcontextprotocol/client'
	const main = json(join(root, 'package.json'))
	assert.deepEqual(own.devDependencies, {
		[client]: { ...main.devDependencies, ...main.dependencies }[client]
	})
	assert.match(own.devDependencies[client], /^\d+\.\d+\.\d+$/)
	const imported = new Set()
	for (const file of readdirSync(join(here, 'test'), { recursive: true }).map(String))
		if (/\.mjs$/.test(file))
			for (const [, name] of readFileSync(join(here, 'test', file), 'utf8').matchAll(
				/from '((?:@[\w.-]+\/)?[a-z][\w.-]*)'/g
			))
				if (!name.startsWith('node:')) imported.add(name)
	assert.deepEqual([...imported], [client])
	assert.match(pinned.version, /^\d+\.\d+\.\d+$/)
	const lock = json(join(here, 'package-lock.json'))
	assert.equal(lock.lockfileVersion, 3)
	assert.deepEqual(lock.packages[''].devDependencies, own.devDependencies)
	assert.equal(lock.packages[`node_modules/${client}`].version, own.devDependencies[client])
	const entry = lock.packages[`node_modules/${THIRD_PARTY}`]
	assert.equal(entry.version, pinned.version)
	assert.match(entry.integrity, /^sha512-/)
	assert.equal(entry.license, pinned.licence)
	for (const [path, { integrity, link }] of Object.entries(lock.packages))
		if (path) assert.ok(integrity && !link, `${path} has no hash`)

	// Nowhere else in the repository: no other manifest, not the lock file of the root, no source file.
	const tracked = execFileSync(
		'git',
		['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
		{
			cwd: root,
			encoding: 'utf8'
		}
	)
		.split('\0')
		.filter(Boolean)
	const elsewhere = tracked.filter(
		(path) =>
			!path.startsWith('apps/explorer/') &&
			/\.(?:json|[cm]?[jt]sx?|ya?ml|toml)$/.test(path) &&
			readFileSync(join(root, path), 'utf8').includes(THIRD_PARTY)
	)
	assert.deepEqual(elsewhere, [])
	assert.ok(
		!json(join(root, 'package.json')).workspaces.some((entry) => entry.includes('explorer'))
	)
	assert.match(readFileSync(join(here, '.npmrc'), 'utf8'), /^ignore-scripts=true$/m)
})

test('only the page of the frame holds the third-party tool, and no code of this folder imports it', (t) => {
	const { read, files } = built(t)
	assert.deepEqual(files, [
		'frame.html',
		'host',
		'host/clean.js',
		'host/data.js',
		'host/host.css',
		'host/main.js',
		'host/policy.js',
		'host/relay.js',
		'host/studio.js',
		'host/texts.js',
		'index.html',
		'licences',
		`licences/${THIRD_PARTY}.LICENSE.txt`,
		`licences/${THIRD_PARTY}.THIRD-PARTY-LICENSES.txt`
	])
	const marker = `/*! ${THIRD_PARTY} ${pinned.version} | MIT License`
	assert.ok(read('frame.html').includes(marker))
	for (const file of files.filter((name) => name.startsWith('host/') || name === 'index.html'))
		assert.ok(!read(file).includes(marker), file)
	for (const file of readdirSync(join(here, 'src'), { recursive: true }).map(String))
		if (/\.js$/.test(file))
			assert.doesNotMatch(
				readFileSync(join(here, 'src', file), 'utf8'),
				/\bimport\b[^\n]*mcp-inspector|require\(/,
				file
			)
})

test('the frame is drawn closed, and its page names every script and sheet by its hash', (t) => {
	const { read, framePolicy: policy } = built(t)
	const main = read('host/main.js')
	assert.match(main, /setAttribute\('sandbox', 'allow-scripts'\)/)
	assert.equal(main.match(/sandbox/g).length, 1)
	assert.doesNotMatch(
		main,
		/allow-same-origin|allow-popups|allow-forms|allow-top-navigation|allow-downloads|allow-modals/
	)
	assert.equal(main.match(/createElement\('iframe'\)/g).length, 1)

	const frame = read('frame.html')
	const [, written] = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(frame)
	assert.equal(written, policy)
	assert.ok(frame.indexOf('Content-Security-Policy') < frame.indexOf('<script'))
	const directives = Object.fromEntries(
		policy
			.split('; ')
			.map((directive) => [directive.split(' ')[0], directive.split(' ').slice(1)])
	)
	assert.deepEqual(directives['default-src'], ["'none'"])
	for (const name of ['connect-src', 'frame-src', 'worker-src', 'base-uri', 'form-action'])
		assert.deepEqual(directives[name], ["'none'"], name)
	// No peer connection: `connect-src` does not cover them.
	assert.deepEqual(directives.webrtc, ["'block'"])
	// No text becomes HTML, and one policy only may make a script of a text: the one of the bridge.
	assert.deepEqual(directives['require-trusted-types-for'], ["'script'"])
	assert.deepEqual(directives['trusted-types'], ['gfx'])
	assert.match(frame, /<meta http-equiv="x-dns-prefetch-control" content="off">/)
	assert.deepEqual(directives['img-src'], ['data:'])
	for (const name of ['script-src', 'style-src'])
		for (const source of directives[name])
			assert.match(source, /^'sha256-[A-Za-z0-9+/]+=*'$/, name)
	assert.doesNotMatch(policy, /unsafe|\*|https?:|'self'|blob:/)

	const hash = (text) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`
	// The third-party tool is there as a text, which no browser runs.
	const texts = [
		...frame.matchAll(/<script type="text\/plain" id="gfx-tool">([\s\S]*?)<\/script>/g)
	]
	assert.equal(texts.length, 1)
	const [[block, tool]] = texts
	assert.ok(tool.startsWith(`/*! ${THIRD_PARTY}`))
	const around = frame.replace(block, () => '')
	const scripts = [...around.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, text]) => text)
	const styles = [...around.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(([, text]) => text)
	// Two scripts run when the page loads, both written in this folder.
	assert.deepEqual(scripts, [
		readFileSync(join(here, 'src/frame/sheets.js'), 'utf8'),
		readFileSync(join(here, 'src/frame/bridge.js'), 'utf8')
	])
	assert.equal(around.match(/<script/g).length, 2)
	// The policy names the three of them: the tool becomes a script only by the hand of the bridge.
	assert.deepEqual([scripts[1], scripts[0], tool].map(hash), directives['script-src'])
	assert.deepEqual(
		[...styles.map(hash), ...pinned.runtimeStyles.map((value) => `'${value}'`)],
		directives['style-src']
	)
	// Around them, the page itself loads nothing.
	const shell = around.replace(/<(script|style)>[\s\S]*?<\/\1>/g, '')
	assert.ok(shell.length < 2000)
	assert.doesNotMatch(shell, /\ssrc=|<link|<img|<iframe|<object|<embed|\son\w+=/i)
})

/** Runs the bridge as a browser would, in a page that is or is not a closed frame. */
function runBridge({ origin, framed, location }) {
	const written = []
	const posted = []
	const tool = 'the text of the tool'
	const element = (name) => ({ name, textContent: '', dataset: {}, style: {} })
	class Document {
		createElement(name) {
			return element(String(name))
		}
		createElementNS(space, name) {
			return element(String(name))
		}
	}
	const root = element('html')
	const window = { postMessage() {} }
	const document = Object.assign(new Document(), {
		documentElement: root,
		getElementById: (id) => (id === 'gfx-tool' ? { textContent: tool } : null),
		body: {
			// When the tool starts, what it may make is already decided.
			append: (...added) =>
				written.push(...added.map((one) => ({ ...one, closed: !makes('link') })))
		}
	})
	const makes = (name, how = 'createElement') => {
		try {
			return Boolean(
				how === 'createElement' ? document[how](name) : document[how]('space', name)
			)
		} catch {
			return false
		}
	}
	const context = {
		...(location ? { location } : {}),
		self: { origin },
		window,
		document,
		Document,
		addEventListener() {},
		RTCPeerConnection: function () {},
		webkitRTCPeerConnection: function () {},
		XSLTProcessor: function () {}
	}
	window.parent = framed ? { postMessage: (message) => posted.push(message) } : window
	vm.runInNewContext(readFileSync(join(here, 'src/frame/bridge.js'), 'utf8'), context)
	return { root, written, posted, tool, context, makes }
}

test('the bridge writes the script of the third-party tool only after it checked where it runs', () => {
	// Opened by itself, or in a frame that has an origin: the tool stays a text, and nothing is said to anyone.
	for (const where of [
		{ origin: 'https://gripforge.ai', framed: false },
		{ origin: 'https://gripforge.ai', framed: true },
		{ origin: 'null', framed: false }
	]) {
		const { root, written, posted, context } = runBridge(where)
		assert.equal(root.dataset.gfx, 'refused', JSON.stringify(where))
		assert.equal(written.length, 0, JSON.stringify(where))
		assert.equal(posted.length, 0)
		assert.equal(context.fetch, undefined)
	}
	// In a closed frame: the network is taken away first, then the tool is written, then the page is told.
	const { root, written, posted, tool, context } = runBridge({ origin: 'null', framed: true })
	assert.equal(root.dataset.gfx, undefined)
	assert.deepEqual(
		written.map(({ name, textContent, closed }) => [name, textContent, closed]),
		[['script', tool, true]]
	)
	assert.equal(JSON.stringify(posted), '[{"type":"gfx:ready"}]')
	assert.equal(typeof context.fetch, 'function')
	const bridge = readFileSync(join(here, 'src/frame/bridge.js'), 'utf8')
	assert.ok(bridge.indexOf('globalThis.fetch =') < bridge.indexOf("getElementById('gfx-tool')"))
})

test('the bridge starts nothing in a closed frame drawn by a page of another site', () => {
	const site = 'https://gripforge.ai'
	const drawnBy = (...ancestorOrigins) =>
		runBridge({ origin: 'null', framed: true, location: { origin: site, ancestorOrigins } })
	for (const parent of ['https://192.0.2.1', `${site}.invalid`, 'null']) {
		const { root, written, posted, context } = drawnBy(parent, site)
		assert.equal(root.dataset.gfx, 'refused', parent)
		assert.equal(written.length, 0, parent)
		assert.equal(posted.length, 0, parent)
		assert.equal(context.fetch, undefined)
	}
	// Drawn by a page of its own site, it starts; and so does it in a browser that does not say who drew it.
	for (const started of [
		drawnBy(site),
		drawnBy(site, 'https://192.0.2.1'),
		drawnBy(),
		runBridge({ origin: 'null', framed: true, location: { origin: site } })
	]) {
		assert.equal(started.root.dataset.gfx, undefined)
		assert.equal(JSON.stringify(started.posted), '[{"type":"gfx:ready"}]')
	}
})

test('in the closed frame, no peer connection, and no element that asks the outside by its presence', () => {
	const { context, makes } = runBridge({ origin: 'null', framed: true })
	for (const name of ['RTCPeerConnection', 'webkitRTCPeerConnection', 'XSLTProcessor']) {
		assert.equal(context[name], undefined, name)
		assert.throws(
			() => vm.runInContext(`'use strict'; ${name} = 1`, context),
			/read only/,
			name
		)
	}
	// A hint to connect, a frame, an object, a script: none is made, whatever the way its name is written.
	for (const name of [
		'link',
		'LINK',
		' link',
		'meta',
		'base',
		'script',
		'iframe',
		'frame',
		'object',
		'embed'
	])
		assert.equal(makes(name), false, name)
	for (const name of ['link', 'x:link', 'X:LINK', 'svg:script'])
		assert.equal(makes(name, 'createElementNS'), false, name)
	// A name that says something else the second time it is read.
	let read = 0
	assert.equal(makes({ toString: () => (read++ ? 'link' : 'div') }), true)
	assert.equal(read, 1)
	// What a tool draws its screen with stays.
	for (const name of ['div', 'button', 'a', 'style', 'mcp-inspector', 'linked', 'link-like'])
		assert.equal(makes(name), true, name)
	assert.equal(makes('svg:path', 'createElementNS'), true)
	assert.throws(() =>
		vm.runInContext(`'use strict'; Document.prototype.createElement = 1`, context)
	)
	// Outside of a closed frame nothing is touched: nothing runs there.
	assert.equal(runBridge({ origin: 'https://gripforge.ai', framed: false }).makes('link'), true)
	// The policy of the frame refuses every text given as HTML, and lets one policy make one script: the bridge.
	const bridge = readFileSync(join(here, 'src/frame/bridge.js'), 'utf8')
	assert.equal(bridge.match(/createPolicy\(/g).length, 1)
	assert.match(
		bridge,
		/createPolicy\('gfx', \{\s+createScript: \(asked\) => \(asked === text \? asked : refuse\(\)\)/
	)
	assert.doesNotMatch(bridge, /createHTML|createScriptURL|innerHTML|insertAdjacentHTML/)
	for (const file of ['src/frame/sheets.js', 'src/frame/bridge.js'])
		assert.doesNotMatch(
			readFileSync(join(here, file), 'utf8'),
			/innerHTML|outerHTML|insertAdjacentHTML|document\.write/
		)
})

test('the page may reach one server, and draw one frame of its own', (t) => {
	const { read, hostPolicy: policy } = built(t)
	assert.equal(
		policy,
		"default-src 'none'; script-src 'self'; style-src 'self'; connect-src https://gripforge.ai; frame-src 'self'; base-uri 'none'; form-action 'none'; webrtc 'block'"
	)
	// `'self'` cannot name one file: the page adds a policy with the exact address of the frame, before it draws it.
	const main = read('host/main.js')
	assert.match(main, /const frameAddress = [^\n]*new URL\('frame\.html', location\.href\)/)
	assert.match(
		main,
		/httpEquiv: 'Content-Security-Policy',\s+content: `frame-src \$\{frameAddress\b/
	)
	assert.match(main, /created\.src = frameAddress\n/)
	assert.ok(
		main.indexOf("httpEquiv: 'Content-Security-Policy'") <
			main.indexOf("createElement('iframe')")
	)
	assert.ok(read('index.html').includes(`content="${policy}"`))
	assert.doesNotMatch(read('index.html'), /<script>|\son\w+=|style=/)
	assert.equal(hostPolicy('/mcp').split('; ')[3], "connect-src 'self'")
	assert.equal(
		hostPolicy('https://localhost:8443/x/mcp').split('; ')[3],
		'connect-src https://localhost:8443'
	)
	assert.equal(
		built(t, { server: 'https://localhost/mcp' }).hostPolicy.split('; ')[3],
		'connect-src https://localhost'
	)
	assert.match(
		framePolicy({ scripts: ['a'], styles: ['b'] }),
		/^default-src 'none'; script-src 'sha256-/
	)
})

test('the tool that reads an asset again is one the explorer plays, and only reads', () => {
	const manifest = json(join(root, 'generated/manifest.json'))
	const tool = rereadToolOf(manifest)
	assert.equal(tool, settingsOf().reread)
	assert.equal(sheetsOf(manifest)[tool].play, 'read')
	// Another choice of the settings that opens, writes, spends, needs more than an asset, or does not exist: no reading.
	for (const name of ['studio_open', 'asset_update', 'generation_start', 'job_get', 'nothing'])
		assert.equal(rereadToolOf(manifest, { reread: name }), null, name)
})

/**
 * sheets.js in a page of one tool, `a_get`. As the third-party tool does, a click on its button starts a call and disables
 * the button until the end of the call. `later(ms)` ends that call, then moves the time forward; `runs` holds the asset of
 * each call, and `said` what the frame told the page. `replace()` destroys the sheet, button included, and draws another.
 */
function sheetsInPage() {
	let now = 0
	let timers = []
	const observers = new Set()
	const searched = []
	const runs = []
	const field = { value: 'left by the user', dataset: { field: 'asset_id' }, dispatchEvent() {} }
	const said = []
	let calling = false
	let starts = true
	const draw = () => {
		const button = {
			disabled: false,
			isConnected: true,
			click() {
				if (!starts) return
				runs.push(field.value)
				calling = button.disabled = true
			}
		}
		return button
	}
	let run = draw()
	const pane = {
		dataset: { item: 'a_get' },
		querySelector: (selector) => (selector === '.mcpi-run' ? run : null),
		querySelectorAll: (selector) => (selector.includes('data-field') ? [field] : [])
	}
	const busy = (disabled) => {
		run.disabled = disabled
		for (const observer of [...observers]) if (observer.target === run) observer.heard()
	}
	const context = {
		document: {
			body: {},
			querySelectorAll(selector) {
				searched.push(selector)
				if (selector === '.mcpi-pick') return [{ textContent: 'a_get', click() {} }]
				return selector === '.mcpi-pane' ? [pane] : []
			}
		},
		Event: class {},
		performance: { now: () => now },
		setTimeout: (action, delay) => timers.push({ action, at: now + delay }),
		MutationObserver: class {
			constructor(heard) {
				this.heard = heard
			}
			observe(target) {
				this.target = target
				if (target === run) observers.add(this)
			}
			disconnect() {
				observers.delete(this)
			}
		}
	}
	context.window = context
	vm.runInNewContext(readFileSync(join(here, 'src/frame/sheets.js'), 'utf8'), context)
	const { reread } = context.gfxSheets({
		port: { postMessage: ({ type, state }) => said.push(`${type} ${state}`) },
		options: { sheets: { plays: { a_get: 'read', a_open: 'open', a_save: null }, texts: {} } }
	})
	searched.length = 0
	return {
		reread,
		runs,
		said,
		searched,
		later(ms) {
			if (calling) {
				calling = false
				busy(false)
			}
			now += ms
			const due = timers.filter(({ at }) => at <= now)
			timers = timers.filter(({ at }) => at > now)
			for (const { action } of due) action()
		},
		busy,
		replace() {
			run.isConnected = false
			run = draw()
		},
		breakButton: () => (starts = false),
		removeSheet: () => (pane.dataset.item = 'another')
	}
}
const asked = (asset) => ({ tool: 'a_get', args: { asset_id: asset } })

test('the frame only obeys the page to run a tool that reads, with plain texts', () => {
	const { reread, searched, runs, said } = sheetsInPage()
	for (const message of [
		{ tool: 'a_open', args: { asset_id: 'a1' } },
		{ tool: 'a_save', args: { asset_id: 'a1' } },
		{ tool: 'unknown', args: { asset_id: 'a1' } },
		{ tool: 'toString', args: { asset_id: 'a1' } },
		{ tool: 'a_get', args: { asset_id: { x: 1 } } },
		{ tool: 'a_get', args: null },
		{ tool: 'a_get' }
	])
		reread(message)
	assert.deepEqual(searched, [], 'the frame looked for a tool to run')
	assert.deepEqual(new Set(said), new Set(['reread missed']))
	reread(asked('a1'))
	assert.deepEqual(runs, ['a1'])
})

test('the frame never reads again more than once every two seconds, whatever the page sends', () => {
	const { reread, runs, later } = sheetsInPage()
	// A message every 10 ms for 5 s: at 0, 2 and 4 s, then the one that was waiting.
	for (let sent = 0; sent < 500; sent++) {
		reread(asked(`a${sent}`))
		later(10)
	}
	assert.equal(runs.length, 3)
	later(2000)
	// One was waiting: the last one asked, not a queue.
	assert.equal(runs.length, 4)
	assert.equal(runs.at(-1), 'a499')
	later(60_000)
	assert.equal(runs.length, 4)
	// Later, one message is one reading, at once.
	reread(asked('b1'))
	assert.equal(runs.length, 5)
})

test('a reading asked while the tool is running waits for its end, and only one waits', () => {
	const { reread, runs, later, busy } = sheetsInPage()
	busy(true)
	for (const asset of ['a1', 'a2', 'a3']) reread(asked(asset))
	later(10_000)
	assert.deepEqual(runs, [])
	busy(false)
	assert.deepEqual(runs, ['a3'])
	later(10_000)
	busy(true)
	busy(false)
	assert.deepEqual(runs, ['a3'])
})

test('a reading does not wait for ever for a button destroyed during its call', () => {
	const { reread, runs, busy, replace } = sheetsInPage()
	busy(true)
	reread(asked('a1'))
	assert.deepEqual(runs, [])
	// The sheet is drawn again, and the end of the call is never seen on the button that went away.
	replace()
	reread(asked('a2'))
	assert.deepEqual(runs, ['a2'])
})

test('the frame tells the page what became of a reading: started, waiting, or not done', () => {
	const paced = sheetsInPage()
	paced.reread(asked('a1'))
	paced.reread(asked('a2'))
	assert.deepEqual(paced.said, ['reread started', 'reread waiting'])
	paced.later(2000)
	assert.deepEqual(paced.said, ['reread started', 'reread waiting', 'reread started'])

	const running = sheetsInPage()
	running.busy(true)
	running.reread(asked('a1'))
	running.reread(asked('a2'))
	assert.deepEqual(running.said, ['reread queued', 'reread queued'])
	running.busy(false)
	assert.equal(running.said.at(-1), 'reread started')

	// The pause ends while a call of the user is on its way: the reading now waits for that call.
	const both = sheetsInPage()
	both.reread(asked('a1'))
	both.later(100)
	both.reread(asked('a2'))
	both.busy(true)
	both.later(2000)
	assert.deepEqual(both.said, ['reread started', 'reread waiting', 'reread queued'])

	// No sheet for this tool on the screen, or a button that starts nothing: nothing was read, and nothing waits.
	for (const spoil of ['removeSheet', 'breakButton']) {
		const page = sheetsInPage()
		page[spoil]()
		page.reread(asked('a1'))
		page.later(10_000)
		assert.deepEqual(page.said, ['reread missed'], spoil)
		assert.deepEqual(page.runs, [], spoil)
	}
})

test('no page that the explorer opens can reach back to it, and no other window is listened to', (t) => {
	const { read } = built(t)
	const links = [...read('index.html').matchAll(/<a [^>]*target="_blank"[^>]*>/g)].map(
		([tag]) => tag
	)
	assert.ok(links.length >= 3)
	for (const tag of links) {
		assert.match(tag, /rel="noopener noreferrer"/)
		assert.match(tag, /referrerpolicy="no-referrer"/)
	}
	const main = read('host/main.js').replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '')
	assert.doesNotMatch(main, /['"]opener['"]|\.rel\s*=|\.referrerPolicy\s*=|rereadOf/)
	assert.match(
		main,
		/addEventListener\('message', \(event\) => \{\s+if \(!frame \|\| event\.source !== frame\.contentWindow \|\| event\.origin !== 'null'\) return/
	)
})

test('the page keeps the key in memory: no storage, no address, no console', (t) => {
	const { read, files } = built(t)
	for (const file of files.filter((name) => /^host\/.*\.js$/.test(name))) {
		const code = read(file).replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '')
		assert.doesNotMatch(
			code,
			/localStorage|sessionStorage|indexedDB|document\.cookie|console\.|history\.(?:push|replace)State|location\.(?:hash|search|href)\s*=|\.caches\b/,
			file
		)
	}
	const main = read('host/main.js')
	// The field is emptied when the form is sent, and the frame gets no message that holds the key.
	assert.match(main, /field\.value = ''/)
	const init = main.slice(main.indexOf("type: 'gfx:init'"), main.indexOf("'*',"))
	assert.ok(init.length > 100)
	assert.doesNotMatch(init, /\bkey\b(?!:)/)
	assert.match(
		read('index.html'),
		/<input id="key" name="key" type="password" autocomplete="off"/
	)
})

test('the files of the third-party tool are the ones that were reviewed, and its licence goes with them', (t) => {
	const { read } = built(t)
	const licence = read(`licences/${THIRD_PARTY}.LICENSE.txt`)
	assert.match(licence, /^MIT License/)
	assert.ok(readFileSync(join(here, 'THIRD-PARTY.md'), 'utf8').includes(licence.trim()))
	assert.match(read(`licences/${THIRD_PARTY}.THIRD-PARTY-LICENSES.txt`), /@modelcontextprotocol/)
	assert.match(read('index.html'), /href="licences\/mcp-inspector-web\.LICENSE\.txt"/)
	// A file of the tool that is not the one written down stops the build.
	const changed = {
		...pinned,
		files: { ...pinned.files, script: { ...pinned.files.script, sha512: 'other' } }
	}
	assert.throws(() => built(t, { pinned: changed }), /is not the file that was reviewed/)
})

test('the colours are a sheet apart, which only sets what the tool reads', () => {
	const sheet = readFileSync(join(here, 'src/frame/overrides.css'), 'utf8')
	const set = [...sheet.matchAll(/(--mcpi-[a-z0-9-]+):/g)].map(([, name]) => name)
	assert.ok(set.length >= 20)
	const read = readFileSync(
		join(here, 'node_modules', THIRD_PARTY, pinned.files.style.file),
		'utf8'
	)
	for (const name of new Set(set))
		assert.ok(read.includes(`${name}:`), `${name} is not a property of the tool`)
	assert.doesNotMatch(sheet, /url\(|@import|expression\(/)
})

test('the tests write under TMPDIR, and nowhere by themselves', () => {
	for (const file of readdirSync(join(here, 'test'), { recursive: true }).map(String)) {
		if (!/\.mjs$/.test(file) || file === 'temporary.mjs') continue
		assert.doesNotMatch(
			readFileSync(join(here, 'test', file), 'utf8'),
			/\btmpdir\(|mk[d]temp|['"`]\/tmp\b/,
			`${file} chooses its own temporary folder`
		)
	}
	// A folder TMPDIR names is used even when nobody made it yet.
	const base = temporaryFolder('gfx-tmp-')
	const parent = join(base, 'not', 'made', 'yet')
	const made = execFileSync(
		process.execPath,
		[
			'--input-type=module',
			'-e',
			`import { temporaryFolder } from ${JSON.stringify(new URL('./temporary.mjs', import.meta.url).href)}
			process.stdout.write(temporaryFolder('gfx-here-'))`
		],
		{ env: { ...process.env, TMPDIR: parent }, encoding: 'utf8' }
	)
	assert.ok(made.startsWith(join(parent, 'gfx-here-')), made)
	rmSync(base, { recursive: true, force: true })
})

test('what the page says of a wait is what happens, in both languages', () => {
	for (const [lang, may, check, after] of [
		[
			'en',
			/may still have done what was asked/,
			/check before you try again/,
			/when the call under way ends/
		],
		[
			'fr',
			/a peut-être quand même fait ce qui était demandé/,
			/vérifie avant de recommencer/,
			/à la fin de l'appel en cours/
		]
	]) {
		assert.match(TEXTS[lang].noAnswer, may)
		assert.match(TEXTS[lang].noAnswer, check)
		assert.match(TEXTS[lang].rereadQueued ?? '', after)
	}
})

test('the page gives up well before the third-party tool does, so that its message is the one read', (t) => {
	// The time of the tool is in its code, and no option of it changes that: it is read in the script that is delivered.
	const { read } = built(t)
	const frame = read('frame.html')
	const [, name] =
		/=\w+\?\.timeout\?\?([\w$]+)[^;]{0,80}"Request timed out",\{timeout:/.exec(frame) ?? []
	assert.ok(name, 'where the tool gives a request up was not found: read its new code')
	const values = [
		...frame.matchAll(
			new RegExp(`(?:var |let |const |,)${name.replaceAll('$', '\\$')}=([\\d.e]+)[,;]`, 'g')
		)
	].map(([, value]) => Number(value))
	assert.equal(values.length, 1, 'the time of the tool')
	const [tool] = values
	assert.ok(tool >= 1000, `${tool} is not a time in milliseconds`)
	const page = Number(/"timeout": (\d+)/.exec(read('host/data.js'))?.[1])
	for (const [who, time] of [
		['explorer.json', page],
		['relay.js without a time', PATIENCE]
	])
		assert.ok(tool - time >= 10_000, `${who}: ${time} ms, and the tool gives up at ${tool} ms`)
})
