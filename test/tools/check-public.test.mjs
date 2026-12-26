import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as joinPath } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { allowList, checkPublic } from '#tools/check-public.mjs'

// Forbidden values are assembled here, so that this file passes the guard it tests.
const join = (...parts) => parts.join('')
const allow = { ...allowList, exceptions: [] }
const rulesOf = (path, text, extra = {}) =>
	checkPublic([{ path, text, ...extra }], allow).map(({ rule }) => rule)
const SCRIPT = fileURLToPath(import.meta.resolve('#tools/check-public.mjs'))

const refused = {
	'a host outside the list': ['host', join('see https:/', '/example', '.org/page')],
	'a sub-domain that is not listed': ['host', join('https:/', '/unlisted', '.gripforge.ai')],
	'a listed host used as a prefix': [
		'host',
		join('https:/', '/gripforge.ai', '.example', '.org')
	],
	'a listed host used as a user name': [
		'host',
		join('https:/', '/gripforge.ai', '@', 'example', '.org')
	],
	'an allowed host hiding another behind a port': [
		'host',
		join('https:/', '/gripforge.ai:$', '@', 'example', '.org/x')
	],
	'another folder of an allowed storage service': [
		'host',
		join('https:/', '/storage', '.googleapis.com/someone/file')
	],
	'an IPv6 address that is not the loopback': ['host', join('http:/', '/[2001', ':db8::1]:80/x')],
	'a short development host': ['host', join('open corp', '.dev now')],
	'a host name in a path': ['host', join('a/staging', '.gripforge.ai')],
	'a bare host name': ['host', join('open staging', '.gripforge.ai now')],
	'another repository on an allowed site': [
		'host',
		join('https:/', '/github', '.com/someone/project')
	],
	'an allowed address that climbs elsewhere': [
		'host',
		join('https:/', '/github', '.com/gripforgeai/mcp/../other')
	],
	'a repository of the organisation that is not listed': [
		'repository',
		join('clone gripforge', 'ai/other')
	],
	'a package of the organisation that is not listed': [
		'repository',
		join('@gripforge', 'ai/other')
	],
	'an e-mail address': ['email', join('write to someone', '@', 'gripforge.ai')],
	'a private IP address': ['ip', join('at 10.', '1.2.3')],
	'a public IP address': ['ip', join('at 8.8.', '4.4:80')],
	'a private IPv6 address': ['ip', join('at fd', '00:12::1')],
	'a Linux home path': ['local-path', join('in /ho', 'me/someone/project')],
	'a macOS home path': ['local-path', join('in /Us', 'ers/someone')],
	'a Windows path': ['local-path', join('in C:', '\\Users')],
	'a path under the home shortcut': ['local-path', join('in ~', '/project/file')],
	'a temporary path': ['local-path', join('in /tm', 'p/work')],
	'a GripForge key': ['secret', join('gf', '_', 'a1B2'.repeat(6))],
	'an access token': ['secret', join('gh', 'p_', 'a1B2'.repeat(9))],
	'a key that starts with AKIA': ['secret', join('AK', 'IA', 'A1B2'.repeat(4))],
	'a key that starts with AIza': ['secret', join('AI', 'za', 'a1B2'.repeat(9))],
	'a key that starts with sk-': ['secret', join('s', 'k-', 'a1B2'.repeat(6))],
	'a token that starts with xoxb-': ['secret', join('xo', 'xb-', 'a1B2'.repeat(4))],
	'a JSON web token': ['secret', join('ey', 'J', 'a1B2'.repeat(4), '.ey', 'J', 'a1B2'.repeat(4))],
	'a private key': ['secret', join('-----BEGIN ', 'PRIVATE KEY-----')],
	'a password in an assignment': ['secret', join('pass', 'word: "', 'x9'.repeat(10), '"')],
	'a secret without quotes': ['secret', join('sec', 'ret=', 'abcdefgh'.repeat(3))],
	'a bearer token': ['secret', join('Authorization: Bea', 'rer ', 'a1B2'.repeat(6))],
	'a server variable read by code': ['environment', join('process.en', 'v.QUEUE', '_NAME')],
	'a server variable in a document': ['environment', join('set MAIN', '_DATABASE', '_URL first')],
	'a server variable without a known ending': ['environment', join('set QUEUE', '_NAME first')],
	'the mention of an account': ['personal-id', join('thanks to ', '@', 'someone')],
	'a path that leaves the repository': ['parent-path', join('../', '../', 'other/file')],
	'a path that ends on a parent step': ['parent-path', join('../', '../', '..')]
}

for (const [name, [rule, text]] of Object.entries(refused)) {
	test(`refused: ${name}`, () => {
		assert.deepEqual([...new Set(rulesOf('docs/page.md', text))], [rule])
	})
}

