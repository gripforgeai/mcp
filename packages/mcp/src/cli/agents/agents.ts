// The agents that GripForge connects to, and what each one expects, from its own documentation.
import { posix, win32 } from 'node:path'
import { json, NAME, toml, tomlInline, type Entry, type Format } from './formats.js'
import type { Host } from './host.js'

const KEY = 'GRIPFORGE_API_KEY'

/** Codex gives a server the variables named here, and few others: the settings of the program, and the screen. */
const PASSED = [
	KEY,
	'GRIPFORGE_API_URL',
	'GRIPFORGE_SDK_DIR',
	'GRIPFORGE_SDK_URL',
	'GRIPFORGE_STUDIO_WINDOW',
	'GRIPFORGE_STUDIO_GPU',
	'GRIPFORGE_STUDIO_DOWNLOADS',
	'DISPLAY',
	'WAYLAND_DISPLAY',
	'XDG_RUNTIME_DIR',
	'XDG_DATA_HOME',
	'LOCALAPPDATA'
]

export interface Agent {
	id: string
	name: string
	/** Its command. Null for an application that is not started from a terminal. */
	program: string | null
	/** Where it keeps the settings of this user. */
	file(host: Host): string
	format: Format
	/** What is written there: it names the variable of the key, and never holds the key. */
	entry(host: Host): Entry
	/** Its own commands that write that file. Without them, the file is edited here. */
	commands?: { add(entry: Entry): string[]; remove: string[] }
	/** For one start, without writing anything. */
	launch?: {
		connected(entry: Entry): string[]
		prompt(text: string): string[]
		/** These settings already hold a text that `prompt` would replace. */
		hasPrompt?(settings: Entry): boolean
	}
}

const pathOf = ({ platform }: Host) => (platform === 'win32' ? win32 : posix)
/** In the folder that a variable gives, or else in the one of the user. */
const settingsPath = (host: Host, folder: string | undefined, usual: string[], file: string) =>
	pathOf(host).join(...(folder ? [folder] : [host.home, ...usual]), file)

const claude: Agent = {
	id: 'claude',
	name: 'Claude Code',
	program: 'claude',
	file: (host) => settingsPath(host, host.env.CLAUDE_CONFIG_DIR, [], '.claude.json'),
	format: json,
	// Empty by default: otherwise a missing key would be sent as the text of the reference.
	entry: ({ server }) => ({ type: 'stdio', ...server, env: { [KEY]: `\${${KEY}:-}` } }),
	// While it is open, Claude Code writes this file all the time: it is the one that changes it.
	commands: {
		add: (entry) => ['mcp', 'add-json', '--scope', 'user', NAME, JSON.stringify(entry)],
		remove: ['mcp', 'remove', '--scope', 'user', NAME]
	},
	launch: {
		// With "=": otherwise the option also takes the words that follow it, and the question of the user with them.
		connected: (entry) => [`--mcp-config=${JSON.stringify({ mcpServers: { [NAME]: entry } })}`],
		prompt: (text) => [`--append-system-prompt=${text}`]
	}
}

const codex: Agent = {
	id: 'codex',
	name: 'Codex',
	program: 'codex',
	file: (host) => settingsPath(host, host.env.CODEX_HOME, ['.codex'], 'config.toml'),
	format: toml,
	// "codex mcp add" cannot name the variables to pass: it only writes their value.
	entry: ({ server }) => ({ ...server, env_vars: PASSED }),
	launch: {
		connected: (entry) => ['-c', `mcp_servers.${NAME}=${tomlInline(entry)}`],
		prompt: (text) => ['-c', `developer_instructions=${JSON.stringify(text)}`],
		hasPrompt: (settings) => 'developer_instructions' in settings
	}
}

const gemini: Agent = {
	id: 'gemini',
	name: 'Gemini CLI',
	program: 'gemini',
	file: (host) => settingsPath(host, undefined, ['.gemini'], 'settings.json'),
	format: json,
	// It hides from a server every variable that looks like a key, except the ones named here.
	entry: ({ server }) => ({ ...server, env: { [KEY]: `\${${KEY}}` } })
}

const cursor: Agent = {
	id: 'cursor',
	name: 'Cursor',
	program: null,
	file: (host) => settingsPath(host, undefined, ['.cursor'], 'mcp.json'),
	format: json,
	entry: ({ server }) => ({ type: 'stdio', ...server, env: { [KEY]: `\${env:${KEY}}` } })
}

export const AGENTS: readonly Agent[] = [claude, codex, gemini, cursor]
