import { statSync } from 'node:fs'
import { dirname } from 'node:path'
import { isDeepStrictEqual, parseArgs } from 'node:util'
import { CliError, EXIT, type Cli, type Text } from '../cli.js'
import { AGENTS, type Agent } from './agents.js'
import { findProgram, type Found } from './find.js'
import { NAME, type Entry } from './formats.js'
import { hasKey, hostOf, settingsFailure, type Host } from './host.js'
import { readSettingsFile, writeSettingsFile } from './settings-file.js'
import { start } from './start.js'

export const AGENT_NAMES = AGENTS.map(({ id }) => id).join('|')

/** Connects an agent for good. */
export async function connect(args: string[], cli: Cli, host = hostOf(cli)): Promise<number> {
	const { agent, yes, replace } = readArgs(args, ['yes', 'replace'])
	const program = requireInstalled(agent, host)
	requireLasting(host)
	const file = agent.file(host)
	const entry = agent.entry(host)
	const { text, current } = read(agent, file, entry)
	const about = { agent: agent.id, file, key: hasKey(host) }
	const key = hasKey(host) ? '' : `\n${cli.t(NO_KEY)}`
	if (current && same(current, entry)) {
		const done = {
			en: `${agent.name} is already connected to GripForge. Nothing to write.`,
			fr: `${agent.name} est déjà relié à GripForge. Rien à écrire.`
		}
		cli.answer({ ok: true, changed: false, ...about }, cli.t(done) + key)
		return EXIT.ok
	}
	if (current && !isOwn(current, entry) && !replace) {
		const names = namesOf(current)
		throw new CliError(
			EXIT.confirm,
			'agent.other_entry',
			{
				en: `${file} already has an entry "${NAME}" that this command did not write (${names}). It is kept as it is.`,
				fr: `${file} a déjà une entrée « ${NAME} » que cette commande n'a pas écrite (${names}). Elle est gardée telle quelle.`
			},
			{
				en: `To put this one in its place, add --replace:\n${agent.format.show(entry)}`,
				fr: `Pour mettre celle-ci à la place, ajoutez --replace :\n${agent.format.show(entry)}`
			}
		)
	}
	const after = agent.commands ? null : edit(agent, file, text, entry)
	const shown = agent.format.show(entry)
	const plan = {
		en: `${current ? 'To replace' : 'To add'} in ${file}, where the rest is kept:\n\n${shown}\n\nYour key is not in it: only the name of the variable that holds it.`,
		fr: `${current ? 'À remplacer' : 'À ajouter'} dans ${file}, où le reste est gardé :\n\n${shown}\n\nVotre clé n'y est pas : seulement le nom de la variable qui la porte.`
	}
	if (!(await agreed(cli, plan, yes, { ...about, entry }))) return EXIT.confirm

	if (agent.commands && program) {
		if (current) await ask(agent, program, agent.commands.remove, host)
		try {
			await ask(agent, program, agent.commands.add(entry), host)
			const written = read(agent, file, entry).current
			if (!written || !same(written, entry)) throw notKept(agent, file)
		} catch (error) {
			throw current ? putBack(agent, file, current, error) : error
		}
	} else if (after !== null) writeSettingsFile(file, text, after)
	const done = {
		en: `${agent.name} is connected to GripForge. If it is open, restart it.`,
		fr: `${agent.name} est relié à GripForge. S'il est ouvert, relancez-le.`
	}
	cli.answer({ ok: true, changed: true, ...about, entry }, cli.t(done) + key)
	return EXIT.ok
}

