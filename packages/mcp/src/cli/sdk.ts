// `gripforge sdk`: `install`, `versions` and `use` are the tools of the SDK, said for a person. Any other command goes to
// `bin/sdk` of the version of the game, with its arguments, its outputs and its exit code untouched.
import { spawn } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { constants } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { contractWarning } from '@gripforgeai/mcp-core'
import { LocalFailure } from '../local/index.js'
import type { Program } from '../program.js'
import { CliError, EXIT, type Cli, type Command, type Text } from './cli.js'
import { passSignals } from './signals.js'

type Sdk = Program['sdk']

const USAGE: Text = {
	en: [
		'gripforge sdk install [version]   download, check and install a version (the current one without a name)',
		'gripforge sdk versions            the versions that are published and installed',
		'gripforge sdk use <version>       the game of this folder takes an installed version',
		'gripforge sdk <command> ...       run by bin/sdk of the version of the game: new, list, check, template, demo, --help'
	].join('\n'),
	fr: [
		'gripforge sdk install [version]   télécharge, vérifie et installe une version (la courante sans nom)',
		'gripforge sdk versions            les versions publiées et installées',
		'gripforge sdk use <version>       le jeu de ce dossier prend une version installée',
		'gripforge sdk <commande> ...      lancée par bin/sdk de la version du jeu : new, list, check, template, demo, --help'
	].join('\n')
}

/** The texts of the contract speak of tools: for these errors, the command that does it is said instead. */
const KNOWN: Record<string, { exit: number; text: Text; fix?: Text }> = {
	'sdk.not_installed': {
		exit: EXIT.missing,
		text: {
			en: 'This version of the SDK is not installed on this computer.',
			fr: 'Cette version du SDK n’est pas installée sur ce poste.'
		},
		fix: {
			en: 'Run "gripforge sdk install", or "gripforge sdk versions" to see the versions.',
			fr: 'Lancez « gripforge sdk install », ou « gripforge sdk versions » pour voir les versions.'
		}
	},
	'sdk.system_unsupported': {
		exit: EXIT.missing,
		text: {
			en: 'The SDK only exists for Linux x64 today. Nothing was downloaded.',
			fr: 'Le SDK n’existe aujourd’hui que pour Linux x64. Rien n’a été téléchargé.'
		}
	},
	'sdk.version_unknown': {
		exit: EXIT.failed,
		text: {
			en: 'This version of the SDK cannot be downloaded.',
			fr: 'Cette version du SDK ne peut pas être téléchargée.'
		},
		fix: {
			en: 'Run "gripforge sdk versions" to see the versions.',
			fr: 'Lancez « gripforge sdk versions » pour voir les versions.'
		}
	}
}

/** The names that are not passed on. None is a command of `bin/sdk`: new, demo, template, check, list. */
const OWN = ['install', 'versions', 'use']

export const sdkCommand: Command = {
	name: 'sdk',
	usage: 'sdk <install|versions|use|command of the SDK> [arguments]',
	summary: {
		en: 'Install the SDK of games and run its commands',
		fr: 'Installer le SDK de jeux et lancer ses commandes'
	},
	help: USAGE,
	raw: ([command]) => !OWN.includes(command ?? ''),
	async run(args, cli) {
		const [command, ...rest] = args
		if (command === undefined) throw usage()
		const program = await cli.program()
		try {
			if (command === 'install') return await install(program, rest, cli)
			if (command === 'versions') return await versions(program, rest, cli)
			if (command === 'use') return await use(program.sdk, rest, cli)
			return await relay(program.sdk, args, cli)
		} catch (error) {
			const code = error instanceof LocalFailure ? error.failure.code : ''
			const known = KNOWN[code]
			if (known) throw new CliError(known.exit, code, known.text, known.fix)
			throw error
		}
	}
}

const usage = () =>
	new CliError(
		EXIT.usage,
		'command.usage',
		{
			en: 'This command of the SDK is not written like that.',
			fr: 'Cette commande du SDK ne s’écrit pas ainsi.'
		},
		USAGE
	)

/** The arguments of `install`, `versions` and `use`. */
function read(args: string[], most: number) {
	if (args.length > most || args.some((word) => word.startsWith('-'))) throw usage()
	return args[0]
}

const megabytes = (bytes: number, cli: Cli) =>
	`${Math.ceil(bytes / 1e6)} ${cli.t({ en: 'MB', fr: 'Mo' })}`

async function install({ sdk }: Program, args: string[], cli: Cli) {
	const word = read(args, 1)
	const never = new AbortController().signal
	const asked = word === undefined ? {} : { version: word }
	const { version, path } = await sdk.download(asked, never, (id, received, size) =>
		cli.note(`SDK ${id}: ${megabytes(received, cli)} / ${megabytes(size, cli)}`)
	)
	cli.answer(
		{ version, path },
		cli.t({
			en: `SDK ${version} is installed in ${path}`,
			fr: `Le SDK ${version} est installé dans ${path}`
		})
	)
	return EXIT.ok
}

