// The tools of the MCP server, typed by hand or by a script. A call goes through the same relay as the one of an agent, so
// it meets the same checks, the same refusals and the same announced costs.
import { needsYes } from '@gripforgeai/mcp-contract'
import { readFile } from 'node:fs/promises'
import { text as readAll } from 'node:stream/consumers'
import {
	Client,
	InMemoryTransport,
	ProtocolError,
	ProtocolErrorCode
} from '@modelcontextprotocol/client'
import type { CallToolResult, Tool } from '@modelcontextprotocol/client'
import { CliError, EXIT, type Cli, type Command, type Text } from './cli.js'

/** In milliseconds. The relay has its own limits: this one only has to be longer than a big file or the SDK. */
const LONGEST = 24 * 60 * 60_000

type Json = Record<string, unknown>

/** An MCP client of the program itself, without a second process. */
async function connect(cli: Cli) {
	const { relay } = await cli.program()
	const client = new Client({ name: 'gripforge', version: cli.manifest().version })
	const [here, there] = InMemoryTransport.createLinkedPair()
	await relay().connect(there)
	await client.connect(here)
	return client
}

/** Without the cache of the client, which would also check each answer against the list: the server may be newer. */
async function listTools(client: Client): Promise<Tool[]> {
	return (await client.listTools(undefined, { cacheMode: 'bypass' })).tools
}

/** Its texts in the language of the user when this version knows the tool, otherwise those of the server. */
function describe(cli: Cli, tool: Tool) {
	const known = cli.manifest().tools.find(({ name }) => name === tool.name)
	return {
		title: known ? cli.t(known.title) : (tool.title ?? tool.name),
		description: known ? cli.t(known.description) : (tool.description ?? '')
	}
}

const unknownTool = (name: string) =>
	new CliError(
		EXIT.usage,
		'tool.unknown',
		{ en: `Unknown tool: ${name}`, fr: `Outil inconnu : ${name}` },
		{
			en: 'See "gripforge tools". Without a graphical session, the studio tools are not there.',
			fr: 'Voir « gripforge tools ». Sans session graphique, les outils de studio sont absents.'
		}
	)

const usage = (text: Text) =>
	new CliError(EXIT.usage, 'usage.invalid', text, {
		en: 'See "gripforge help call".',
		fr: 'Voir « gripforge help call ».'
	})

async function tools(args: string[], cli: Cli): Promise<number> {
	if (args.length > 1 || args[0]?.startsWith('-'))
		throw usage({ en: 'Give one word at most.', fr: 'Donner un mot au plus.' })
	const all = await listTools(await connect(cli))
	const [word] = args
	const one = all.find(({ name }) => name === word)
	if (one) {
		const { title, description } = describe(cli, one)
		const input = JSON.stringify(one.inputSchema, null, 2)
		cli.answer({ ...one }, `${one.name}: ${title}\n\n${description}\n\n${input}`)
		return EXIT.ok
	}
	const listed = all.map((tool) => ({ name: tool.name, ...describe(cli, tool) }))
	const found = listed.filter((tool) =>
		Object.values(tool).some((text) => text.toLowerCase().includes(word?.toLowerCase() ?? ''))
	)
	if (found.length === 0) throw unknownTool(word ?? '')
	const width = Math.max(...found.map(({ name }) => name.length))
	cli.answer(
		{ tools: found },
		found.map(({ name, title }) => `${name.padEnd(width)}  ${title}`).join('\n')
	)
	return EXIT.ok
}

interface Asked {
	name: string
	input: Json
	yes: boolean
}

async function readCall(args: string[]): Promise<Asked> {
	const words: string[] = []
	let yes = false
	let file: string | undefined
	for (let i = 0; i < args.length; i++) {
		const arg = args[i]!
		if (arg === '--yes') yes = true
		else if (arg === '--input') {
			file = args[++i]
			if (file === undefined)
				throw usage({ en: '--input needs a file.', fr: '--input attend un fichier.' })
		} else if (arg.startsWith('--'))
			throw usage({ en: `Unknown option: ${arg}`, fr: `Option inconnue : ${arg}` })
		else words.push(arg)
	}
	const [name, inline, ...others] = words
	if (name === undefined)
		throw usage({ en: 'Give the name of a tool.', fr: "Donner le nom d'un outil." })
	if (others.length > 0 || (inline !== undefined && file !== undefined))
		throw usage({
			en: 'The arguments are one JSON object, between quotes.',
			fr: 'Les arguments sont un seul objet JSON, entre guillemets.'
		})
	const source = file ?? (inline === '-' ? '-' : undefined)
	const text =
		source === undefined
			? (inline ?? '{}')
			: source === '-'
				? await readAll(process.stdin)
				: await readFile(source, 'utf8').catch(() => {
						throw usage({
							en: 'The file of --input cannot be read.',
							fr: 'Le fichier de --input ne peut pas être lu.'
						})
					})
	return { name, input: readObject(text), yes }
}