/** Takes away the entry of GripForge. */
export async function disconnect(args: string[], cli: Cli, host = hostOf(cli)): Promise<number> {
	const { agent, yes } = readArgs(args, ['yes'])
	const file = agent.file(host)
	const about = { agent: agent.id, file }
	const { text, current } = read(agent, file, null)
	if (text === null || !current) {
		const done = {
			en: `${agent.name} is not connected to GripForge. Nothing to change.`,
			fr: `${agent.name} n'est pas relié à GripForge. Rien à changer.`
		}
		cli.answer({ ok: true, changed: false, ...about }, cli.t(done))
		return EXIT.ok
	}
	const names = namesOf(current)
	if (!isOwn(current, agent.entry(host)))
		throw new CliError(
			EXIT.failed,
			'agent.other_entry',
			{
				en: `The entry "${NAME}" of ${file} is not as "connect" writes it (${names}). It is kept as it is.`,
				fr: `L'entrée « ${NAME} » de ${file} n'est pas telle que « connect » l'écrit (${names}). Elle est gardée telle quelle.`
			},
			{ en: 'Take it out yourself.', fr: 'Retirez-la vous-même.' }
		)
	const program = agent.commands ? requireInstalled(agent, host) : null
	const after = agent.commands ? null : edit(agent, file, text, null)
	const plan = {
		en: `To take out of ${file}, where the rest is kept: the entry "${NAME}" (${names}).`,
		fr: `À retirer de ${file}, où le reste est gardé : l'entrée « ${NAME} » (${names}).`
	}
	if (!(await agreed(cli, plan, yes, about))) return EXIT.confirm
	if (agent.commands && program) {
		await ask(agent, program, agent.commands.remove, host)
		if (read(agent, file, null).current) throw notKept(agent, file)
	} else if (after !== null) writeSettingsFile(file, text, after)
	const done = {
		en: `${agent.name} is no longer connected to GripForge.`,
		fr: `${agent.name} n'est plus relié à GripForge.`
	}
	cli.answer({ ok: true, changed: true, ...about }, cli.t(done))
	return EXIT.ok
}

export const NO_KEY: Text = {
	en: 'No key is known here: set GRIPFORGE_API_KEY where the agent is started.',
	fr: "Aucune clé n'est connue ici : donnez GRIPFORGE_API_KEY là où l'agent est lancé."
}

export function notInstalled(agent: Agent): CliError {
	const what = agent.program ? ` ("${agent.program}")` : ''
	return new CliError(
		EXIT.missing,
		'agent.not_installed',
		{
			en: `${agent.name}${what} was not found on this computer. Nothing was downloaded or changed.`,
			fr: `${agent.name}${what} est introuvable sur ce poste. Rien n'a été téléchargé ni modifié.`
		},
		{
			en: `Install ${agent.name} as its documentation says, then run this command again.`,
			fr: `Installez ${agent.name} comme le dit sa documentation, puis relancez cette commande.`
		}
	)
}

function readArgs(args: string[], names: ('yes' | 'replace')[]) {
	const known = Object.fromEntries(names.map((name) => [name, { type: 'boolean' as const }]))
	let given
	try {
		given = parseArgs({ args, options: known, allowPositionals: true })
	} catch {
		throw usage()
	}
	const agent = AGENTS.find(({ id }) => id === given.positionals[0])
	if (!agent || given.positionals.length > 1) throw usage()
	return { agent, yes: given.values.yes === true, replace: given.values.replace === true }
}

/** What was typed is not repeated: a key may have been pasted there. */
const usage = () =>
	new CliError(
		EXIT.usage,
		'command.usage',
		{
			en: `One agent is expected: ${AGENT_NAMES}.`,
			fr: `Un agent est attendu : ${AGENT_NAMES}.`
		},
		{ en: 'See "gripforge help connect".', fr: 'Voir « gripforge help connect ».' }
	)

function requireInstalled(agent: Agent, host: Host): Found | null {
	const program = agent.program ? findProgram(agent.program, host) : null
	if (program) return program
	// An application is there when its folder of settings is.
	const folder = agent.program ? undefined : dirname(agent.file(host))
	if (folder && statSync(folder, { throwIfNoEntry: false })?.isDirectory()) return null
	throw notInstalled(agent)
}

/** Also true when it is there and cannot be started: `connect` then says why. */
export function isInstalled(agent: Agent, host: Host): boolean {
	try {
		requireInstalled(agent, host)
		return true
	} catch (error) {
		return error instanceof CliError && error.code !== 'agent.not_installed'
	}
}

/** What npx downloads is taken away one day: the agent would not find the program any more. */
function requireLasting({ server }: Host) {
	if (!server.args.some((path) => /[\\/]_npx[\\/]/.test(path))) return
	throw new CliError(
		EXIT.missing,
		'agent.temporary_program',
		{
			en: 'This program was started by npx, from a folder that npm empties: the agent would lose it.',
			fr: "Ce programme a été lancé par npx, dans un dossier que npm vide : l'agent le perdrait."
		},
		{
			en: 'Install it first, then run this command again.',
			fr: "Installez-le d'abord, puis relancez cette commande."
		}
	)
}

/** The file as it is, and its entry. */
function read(agent: Agent, file: string, entry: Entry | null) {
	const text = readSettingsFile(file)
	const { format } = agent
	const current = text && byHand(agent, file, entry, () => format.entry(format.parse(text)))
	return { text, current: current || null }
}