async function versions({ sdk, manifest, http }: Program, args: string[], cli: Cli) {
	read(args, 0)
	const warningOf = (code: string, detail: string) => contractWarning(manifest, { code, detail })
	const found = await sdk.list(warningOf, new AbortController().signal)
	// Not the same as a list that is empty: a script must not take one for the other.
	const failed = found.warnings.find(({ code }) => code === 'sdk.channel_unavailable')
	const { project, kept } = await currentGame(sdk)
	const lines = [
		`${cli.t({ en: 'Folder of the SDK', fr: 'Dossier du SDK' })}: ${found.folder}`,
		cli.t({ en: 'Published:', fr: 'Publiées :' })
	]
	for (const { version, current, installed, size_bytes: size } of found.available) {
		const marks = [
			current && cli.t({ en: 'current', fr: 'courante' }),
			installed && cli.t({ en: 'installed', fr: 'installée' }),
			size !== null && megabytes(size, cli)
		]
		const said = marks.filter(Boolean).join(', ')
		lines.push(`  ${version}${said && `  (${said})`}`)
	}
	if (failed) lines.push(`  ${cli.t({ en: 'could not be read', fr: 'liste illisible' })}`)
	else if (found.available.length === 0) lines.push(`  ${cli.t({ en: 'none', fr: 'aucune' })}`)
	lines.push(cli.t({ en: 'Installed:', fr: 'Installées :' }))
	for (const { version } of found.installed) {
		const used = cli.t({ en: `used by ${project}`, fr: `utilisée par ${project}` })
		lines.push(`  ${version}${version === kept ? `  (${used})` : ''}`)
	}
	if (found.installed.length === 0) lines.push(`  ${cli.t({ en: 'none', fr: 'aucune' })}`)
	for (const warning of found.warnings) {
		const fix = warning === failed ? `\n${warning.how_to_fix}` : ''
		cli.note(`gripforge: ${http.hideKey(warning.message + fix)}`)
	}
	const value = failed ? { ok: false, error: failed, ...found } : found
	cli.answer(http.hideKey(value), http.hideKey(lines.join('\n')))
	return failed ? EXIT.failed : EXIT.ok
}

async function use(sdk: Sdk, args: string[], cli: Cli) {
	const word = read(args, 1)
	if (word === undefined) throw usage()
	const { project, version } = await sdk.use(word, gameFolder(process.cwd()))
	cli.answer(
		{ project, version: version.id },
		cli.t({
			en: `${project} now uses SDK ${version.id}`,
			fr: `${project} utilise maintenant le SDK ${version.id}`
		})
	)
	return EXIT.ok
}

/** The folder, from this one upwards, that holds a game. Without one, this folder. */
export function gameFolder(from: string): string {
	for (let folder = from; ; folder = dirname(folder)) {
		if (existsSync(join(folder, 'project.gripforge'))) return folder
		if (folder === dirname(folder)) return from
	}
}

/** Only to mark a line: without a version for this folder, there is nothing to mark. */
async function currentGame(sdk: Sdk) {
	return sdk.projectVersion(gameFolder(process.cwd())).catch(() => ({ project: '', kept: null }))
}

/**
 * The folder of the game that a command is about: the one it names for `new` and `check`, else the one it is typed in.
 * The other commands name a template or a demo, not a game.
 */
function gameOf([command, ...args]: string[]): string {
	const named = command === 'new' || command === 'check'
	const path = named ? args.find((arg) => !arg.startsWith('-')) : undefined
	if (path === undefined) return gameFolder(process.cwd())
	const whole = resolve(path)
	const isFile = statSync(whole, { throwIfNoEntry: false })?.isFile()
	return isFile ? dirname(whole) : whole
}

async function relay(sdk: Sdk, args: string[], cli: Cli) {
	const [command] = args
	const isNew = command === 'new'
	const { project, kept, version } = await sdk.projectVersion(gameOf(args), isNew)
	const code = await handOver(join(version.path, 'bin', 'sdk'), args, cli.env)
	// As for `sdk_run`: a game that is made or checked keeps the version that did it. One that `new` refused is not its own.
	const did = isNew ? code === 0 : command === 'check' && kept === null
	if (did && existsSync(join(project, 'project.gripforge'))) await sdk.keep(project, version.id)
	return code
}

/** Runs the program on the terminal of this one, and ends as it does. */
function handOver(program: string, args: string[], env: NodeJS.ProcessEnv): Promise<number> {
	return new Promise((done, failed) => {
		const child = spawn(process.execPath, [program, ...args], {
			// The key is for the server of GripForge only.
			env: { ...env, GRIPFORGE_API_KEY: undefined },
			stdio: 'inherit'
		})
		const over = passSignals(child)
		child.once('error', (error) => {
			over()
			failed(error)
		})
		child.once('close', (code, signal) => {
			over()
			done(code ?? 128 + (signal ? constants.signals[signal] : 0))
		})
	})
}