/** The text is never quoted back: anything may have been pasted there. */
function readObject(text: string): Json {
	try {
		// Some editors of Windows start a file with a mark.
		const value: unknown = JSON.parse(text.replace(/^\uFEFF/, ''))
		if (value && typeof value === 'object' && !Array.isArray(value)) return value as Json
	} catch {
		// The same answer.
	}
	throw usage({
		en: 'The arguments are not a JSON object, such as \'{"query":"sword"}\'.',
		fr: 'Les arguments ne sont pas un objet JSON, comme \'{"query":"épée"}\'.'
	})
}

/**
 * What to send back once the user has accepted what is announced. Null when nothing waits for a yes.
 * Two places in the contract: `confirm` for a preview, `confirmation.confirm` for a cost.
 */
function waitingFor(output: Json | undefined): string | null {
	const confirmation = output?.confirmation as Json | null | undefined
	const value = confirmation?.confirm ?? output?.confirm
	return typeof value === 'string' && value !== '' ? value : null
}

/**
 * The rule of the contract for an agent, no more and no less. A tool that this version does not know counts as one that
 * needs a yes, unless it says that it only reads. A `confirm` is the yes itself, to what was announced.
 */
function mustAskBefore(cli: Cli, { name, annotations }: Tool, input: Json): boolean {
	if ('confirm' in input) return false
	const known = cli.manifest().tools.find((tool) => tool.name === name)
	return known ? needsYes(known, input) : !annotations?.readOnlyHint
}

async function call(args: string[], cli: Cli): Promise<number> {
	const { name, input, yes } = await readCall(args)
	const client = await connect(cli)
	const tool = (await listTools(client)).find((one) => one.name === name)
	if (!tool) throw unknownTool(name)
	const { title } = describe(cli, tool)

	const send = async (given: Json) => {
		try {
			return await client.callTool({ name, arguments: given }, { timeout: LONGEST })
		} catch (error) {
			if (!(error instanceof ProtocolError)) throw error
			// Refused before the tool: the server has its own list.
			if (error.code === ProtocolErrorCode.InvalidParams) throw unknownTool(name)
			throw new CliError(EXIT.failed, 'service.no_answer', {
				en: `The server could not handle the call: ${error.message}`,
				fr: `Le serveur n'a pas pu traiter l'appel : ${error.message}`
			})
		}
	}

	if (mustAskBefore(cli, tool, input) && !yes) {
		const question = {
			en: `${name}: ${title}. Do it?`,
			fr: `${name} : ${title}. Le faire ?`
		}
		if (!(await cli.confirm(question)))
			throw new CliError(
				EXIT.confirm,
				'confirm.needed',
				{
					en: `${name} needs your yes: nothing was done.`,
					fr: `${name} attend votre oui : rien n'a été fait.`
				},
				{
					en: 'Call it again with --yes, once the user has accepted.',
					fr: "Relancer avec --yes, une fois que l'utilisateur a accepté."
				}
			)
	}

	// The server may announce again after a yes: the price has changed, or the yes came too late.
	for (let given = input; ;) {
		const result = await send(given)
		const output = result.structuredContent as Json | undefined
		const token = result.isError ? null : waitingFor(output)
		if (token === null) return finish(cli, result)
		print(cli, result)
		const accepted = await cli.confirm({
			en: `${name}: nothing is done yet. Accept what is announced above?`,
			fr: `${name} : rien n'est encore fait. Accepter ce qui est annoncé ci-dessus ?`
		})
		if (!accepted) break
		given = { ...input, confirm: token }
	}
	cli.note(
		cli.t({
			en: 'Nothing was done. To accept, call it again with the same arguments and "confirm", from the answer.',
			fr: "Rien n'a été fait. Pour accepter, relancer avec les mêmes arguments et « confirm », pris dans la réponse."
		})
	)
	return EXIT.confirm
}