const edit = (agent: Agent, file: string, text: string | null, entry: Entry | null) =>
	byHand(agent, file, entry, () => agent.format.edit(text ?? '', entry))

/** A file that cannot be used is left alone: the user gets what to do in it. */
function byHand<T>(agent: Agent, file: string, entry: Entry | null, work: () => T): T {
	try {
		return work()
	} catch (error) {
		if (!(error instanceof CliError)) throw error
		const { en, fr } = error.text
		const shown = entry && agent.format.show(entry)
		throw settingsFailure(
			{ en: `${file} is left as it is. ${en}`, fr: `${file} est laissé tel quel. ${fr}` },
			shown
				? {
						en: `Put this there yourself:\n${shown}`,
						fr: `Mettez-y ceci vous-même :\n${shown}`
					}
				: {
						en: `Take the entry "${NAME}" out yourself.`,
						fr: `Retirez vous-même l'entrée « ${NAME} ».`
					}
		)
	}
}

async function agreed(cli: Cli, plan: Text, yes: boolean, about: Record<string, unknown>) {
	if (!cli.json) cli.note(cli.t(plan))
	if (yes) return true
	if (await cli.confirm({ en: 'Do it?', fr: 'Le faire ?' })) return true
	const message = cli.t({ en: 'Nothing was changed.', fr: "Rien n'a été modifié." })
	const fix = cli.t({
		en: 'To agree without a question, add --yes.',
		fr: 'Pour accepter sans question, ajoutez --yes.'
	})
	cli.answer(
		{ ok: false, error: { code: 'confirm.needed', message, how_to_fix: fix }, ...about },
		cli.interactive ? message : `${message} ${fix}`
	)
	return false
}

/** Its own words are not shown: they may repeat the settings. */
async function ask(agent: Agent, program: Found, args: string[], { env }: Host) {
	if ((await start(program, args, { env, quiet: true })) === 0) return
	const command = `${agent.program} ${args.slice(0, 2).join(' ')}`
	throw settingsFailure({
		en: `${agent.name} refused the change: "${command}" failed.`,
		fr: `${agent.name} a refusé la modification : « ${command} » a échoué.`
	})
}

/**
 * Claude Code refuses a name that is taken, so the previous entry is already out. It goes back into the file, not through
 * a command: a key of the user may be in it, and the arguments of a command can be seen.
 * @returns the error to throw
 */
function putBack(agent: Agent, file: string, previous: Entry, cause: unknown): unknown {
	if (!(cause instanceof CliError)) return cause
	const { en, fr } = cause.text
	try {
		const text = readSettingsFile(file)
		writeSettingsFile(file, text, agent.format.edit(text ?? '', previous))
	} catch {
		const names = namesOf(previous)
		return settingsFailure({
			en: `${en} The previous entry "${NAME}" (${names}) could not be put back in ${file}: write it again.`,
			fr: `${fr} L'entrée « ${NAME} » précédente (${names}) n'a pas pu être remise dans ${file} : écrivez-la de nouveau.`
		})
	}
	return settingsFailure({
		en: `${en} The previous entry was put back.`,
		fr: `${fr} L'entrée précédente a été remise.`
	})
}

const notKept = (agent: Agent, file: string) =>
	settingsFailure({
		en: `${agent.name} did not make the change. Look at ${file}.`,
		fr: `${agent.name} n'a pas fait la modification. Regardez ${file}.`
	})

/** An agent may leave out, or add, what is the default. */
function normal({ type = 'stdio', env = {}, ...rest }: Entry): Entry {
	return { type, env, ...rest }
}

const same = (one: Entry, other: Entry) => isDeepStrictEqual(normal(one), normal(other))

/** It starts the program of this package, wherever it is. */
const startsProgram = ({ args }: Entry) =>
	/[\\/]gripforge-mcp\.m?js$/.test(String(Array.isArray(args) ? args[0] : ''))

/** Written by this command, for another place of the program or by another version. */
function isOwn(current: Entry, entry: Entry): boolean {
	const { command, args, env_vars: passed } = entry
	const moved = { ...current, command, args, ...(passed ? { env_vars: passed } : {}) }
	return same(moved, entry) && startsProgram(current)
}

/** The names of what is there, never the values: a key may be one of them. */
const namesOf = (entry: Entry) => Object.keys(entry).join(', ')