const accepted = {
	'the site and its media': 'https://gripforge.ai/account and https://media.gripforge.ai/a.png.',
	'this repository': 'https://github.com/gripforgeai/mcp/issues, github.com/gripforgeai/mcp',
	'the published package': '`@gripforgeai/mcp` and io.github.gripforgeai/mcp',
	'the loopback and the documentation range': 'http://127.0.0.1:8080/x, 192.0.2.7',
	'the IPv6 loopback': 'http://[::1]:80/x and [a link](http://[::1]/)',
	'the variable of the client and a short key': 'GRIPFORGE_API_KEY=gf_...',
	'a version, a scoped package, a decorator': '1.2.3, @types/node, name@1.2.3',
	'file names that look like hosts': 'settings.local.json README.fr.md tool.title.fr',
	'a settings file in the home folder, a tilde range, a folder named tmp':
		'~/.config/client.json, ~1.2.3, build/tmp/a'
}

for (const [name, text] of Object.entries(accepted)) {
	test(`accepted: ${name}`, () => assert.deepEqual(rulesOf('docs/page.md', text), []))
}

test('a finding gives the line and never the value', () => {
	const value = join('gf', '_', 'a1B2'.repeat(6))
	const [finding] = checkPublic([{ path: 'docs/a.md', text: `one\ntwo ${value}` }], allow)
	assert.equal(finding.line, 2)
	assert.ok(!JSON.stringify(finding).includes(value))
})

test('files: secrets, copies, links, binaries and unknown root entries are refused', () => {
	assert.deepEqual(rulesOf('packages/mcp/.env', ''), ['secret'])
	assert.deepEqual(rulesOf('packages/mcp/server.pem', ''), ['secret'])
	assert.deepEqual(rulesOf('packages/mcp/src/a.generated.ts', ''), ['generated'])
	assert.deepEqual(rulesOf('packages/mcp/src/a.ts', '// @generated\n'), ['generated'])
	assert.deepEqual(rulesOf('generated/a.ts', '// @generated\n'), [])
	assert.deepEqual(rulesOf('docs/link', '', { link: true }), ['symlink'])
	assert.deepEqual(rulesOf('docs/a.png', null), ['binary'])
	assert.deepEqual(rulesOf('icon.png', null), [])
	assert.deepEqual(rulesOf('.hidden/a.md', ''), ['top-level'])
})

test('server variables are refused in code, whatever the way they are written', () => {
	const name = join('MAIN', '_DATABASE', '_URL')
	for (const text of [
		`const { ${name} } = process.env`,
		`const { ${name}: url = '' } = process.env`,
		`// reads ${name}`,
		`get('${name}')`,
		`const ${name} = get('${name}')`,
		join('process.env', '?.QUEUE', '_NAME'),
		join('process.env', '?.QUEUE'),
		join('process.env', "?.['QUEUE", "']"),
		join('const { QUEUE } = process', '.env'),
		join('const { a,\n\tQUEUE', ': b } = env')
	])
		assert.deepEqual(rulesOf('packages/mcp/src/a.ts', text), ['environment'], text)
})

test('constants that a file declares or imports are not server variables', () => {
	for (const text of [
		'const MAX_SIZE = 1\nuse(MAX_SIZE)',
		"import { MAX_SIZE } from './a.js'\nuse(MAX_SIZE)",
		'const { GRIPFORGE_API_KEY, NODE_ENV } = process.env',
		'const { a } = process.env'
	])
		assert.deepEqual(rulesOf('packages/mcp/src/a.ts', text), [], text)
})

test('code comments mention no account, documentation tags are accepted', () => {
	const at = (name) => `@${name}`
	for (const text of [`// thanks to ${at('someone')}`, `/**\n * ${at('someone')} wrote it\n */`])
		assert.deepEqual(rulesOf('packages/mcp/src/a.ts', text), ['personal-id'], text)
	for (const text of ['/** @param {string} a */', '// @ts-expect-error why', "const a = '@x'"])
		assert.deepEqual(rulesOf('packages/mcp/src/a.ts', text), [], text)
})

test('file names follow the same rules as their content', () => {
	assert.deepEqual(rulesOf(join('docs/staging', '.gripforge.ai.md'), ''), ['host'])
	assert.deepEqual(rulesOf(join('docs/bob', '@', 'corp.com.md'), ''), ['email'])
	assert.deepEqual(rulesOf(join('docs/gripforge', 'ai/other.md'), ''), ['repository'])
	assert.deepEqual(rulesOf(join('docs/10.', '1.2.3.md'), ''), ['ip'])
	assert.deepEqual(rulesOf(join('docs/MAIN', '_DATABASE', '_URL.md'), ''), ['environment'])
	assert.deepEqual(rulesOf('docs/gripforge.ai.md', ''), [])
	assert.deepEqual(rulesOf('docs/README.fr.md', ''), [])
})

