// `gripforge <command>`: finds the command, gives it what it needs, and words what went wrong.
import { extname } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { fileURLToPath } from 'node:url'
import { contractFailure, readSettings, SettingsError } from '@gripforgeai/mcp-core'
import type { Manifest } from '@gripforgeai/mcp-contract'
import { LocalFailure } from '../local/index.js'
import { createProgram, readManifest, type Program } from '../program.js'
import { agentCommands } from './agents/index.js'
import { callCommands } from './call.js'
import { CliError, EXIT, type Cli, type Command, type Text } from './cli.js'
import { doctorCommand } from './doctor.js'
import { languageOf } from './language.js'
import { sdkCommand } from './sdk.js'

const COMMANDS: Command[] = [...agentCommands, sdkCommand, ...callCommands, doctorCommand]

/** The longest that a timer can wait: a person sees the download, and stops it when they want. */
const PATIENCE = 2 ** 31 - 1

/**
 * @param args without the program
 * @param entry address of the file that was started
 * @returns the exit code
 */
export async function main(args: string[], entry: string): Promise<number> {
	const env = process.env
	const language = languageOf(env)
	const t = (text: Text) => text[language]
	// Before the name of the command, `--json` is always for this program.
	const start = args.findIndex((arg) => arg !== '--json')
	const [name, ...rest] = start < 0 ? [] : args.slice(start)
	const command = COMMANDS.find((one) => one.name === name)
	const { raw = false } = command ?? {}
	const isRaw = typeof raw === 'function' ? raw(rest) : raw
	const own = isRaw ? args.slice(0, start) : args
	const end = own.indexOf('--')
	const has = (...names: string[]) =>
		own.some((arg, index) => names.includes(arg) && (end < 0 || index < end))
	const json = has('--json')

	let manifest: Manifest | undefined
	let program: Promise<Program> | undefined
	const cli: Cli = {
		env,
		// The command next to this one, `.js` for npm and `.mjs` in the ZIP.
		server: fileURLToPath(new URL(`gripforge-mcp${extname(entry)}`, entry)),
		language,
		json,
		interactive: Boolean(process.stdin.isTTY && process.stderr.isTTY) && !json,
		t,
		answer: (value, text) => {
			process.stdout.write(`${json ? JSON.stringify(value) : text}\n`)
		},
		note: (text) => {
			process.stderr.write(`${text}\n`)
		},
		async confirm(question) {
			if (!cli.interactive) return false
			const asked = createInterface({ input: process.stdin, output: process.stderr })
			try {
				const reply = await asked.question(
					`${t(question)} ${t({ en: '[y/N]', fr: '[o/N]' })} `
				)
				return /^(?:y|yes|o|oui)$/i.test(reply.trim())
			} finally {
				asked.close()
			}
		},
		manifest: () => (manifest ??= readManifest(entry)),
		settings: () => readSettings(env),
		program: () =>
			(program ??= createProgram({
				entry,
				env,
				log: (line) => cli.note(`gripforge: ${line}`),
				patience: PATIENCE
			}))
	}

	/** What was typed may be quoted, and a key may have been pasted there. */
	const hideKey = (text: string) => {
		const key = env.GRIPFORGE_API_KEY?.trim()
		const known = key ? text.replaceAll(key, '[key]') : text
		return known.replace(/\bgfc?_[\w-]+/g, '[key]')
	}

	const fail = (exit: number, code: string, typed: string, fix?: string) => {
		const message = hideKey(typed)
		const error = { code, message, ...(fix && { how_to_fix: fix }) }
		if (json) cli.answer({ ok: false, error }, '')
		else cli.note(`gripforge: ${message}${fix ? `\n${fix}` : ''}`)
		return exit
	}

	try {
		if (name === '--version' || name === '-v' || name === 'version') {
			const { version } = cli.manifest()
			cli.answer({ version }, version)
			return EXIT.ok
		}
		const isHelp = name === undefined || name === 'help' || name === '--help' || name === '-h'
		if (isHelp || (command && !isRaw && has('--help', '-h'))) {
			const asked = isHelp ? rest.find((arg) => !arg.startsWith('-')) : name
			const about = COMMANDS.find((one) => one.name === asked)
			if (asked && !about) throw unknown(asked)
			cli.answer(helpValue(about), about ? helpOf(about, t) : helpOfAll(t))
			// Nothing was asked: a script that forgot its command must not go on.
			return name === undefined ? EXIT.usage : EXIT.ok
		}
		if (!command) throw unknown(name)
		const given = isRaw
			? rest
			: rest.filter((arg, index) => {
					const stop = rest.indexOf('--')
					return arg !== '--json' || (stop >= 0 && index > stop)
				})
		return await command.run(given, cli)
	} catch (error) {
		if (error instanceof CliError)
			return fail(error.exit, error.code, t(error.text), error.fix && t(error.fix))
		if (error instanceof SettingsError)
			return fail(EXIT.usage, 'settings.invalid', error.message)
		if (error instanceof LocalFailure) {
			const known = contractFailure(cli.manifest(), error.failure).structuredContent.error
			const missing = /^(?:auth\.|sdk\.(?:not_installed|system_unsupported))/
			return fail(
				missing.test(String(known.code)) ? EXIT.missing : EXIT.failed,
				String(known.code),
				String(known.message),
				String(known.how_to_fix)
			)
		}
		throw error
	} finally {
		;(await program?.catch(() => undefined))?.close()
	}
}

const unknown = (name: string) =>
	new CliError(
		EXIT.usage,
		'command.unknown',
		{ en: `Unknown command: ${name}`, fr: `Commande inconnue : ${name}` },
		{ en: 'See "gripforge help".', fr: 'Voir « gripforge help ».' }
	)

const helpValue = (about: Command | undefined) => ({
	commands: (about ? [about] : COMMANDS).map(({ name, usage, summary }) => ({
		name,
		usage: `gripforge ${usage}`,
		summary
	}))
})

const helpOf = ({ usage, summary, help }: Command, t: Cli['t']) =>
	[`gripforge ${usage}`, t(summary), t(help)].filter(Boolean).join('\n\n')

function helpOfAll(t: Cli['t']): string {
	const width = Math.max(...COMMANDS.map(({ name }) => name.length))
	const list = COMMANDS.map(({ name, summary }) => `  ${name.padEnd(width)}  ${t(summary)}`)
	return [
		t({ en: 'Usage: gripforge <command>', fr: 'Utilisation : gripforge <commande>' }),
		'',
		...list,
		'',
		t({
			en: '"gripforge help <command>" says more. --json: an answer for scripts. --version: the version.\nYour key is read from GRIPFORGE_API_KEY, and never from an argument.',
			fr: '« gripforge help <commande> » en dit plus. --json : une réponse pour les scripts. --version : la version.\nVotre clé est lue dans GRIPFORGE_API_KEY, jamais dans un argument.'
		})
	].join('\n')
}
