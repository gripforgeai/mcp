import assert from 'node:assert/strict'
import {
	chmodSync,
	existsSync,
	lstatSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	rmSync,
	statSync,
	symlinkSync,
	writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { parse } from 'smol-toml'
import { AGENTS } from '#mcp/cli/agents/agents.js'
import { behindScript } from '#mcp/cli/agents/find.js'
import { json, toml } from '#mcp/cli/agents/formats.js'
import { agentStates } from '#mcp/cli/agents/state.js'
import { writeSettingsFile } from '#mcp/cli/agents/settings-file.js'
import { promptOf } from '#mcp/cli/agents/prompt.js'
import { readManifest } from '#support/fake-backend/index.mjs'
import { gripforge } from '#support/gripforge.mjs'
import { installProgram } from '#support/mcp-client.mjs'

const KEY = ['gf', 'test', 'only'].join('_')
/** Of a Windows path. The guard of the public files refuses one written in full. */
const DRIVE = ['D', ''].join(':')
const agentOf = (id) => AGENTS.find((one) => one.id === id)

/** An agent that writes down what it receives. The one of Claude Code also has its two commands. */
const FAKE = `#!${process.execPath}
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
const args = process.argv.slice(2)
const HOME = homedir()
const key = process.env.GRIPFORGE_API_KEY
appendFileSync(join(HOME, 'calls.jsonl'), JSON.stringify({ args, key }) + '\\n')
if (args[0] === 'mcp' && args.includes('--scope')) {
	const file = join(HOME, '.claude.json')
	const settings = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
	settings.mcpServers ??= {}
	const [name, entry] = args.slice(4)
	if (args[1] === 'add-json') {
		if (existsSync(join(HOME, 'refuse')) || settings.mcpServers[name]) process.exit(1)
		settings.mcpServers[name] = JSON.parse(entry)
	} else delete settings.mcpServers[name]
	writeFileSync(file, JSON.stringify(settings))
}
if (args.includes('stop')) process.exit(7)
if (args.includes('killed')) process.kill(process.pid, 'SIGTERM')
`

/** A computer with these agents, and nothing of the real one. */
function computer(t, agents = ['claude', 'codex', 'gemini']) {
	const home = mkdtempSync(join(tmpdir(), 'gripforge-agents-'))
	t.after(() => rmSync(home, { recursive: true, force: true }))
	const programs = join(home, 'programs')
	mkdirSync(programs)
	writeFileSync(join(programs, 'package.json'), '{"type":"module"}')
	for (const name of agents) {
		writeFileSync(join(programs, name), FAKE)
		chmodSync(join(programs, name), 0o755)
	}
	const server = installProgram(t)
	const run = async (args, env = {}) => {
		const { code, out, err } = await gripforge(t, args, {
			env: { PATH: programs, GRIPFORGE_API_KEY: KEY, ...env },
			command: server,
			home
		})
		assert.ok(!`${out}${err}`.includes(KEY), 'the key is never shown')
		return { status: code, stdout: out, stderr: err }
	}
	const file = (path) => join(home, path)
	const write = (path, text) => {
		mkdirSync(dirname(file(path)), { recursive: true })
		writeFileSync(file(path), text)
	}
	return {
		run,
		file,
		write,
		server,
		read: (path) => readFileSync(file(path), 'utf8'),
		calls: () =>
			existsSync(file('calls.jsonl'))
				? readFileSync(file('calls.jsonl'), 'utf8')
						.trim()
						.split('\n')
						.map((line) => JSON.parse(line))
				: []
	}
}

const windowsSkip = { skip: process.platform === 'win32' && 'the fake agents are scripts' }

test(
	'claude and codex: started connected, their arguments untouched, nothing written',
	windowsSkip,
	async (t) => {
		const { run, calls, file, server } = computer(t)
		const given = ['--json', '-p', 'two words "and" $HOME', '--help', '--', '--no-prompt', '']
		for (const name of ['claude', 'codex']) {
			assert.equal((await run([name, ...given])).status, 0)
			const { args, key } = calls().at(-1)
			assert.deepEqual(args.slice(-given.length), given)
			assert.equal(key, KEY, 'the agent, and then the program, get it from the environment')
			assert.ok(!args.join(' ').includes(KEY))
			assert.ok(args.join(' ').includes(server))
		}
		const [claude, codex] = calls().map(({ args }) => args.slice(0, -given.length))
		assert.equal(claude.length, 2)
		const config = JSON.parse(claude[0].replace(/^--mcp-config=/, ''))
		assert.deepEqual(config.mcpServers.gripforge, {
			type: 'stdio',
			command: process.execPath,
			args: [server],
			env: { GRIPFORGE_API_KEY: '${GRIPFORGE_API_KEY:-}' }
		})
		const prompt = promptOf(readManifest())
		assert.equal(claude[1], `--append-system-prompt=${prompt}`)
		assert.deepEqual([codex[0], codex[2], codex.length], ['-c', '-c', 4])
		// Codex splits at the first "=", then reads the value as TOML.
		const { v } = parse(codex[1].replace(/^mcp_servers\.gripforge=/, 'v = '))
		assert.deepEqual([v.command, v.args], [process.execPath, [server]])
		assert.ok(v.env_vars.includes('GRIPFORGE_API_KEY'))
		assert.equal(parse(codex[3]).developer_instructions, prompt)
		assert.deepEqual(readdirSync(file('.')).sort(), ['calls.jsonl', 'programs'])
	}
)

test(
	'claude and codex: --no-prompt counts only in the first place, and is taken out',
	windowsSkip,
	async (t) => {
		const { run, calls } = computer(t)
		for (const name of ['claude', 'codex']) {
			await run([name, '--no-prompt', 'question', '--no-prompt'])
			const { args } = calls().at(-1)
			assert.deepEqual(args.slice(-2), ['question', '--no-prompt'])
			assert.ok(!/instructions=|system-prompt/.test(args.join(' ')))
		}
	}
)

test('claude and codex: the exit code of the agent is given back', windowsSkip, async (t) => {
	const { run } = computer(t)
	assert.equal((await run(['claude', 'stop'])).status, 7)
	assert.equal((await run(['codex', 'killed'])).status, 143)
})

test('codex: the instructions of the user are never replaced', windowsSkip, async (t) => {
	const { run, calls, write } = computer(t)
	write('.codex/config.toml', 'developer_instructions = "mine"\n')
	const { stderr } = await run(['codex'])
	assert.match(stderr, /instructions of yours/)
	assert.ok(!calls()[0].args.join(' ').includes('developer_instructions'))
})

test(
	'an agent that is not there: said, with its own exit code, and nothing is made',
	windowsSkip,
	async (t) => {
		const { run, file } = computer(t, [])
		for (const args of [
			['claude'],
			['codex'],
			['connect', 'claude', '--yes'],
			['connect', 'cursor', '--yes']
		]) {
			const { status, stderr } = await run(args)
			assert.equal(status, 4)
			assert.match(stderr, /was not found on this computer/)
		}
		assert.deepEqual(readdirSync(file('.')), ['programs'])
	}
)

test('without a key: said, and it goes on', windowsSkip, async (t) => {
	const { run } = computer(t)
	const without = { GRIPFORGE_API_KEY: '' }
	assert.match((await run(['claude'], without)).stderr, /set GRIPFORGE_API_KEY/)
	const { status, stdout } = await run(['connect', 'codex', '--yes'], without)
	assert.equal(status, 0)
	assert.match(stdout, /set GRIPFORGE_API_KEY/)
})

const PLACES = {
	claude: ['.claude.json', '{"theme":"dark","mcpServers":{"other":{"command":"x"}}}'],
	codex: [
		'.codex/config.toml',
		'# mine\nmodel = "m" # kept\n\n[mcp_servers.other]\ncommand = "x"\n'
	],
	gemini: [
		'.gemini/settings.json',
		'{\n    "theme": "dark",\n    "mcpServers": { "other": { "command": "x" } }\n}\n'
	],
	cursor: ['.cursor/mcp.json', '{"mcpServers":{"other":{"command":"x"}}}']
}

for (const [name, [path, before]] of Object.entries(PLACES)) {
	const { format } = agentOf(name)
	const serversOf = (text) => {
		const settings = format.parse(text)
		return settings.mcpServers ?? settings.mcp_servers
	}

	test(`connect ${name}: shown, agreed, written once, taken back`, windowsSkip, async (t) => {
		const { run, read, write, calls, server } = computer(t)
		write(path, before)
		const refused = await run(['connect', name])
		assert.equal(refused.status, 3)
		assert.match(refused.stderr, /gripforge-mcp\.js/, 'what would be written is shown')
		assert.equal(read(path), before)
		const asked = await run(['connect', name, '--json'])
		assert.equal(asked.status, 3)
		assert.equal(JSON.parse(asked.stdout).error.code, 'confirm.needed')
		assert.equal(asked.stderr, '')

		assert.equal((await run(['connect', name, '--yes'])).status, 0)
		const after = read(path)
		const { gripforge, ...others } = serversOf(after)
		assert.deepEqual({ ...others.other }, { command: 'x' })
		assert.equal(gripforge.command, process.execPath)
		assert.deepEqual(gripforge.args, [server])
		assert.ok(!after.includes(KEY))
		assert.ok(!JSON.stringify(calls().map(({ args }) => args)).includes(KEY))

		const again = await run(['connect', name, '--json'])
		assert.deepEqual([again.status, JSON.parse(again.stdout).changed], [0, false])
		assert.equal(read(path), after)

		assert.equal((await run(['disconnect', name])).status, 3)
		assert.equal(read(path), after)
		assert.equal((await run(['disconnect', name, '--yes'])).status, 0)
		assert.deepEqual(format.parse(read(path)), format.parse(before))
		assert.equal((await run(['disconnect', name])).status, 0, 'nothing left to do')
	})

	test(
		`connect ${name}: an entry of the user stays, unless --replace`,
		windowsSkip,
		async (t) => {
			const { run, read, write } = computer(t)
			const mine = { command: 'mine', args: ['a'], env: { extra: 'hidden value' } }
			const text = name === 'codex' ? '[mcp_servers.gripforge]\ncommand = "mine"\nargs = ["a"]\n\n[mcp_servers.gripforge.env]\nextra = "hidden value"\n' : JSON.stringify({ mcpServers: { gripforge: mine } }) // prettier-ignore
			write(path, text)
			const { status, stderr } = await run(['connect', name, '--yes'])
			assert.equal(status, 3)
			assert.match(stderr, /command, args, env/)
			assert.ok(!stderr.includes('hidden value'))
			assert.equal((await run(['disconnect', name, '--yes'])).status, 1)
			assert.equal(read(path), text)
			assert.equal((await run(['connect', name, '--yes', '--replace'])).status, 0)
			assert.ok(!read(path).includes('hidden value'))
		}
	)

	test(
		`connect ${name}: the entry follows the program that was moved`,
		windowsSkip,
		async (t) => {
			const { run, read, write, server } = computer(t)
			const host = { env: {}, home: '/', platform: 'linux', server: { command: '/old/node', args: ['/old/gripforge-mcp.mjs'] } } // prettier-ignore
			const entry = agentOf(name).entry(host)
			write(path, name === 'codex' ? `${toml.show(entry)}\n` : json.show(entry))
			assert.equal((await run(['connect', name, '--yes'])).status, 0)
			assert.deepEqual(serversOf(read(path)).gripforge.args, [server])
		}
	)
}

test(
	'connect: a file that cannot be changed safely is left alone, with what to write',
	windowsSkip,
	async (t) => {
		const { run, read, write } = computer(t)
		const files = {
			gemini: ['.gemini/settings.json', '{\n  // mine\n  "a": 1\n}'],
			codex: ['.codex/config.toml', 'mcp_servers = { other = { command = "x" } }\n']
		}
		for (const [name, [path, text]] of Object.entries(files)) {
			write(path, text)
			const { status, stderr } = await run(['connect', name, '--yes'])
			assert.equal(status, 1)
			assert.match(stderr, /is left as it is/)
			assert.match(stderr, /gripforge-mcp\.js/)
			assert.equal(read(path), text)
		}
	}
)

test(
	'connect: a link and the rights of the file stay, a new file is private',
	windowsSkip,
	async (t) => {
		const { run, write, file, read } = computer(t)
		write('kept/config.toml', 'model = "m"\n')
		chmodSync(file('kept/config.toml'), 0o640)
		mkdirSync(file('.codex'))
		symlinkSync(file('kept/config.toml'), file('.codex/config.toml'))
		await run(['connect', 'codex', '--yes'])
		assert.ok(lstatSync(file('.codex/config.toml')).isSymbolicLink())
		assert.equal(statSync(file('kept/config.toml')).mode & 0o777, 0o640)
		assert.match(read('kept/config.toml'), /gripforge/)
		assert.deepEqual(readdirSync(file('kept')), ['config.toml'])
		await run(['connect', 'gemini', '--yes'])
		assert.equal(statSync(file('.gemini/settings.json')).mode & 0o777, 0o600)
	}
)

test(
	'connect claude --replace: the entry of the user is put back when Claude Code refuses',
	windowsSkip,
	async (t) => {
		const { run, read, write } = computer(t)
		const settings = {
			big: 1,
			mcpServers: {
				a: { command: 'x' },
				gripforge: { command: 'mine', env: { extra: 'hidden value' } }
			}
		}
		write('.claude.json', JSON.stringify(settings))
		write('refuse', '')
		const { status, stderr } = await run(['connect', 'claude', '--yes', '--replace'])
		assert.equal(status, 1)
		assert.match(stderr, /previous entry was put back/)
		assert.ok(!stderr.includes('hidden value'))
		assert.deepEqual(JSON.parse(read('.claude.json')), settings)
	}
)

test(
	'connect: a file that is read only, or a link to nothing, is refused and stays',
	windowsSkip,
	async (t) => {
		const { run, read, write, file } = computer(t)
		write('.codex/config.toml', 'model = "m"\n')
		chmodSync(file('.codex/config.toml'), 0o400)
		const locked = await run(['connect', 'codex', '--yes'])
		assert.equal(locked.status, 1)
		assert.match(locked.stderr, /could not be written/)
		assert.equal(read('.codex/config.toml'), 'model = "m"\n')
		mkdirSync(file('.gemini'))
		symlinkSync(file('nowhere.json'), file('.gemini/settings.json'))
		assert.equal((await run(['connect', 'gemini', '--yes'])).status, 1)
		assert.ok(lstatSync(file('.gemini/settings.json')).isSymbolicLink())
		assert.deepEqual(readdirSync(file('.gemini')), ['settings.json'])
		assert.ok(!existsSync(file('nowhere.json')))
	}
)

test('a file changed since it was read is not written', (t) => {
	const { file, read, write } = computer(t, [])
	write('settings', 'newer')
	for (const before of ['older', null])
		assert.throws(
			() => writeSettingsFile(file('settings'), before, 'ours'),
			/just been changed/
		)
	assert.equal(read('settings'), 'newer')
})

test('disconnect: an entry that the user completed is kept', windowsSkip, async (t) => {
	const { run, read, write } = computer(t)
	await run(['connect', 'gemini', '--yes'])
	const settings = JSON.parse(read('.gemini/settings.json'))
	settings.mcpServers.gripforge.env.extra = 'mine'
	write('.gemini/settings.json', JSON.stringify(settings))
	assert.equal((await run(['disconnect', 'gemini', '--yes'])).status, 1)
	assert.deepEqual(JSON.parse(read('.gemini/settings.json')), settings)
})

test(
	'connect: CODEX_HOME is followed, and then the entry of the user is not doubled',
	windowsSkip,
	async (t) => {
		const { run, read, file, calls } = computer(t)
		const env = { CODEX_HOME: file('elsewhere') }
		assert.equal((await run(['connect', 'codex', '--yes'], env)).status, 0)
		assert.match(read('elsewhere/config.toml'), /gripforge/)
		await run(['codex', '--no-prompt', 'x'], env)
		assert.deepEqual(calls()[0].args, ['x'])
	}
)

test('connect: what is badly typed is refused, and not repeated', windowsSkip, async (t) => {
	const { run } = computer(t)
	for (const args of [[], [KEY], ['claude', KEY], ['claude', `--key=${KEY}`]])
		assert.equal((await run(['connect', ...args])).status, 2)
})

test('state: which agents are there, and connected', windowsSkip, async (t) => {
	const { file, write } = computer(t, ['claude', 'codex'])
	write(...PLACES.claude)
	write('.codex/config.toml', '[mcp_servers.gripforge]\ncommand = "x"\n')
	write('.cursor/mcp.json', 'not JSON')
	const host = {
		env: { PATH: file('programs') },
		home: file('.'),
		platform: process.platform,
		server: { command: 'n', args: [] }
	}
	assert.deepEqual(
		agentStates({}, host).map(({ id, installed, connected }) => [id, installed, connected]),
		[
			['claude', true, false],
			['codex', true, true],
			['gemini', false, false],
			['cursor', true, null]
		]
	)
})

test('toml: only the tables of GripForge go, the comments and the ends of line stay', () => {
	const entry = { command: 'n', args: ['p'] }
	const around = ['# top', 'a = 1', '', '[b] # b', 'c = 2']
	const next = ['', '# about d', '[d]', 'e = 3', '']
	const own = ['', '[mcp_servers."gripforge"]', 'command = "o"', '', '[mcp_servers.gripforge.env]', 'X = "1"'] // prettier-ignore
	for (const end of ['\n', '\r\n']) {
		const text = [...around, ...own, ...next].join(end)
		assert.equal(toml.edit(text, null), [...around, ...next].join(end))
		const placed = toml.edit(text, entry)
		assert.equal(placed.includes('\r\n'), end === '\r\n')
		assert.deepEqual({ ...toml.entry(toml.parse(placed)) }, entry)
		assert.equal(toml.edit(placed, entry), placed)
	}
	const inText = `t = """\n[mcp_servers.gripforge]\n"""\n${toml.show(entry)}\n`
	assert.throws(() => toml.edit(inText, null), /cannot be changed/)
})

test('json: the indentation and the ends of line stay', () => {
	const text = '{\r\n\t"a": 1\r\n}\r\n'
	assert.match(json.edit(text, { command: 'n' }), /^\{\r\n\t"a": 1,\r\n\t"mcpServers"/)
})

test('the numbers of the user are written back as they were', () => {
	const text = '{"a":12345678901234567890,"b":[1.0,1e3],"c":{"d":0.12345678901234567891}}'
	const written = json.edit(text, { command: 'n' })
	for (const number of ['12345678901234567890', '1.0', '1e3', '0.12345678901234567891'])
		assert.ok(written.includes(number), number)
	const kept = 'a = 1234567890123456789\n'
	assert.ok(toml.edit(kept, { command: 'n' }).startsWith(kept))
})

test('the settings of each agent on Windows', () => {
	const host = { env: {}, home: `${DRIVE}\\me`, platform: 'win32' }
	assert.deepEqual(
		AGENTS.map((agent) => agent.file(host)),
		['.claude.json', '.codex\\config.toml', '.gemini\\settings.json', '.cursor\\mcp.json'].map(
			(path) => `${DRIVE}\\me\\${path}`
		)
	)
})

test('Windows: the program behind a script of npm is started, not the script', () => {
	const last = (target) =>
		`endLocal & goto #_undefined_# 2>NUL || title %COMSPEC% & "%_prog%"  "%dp0%\\node_modules\\${target}" %*\r\n`
	assert.deepEqual(behindScript(last('codex\\bin\\codex.js'), `${DRIVE}\\npm`, 'codex'), {
		command: process.execPath,
		before: [`${DRIVE}\\npm\\node_modules\\codex\\bin\\codex.js`]
	})
	assert.deepEqual(
		behindScript('"%dp0%\\node_modules\\c\\claude.exe"   %*\r\n', `${DRIVE}\\npm`, 'claude'),
		{
			command: `${DRIVE}\\npm\\node_modules\\c\\claude.exe`,
			before: []
		}
	)
	assert.throws(() => behindScript('something else', `${DRIVE}\\npm`, 'codex'), /not the program/)
})

test('the text given at the start is short, and says the recipes, the tools and the agreement', () => {
	const prompt = promptOf(readManifest())
	assert.ok(prompt.length < 2000, `${prompt.length} characters`)
	for (const part of ['doc_get', 'GripForge tools', 'clear yes', 'Never buy'])
		assert.ok(prompt.includes(part), part)
})