test('parent paths: allowed inside the repository in data and documents, never in code', () => {
	const up = '../'.repeat(2)
	assert.deepEqual(rulesOf('packages/mcp/tsconfig.json', `{"extends":"${up}a.json"}`), [])
	assert.deepEqual(rulesOf('packages/mcp/a.ts', `import '${up}a.js'`), ['parent-path'])
	assert.deepEqual(rulesOf('packages/mcp/a.ts', `new URL('${up.slice(0, -1)}', here)`), [
		'parent-path'
	])
	assert.deepEqual(rulesOf('packages/mcp/a.ts', `join(root, ${"'..', ".repeat(2)}'x')`), [
		'parent-path'
	])
	assert.deepEqual(rulesOf('packages/mcp/README.md', `[a](${up.slice(0, -1)})`), [])
	assert.deepEqual(rulesOf('packages/tsconfig.json', `{"extends":"${up}a.json"}`), [
		'parent-path'
	])
	assert.deepEqual(rulesOf('a/b/c/d.md', `${up}../x`).includes('parent-path'), true)
})

test('people declared in a JSON file are refused, the organisation is accepted', () => {
	assert.deepEqual(rulesOf('package.json', '{"author":"GripForge"}'), [])
	assert.deepEqual(rulesOf('package.json', '{"author":{"name":"Someone"}}'), ['personal-id'])
	assert.deepEqual(rulesOf('package.json', '{"maintainer":"Someone"}'), ['personal-id'])
	assert.deepEqual(rulesOf('glama.json', '{"maintainers":["a","b"]}'), [
		'personal-id',
		'personal-id'
	])
})

test('the contract has no administration tool', () => {
	for (const text of ['admin_list', 'isAdmin', 'adminOnly', 'administrator only'])
		assert.deepEqual(rulesOf('contract/a.json', `{"name":"${text}"}`), ['admin'], text)
	assert.deepEqual(rulesOf('docs/a.md', 'an admin'), [])
})

test('the lock file only names the public registry', () => {
	const lock = (resolved) => JSON.stringify({ packages: { 'node_modules/a': { resolved } } })
	assert.deepEqual(
		rulesOf('package-lock.json', lock('https://registry.npmjs.org/a/-/a-1.0.0.tgz')),
		[]
	)
	assert.deepEqual(
		rulesOf('package-lock.json', lock(join('https:/', '/npm.example', '.org/a.tgz'))),
		['host']
	)
	// A program that installs alone has its own lock file: same rule.
	assert.deepEqual(
		rulesOf('apps/a/package-lock.json', lock('https://registry.npmjs.org/a/-/a-1.0.0.tgz')),
		[]
	)
	assert.deepEqual(
		rulesOf('apps/a/package-lock.json', lock(join('https:/', '/npm.example', '.org/a.tgz'))),
		['host']
	)
})

test('the lock file of Rust only names its public registry', () => {
	const lock = (source) => `[[package]]\nname = "a"\nsource = "${source}"\n`
	const registry = join('registry+https:/', '/github', '.com/rust-lang/crates.io-index')
	assert.deepEqual(rulesOf('apps/a/Cargo.lock', lock(registry)), [])
	for (const source of [`${registry}-other`, join('git+https:/', '/github', '.com/x/y')])
		assert.deepEqual(rulesOf('apps/a/Cargo.lock', lock(source)), ['host'])
})

test('Rust: constants are not server variables, what is read from the computer is', () => {
	const rust = (text) => rulesOf('apps/a/src/main.rs', text)
	const name = join('QUEUE', '_NAME')
	assert.deepEqual(rust(`static ${name}: u8 = 1;\nfn a() -> u8 { ${name} }`), [])
	assert.deepEqual(rust(`use system::{\n\tOther,\n\t${name},\n};\nlet a = ${name};`), [])
	assert.deepEqual(rust(`let a = ${name};`), ['environment'])
	for (const read of ['var', 'var_os'])
		assert.deepEqual(rust(`env::${read}("${join('QUE', 'UE')}")`), ['environment'])
	assert.deepEqual(rust('format!("http://127.0.0.1:{port}/")'), [])
})

test('an exception covers an exact count and needs a reason', () => {
	const files = [{ path: 'glama.json', text: '{"maintainers":["a"]}' }]
	const run = (exception) =>
		checkPublic(files, {
			...allow,
			exceptions: [{ file: 'glama.json', rule: 'personal-id', reason: 'why', ...exception }]
		}).map(({ rule }) => rule)
	assert.deepEqual(run({ count: 1 }), [])
	assert.deepEqual(run({ count: 2 }), ['personal-id', 'exception'])
	assert.deepEqual(run({ count: 1, reason: '' }), ['personal-id', 'exception'])
	assert.deepEqual(run({ count: 1, rule: 'host' }), ['personal-id', 'exception'])
})

test('the command fails on a new file that is not committed yet, without printing its value', (t) => {
	const root = mkdtempSync(joinPath(tmpdir(), 'check-public-'))
	t.after(() => rmSync(root, { recursive: true, force: true }))
	const value = join('gf', '_', 'a1B2'.repeat(6))
	execFileSync('git', ['init', '--quiet', root])
	writeFileSync(joinPath(root, 'README.md'), `key: ${value}\n`)
	const { status, stderr } = spawnSync(process.execPath, [SCRIPT, '--root', root], {
		encoding: 'utf8'
	})
	assert.equal(status, 1)
	assert.match(stderr, /README\.md:1 {2}\[secret\]/)
	assert.ok(!stderr.includes(value))
})
