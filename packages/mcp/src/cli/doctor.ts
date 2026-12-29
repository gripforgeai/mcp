// Says what is ready on this computer, and what to do about the rest: the key and what it may do, the version of this
// program, the system and the SDK. The key is never shown, nor anything about the account but the rights of the key.
import { realpathSync } from 'node:fs'
import { contractFailure, type Failure } from '@gripforgeai/mcp-core'
import { LocalFailure } from '../local/index.js'
import type { Program } from '../program.js'
import { failureOf } from '../proxy/failure.js'
import { agentStates, findProgram } from './agents/index.js'
import { CliError, EXIT, type Cli, type Command, type Text } from './cli.js'
import { gameFolder } from './sdk.js'

interface Check {
	name: 'program' | 'system' | 'key' | 'rights' | 'sdk' | 'game' | 'agent' | 'command'
	/** False when there is something to do. */
	ok: boolean
	found: string
	fix?: string
}

export const doctorCommand: Command = {
	name: 'doctor',
	usage: 'doctor',
	summary: {
		en: 'Check the key, its rights, the SDK and this computer',
		fr: 'Vérifier la clé, ses droits, le SDK et ce poste'
	},
	help: {
		en: 'Ends with 4 when something is missing, and says what to do. --json: an answer for scripts.',
		fr: 'Finit par 4 quand il manque quelque chose, et dit quoi faire. --json : une réponse pour les scripts.'
	},
	async run(args, cli) {
		if (args.length > 0)
			throw new CliError(EXIT.usage, 'command.usage', {
				en: 'gripforge doctor takes no argument.',
				fr: 'gripforge doctor ne prend aucun argument.'
			})
		const program = await cli.program()
		const { http } = program
		const checks: Check[] = [
			{ name: 'program', ok: true, found: `gripforge ${program.manifest.version}` },
			{
				name: 'system',
				ok: true,
				found: `${process.platform}-${process.arch}, Node ${process.versions.node}`
			},
			...(await access(program, cli)),
			...(await games(program, cli)),
			...agents(cli),
			...otherCommand(cli)
		]
		const ok = checks.every((check) => check.ok)
		const lines = checks.map(({ name, ok, found, fix }) => {
			const line = `${ok ? 'ok ' : '!! '}${name.padEnd(8)} ${found}`
			return fix ? `${line}\n           ${fix}` : line
		})
		cli.answer(http.hideKey({ ok, checks }), http.hideKey(lines.join('\n')))
		return ok ? EXIT.ok : EXIT.missing
	}
}

/** A failure of the contract, as a line of the answer. */
function failed(program: Program, name: Check['name'], failure: Failure): Check {
	const { error } = contractFailure(program.manifest, failure).structuredContent
	return { name, ok: false, found: String(error.message), fix: String(error.how_to_fix) }
}

/** The key, then what the hosted server says that it may do. Without a key, nothing is called. */
async function access(program: Program, cli: Cli): Promise<Check[]> {
	const { settings, hosted } = program
	if (settings.refusal) return [failed(program, 'key', { code: settings.refusal })]
	const found = cli.t({
		en: 'given in GRIPFORGE_API_KEY, not shown',
		fr: 'donnée dans GRIPFORGE_API_KEY, non affichée'
	})
	const key: Check = { name: 'key', ok: true, found }
	try {
		const result = await hosted.callTool({ name: 'account_get', arguments: {} })
		const answer = result.structuredContent as
			| { key?: { scopes?: unknown }; error?: { message?: unknown; how_to_fix?: unknown } }
			| undefined
		const scopes = answer?.key?.scopes
		if (!result.isError && Array.isArray(scopes))
			return [key, { name: 'rights', ok: true, found: scopes.join(', ') || '-' }]
		const { message, how_to_fix: fix } = answer?.error ?? {}
		if (typeof message !== 'string' || typeof fix !== 'string')
			return [key, failed(program, 'rights', { code: 'service.no_answer' })]
		return [key, { name: 'rights', ok: false, found: message, fix }]
	} catch (error) {
		return [key, failed(program, 'rights', failureOf(error))]
	}
}

const NONE: Record<'system' | 'installed', Text> = {
	system: {
		en: 'none for this system: the SDK only exists for Linux x64 today',
		fr: 'aucun pour ce système : le SDK n’existe aujourd’hui que pour Linux x64'
	},
	installed: { en: 'not installed', fr: 'pas installé' }
}

async function games({ sdk, settings, manifest }: Program, cli: Cli): Promise<Check[]> {
	// Nothing to do about it: the rest of the command works.
	if (!sdk.supported) return [{ name: 'sdk', ok: true, found: cli.t(NONE.system) }]
	const installed = (await sdk.installed()).map(({ id }) => id)
	if (installed.length === 0)
		return [
			{ name: 'sdk', ok: false, found: cli.t(NONE.installed), fix: 'gripforge sdk install' }
		]
	const list = `${installed.join(', ')} (${settings.sdkFolder})`
	const checks: Check[] = [{ name: 'sdk', ok: true, found: list }]
	// Only when the folder holds a game that keeps a version.
	try {
		const { kept, version } = await sdk.projectVersion(gameFolder(process.cwd()))
		if (kept !== null) checks.push({ name: 'game', ok: true, found: `SDK ${version.id}` })
	} catch (error) {
		if (!(error instanceof LocalFailure)) throw error
		const { error: said } = contractFailure(manifest, error.failure).structuredContent
		const fix = 'gripforge sdk versions'
		checks.push({ name: 'game', ok: false, found: String(said.message), fix })
	}
	return checks
}

/** The agents that are there. Not being connected is a choice: it is only said. */
function agents(cli: Cli): Check[] {
	return agentStates(cli)
		.filter(({ installed }) => installed)
		.map(({ id, name, connected }) => {
			if (connected === null) {
				const text = { en: 'its settings cannot be read', fr: 'réglages illisibles' }
				return { name: 'agent', ok: false, found: `${name}: ${cli.t(text)}` }
			}
			const text = connected
				? { en: 'connected', fr: 'relié' }
				: { en: 'not connected', fr: 'pas relié' }
			const fix = connected ? {} : { fix: `gripforge connect ${id}` }
			return { name: 'agent', ok: true, found: `${name}: ${cli.t(text)}`, ...fix }
		})
}

/** Another program may have the same name, and come first in the PATH: a former version, for example. */
function otherCommand(cli: Cli): Check[] {
	try {
		const first = findProgram('gripforge', { env: cli.env, platform: process.platform })
		if (!first) return []
		const path = first.before[0] ?? first.command
		if (realpathSync(path) === realpathSync(cli.server)) return []
		return [
			{
				name: 'command',
				ok: true,
				found: cli.t({
					en: `"gripforge" starts another program here: ${path}`,
					fr: `« gripforge » lance ici un autre programme : ${path}`
				}),
				fix: cli.t({
					en: 'To use this one, remove the other, or put this one before it in the PATH.',
					fr: "Pour prendre celui-ci, retirez l'autre, ou placez celui-ci avant dans le PATH."
				})
			}
		]
	} catch {
		// It cannot be read: nothing is known about it.
		return []
	}
}
