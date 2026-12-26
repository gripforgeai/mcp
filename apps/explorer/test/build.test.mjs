// What is written for a browser, and how the third-party tool is kept apart in this repository: read from the files.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { build, framePolicy, hostPolicy, repositoryRoot } from '../build.mjs'

const here = join(import.meta.dirname, '..')
const root = repositoryRoot()
const json = (path) => JSON.parse(readFileSync(path, 'utf8'))
const pinned = json(join(here, 'vendor.json'))
const THIRD_PARTY = pinned.package

function built(t, options = {}) {
	const out = mkdtempSync(join(tmpdir(), 'gfx-build-'))
	t.after(() => rmSync(out, { recursive: true, force: true }))
	const result = build({ out, ...options })
	const read = (file) => readFileSync(join(out, file), 'utf8')
	return { ...result, read, files: readdirSync(out, { recursive: true }).map(String).sort() }
}

test('the third-party tool is declared in this folder only, at an exact version, with its hash', () => {
	const own = json(join(here, 'package.json'))
	assert.deepEqual(own.dependencies, { [THIRD_PARTY]: pinned.version })
	assert.equal(own.devDependencies, undefined)
	assert.match(pinned.version, /^\d+\.\d+\.\d+$/)
	const lock = json(join(here, 'package-lock.json'))
	assert.equal(lock.lockfileVersion, 3)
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
	assert.deepEqual(directives['img-src'], ['data:'])
	for (const name of ['script-src', 'style-src'])
		for (const source of directives[name])
			assert.match(source, /^'sha256-[A-Za-z0-9+/]+=*'$/, name)
	assert.doesNotMatch(policy, /unsafe|\*|https?:|'self'|blob:/)

	const hash = (text) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`
	const scripts = [...frame.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, text]) => text)
	const styles = [...frame.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(([, text]) => text)
	assert.equal(scripts.length, 3)
	assert.deepEqual(scripts.map(hash), directives['script-src'])
	assert.deepEqual(
		[...styles.map(hash), ...pinned.runtimeStyles.map((value) => `'${value}'`)],
		directives['style-src']
	)
	// Around them, the page itself loads nothing.
	const shell = frame.replace(/<(script|style)>[\s\S]*?<\/\1>/g, '')
	assert.ok(shell.length < 2000)
	assert.doesNotMatch(shell, /\ssrc=|<link|<img|<iframe|<object|<embed|\son\w+=/i)
	// Its own scripts come first, and the bridge refuses to start outside of a closed frame.
	assert.equal(scripts[0], readFileSync(join(here, 'src/frame/bridge.js'), 'utf8'))
	assert.match(scripts[0], /self\.origin !== 'null' \|\| window\.parent === window/)
	assert.ok(scripts[2].startsWith(`/*! ${THIRD_PARTY}`))
})

test('the page may reach one server, and draw one frame of its own', (t) => {
	const { read, hostPolicy: policy } = built(t)
	assert.equal(
		policy,
		"default-src 'none'; script-src 'self'; style-src 'self'; connect-src https://gripforge.ai; frame-src 'self'; base-uri 'none'; form-action 'none'"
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