/** Prints the answer, then stays as long as what it opened: a game is served, or a studio is shown, by this program. */
async function finish(cli: Cli, result: CallToolResult): Promise<number> {
	print(cli, result)
	if (result.isError) {
		const { code } = Object((result.structuredContent as Json | undefined)?.error)
		return /^(?:auth\.|sdk\.(?:not_installed|system_unsupported))/.test(String(code))
			? EXIT.missing
			: EXIT.failed
	}
	await (await cli.program()).ended()
	return EXIT.ok
}

function print(cli: Cli, { isError, structuredContent, content }: CallToolResult) {
	const value = (structuredContent as Json | undefined) ?? ({ content } as Json)
	const text = content.flatMap((part) => (part.type === 'text' ? [part.text] : [])).join('\n')
	if (isError && !cli.json) {
		// Which arguments, and why: the text only says that they are listed.
		const { fields } = Object(value.error)
		const wrong = Object.entries(Object(fields)).map(
			([path, why]) => `  ${path}: ${String(why)}`
		)
		cli.note([`gripforge: ${text}`, ...wrong].join('\n'))
	} else cli.answer(isError ? { ok: false, ...value } : value, JSON.stringify(value, null, 2))
}

export const callCommands: Command[] = [
	{
		name: 'tools',
		usage: 'tools [tool | word] [--json]',
		summary: {
			en: 'List the tools, or describe one',
			fr: 'Lister les outils, ou en décrire un'
		},
		help: {
			en: `The name of a tool gives its description and its arguments. Another word filters the list. The list is the one of
the server; without a key, it is the one of this version.

  gripforge tools
  gripforge tools texture
  gripforge tools asset_search`,
			fr: `Le nom d'un outil donne sa description et ses arguments. Un autre mot filtre la liste. La liste est celle du
serveur ; sans clé, c'est celle de cette version.

  gripforge tools
  gripforge tools texture
  gripforge tools asset_search`
		},
		run: tools
	},
	{
		name: 'call',
		usage: "call <tool> ['<json>' | - | --input <file>] [--yes] [--json]",
		summary: { en: 'Call a tool', fr: 'Appeler un outil' },
		help: {
			en: `Calls a tool as an agent does. The arguments are one JSON object: between quotes, in a file (--input), or on the
standard input (-).

  gripforge call account_get
  gripforge call asset_search '{"query":"sword"}'
  gripforge call asset_search --input search.json

What costs, invites or deletes is announced first, and nothing is done. In a terminal, you are asked for your yes. In a
script, the exit code is 3: call again with the same arguments and the "confirm" of the answer. --yes does not replace it.
A tool that publishes, changes what pays, the current version or the licenses of an asset, or a file of yours, asks before.
The same to remove an image, to move assets to another project or out of theirs, and to share a game, stop sharing it, put it
in the trash, take it back to a version or merge a branch into it. --yes answers in a script.

When a game is served or a studio window is open, the command stays until it is stopped or closed.

Exit codes: 0 done, 1 refused or failed, 2 badly written, 3 waits for your yes, 4 a key or the SDK is missing.`,
			fr: `Appelle un outil comme le fait un agent. Les arguments sont un seul objet JSON : entre guillemets, dans un fichier
(--input), ou sur l'entrée standard (-).

  gripforge call account_get
  gripforge call asset_search '{"query":"épée"}'
  gripforge call asset_search --input recherche.json

Ce qui coûte, invite ou supprime est d'abord annoncé, et rien n'est fait. Dans un terminal, votre oui est demandé. Dans un
script, le code de sortie est 3 : relancer avec les mêmes arguments et le « confirm » de la réponse. --yes ne le remplace pas.
Un outil qui publie, change ce qui paie, la version courante ou les licences d'un asset, ou un fichier à vous, demande avant.
De même pour retirer une image, ranger des assets dans un autre projet ou les sortir du leur, et pour mettre un jeu en ligne,
l'en retirer, le mettre à la corbeille, le ramener à une version ou y fusionner une branche. --yes répond dans un script.

Quand un jeu est servi ou qu'une fenêtre de studio est ouverte, la commande reste jusqu'à leur arrêt.

Codes de sortie : 0 fait, 1 refusé ou échoué, 2 mal écrit, 3 attend votre oui, 4 il manque une clé ou le SDK.`
		},
		run: call
	}
]
