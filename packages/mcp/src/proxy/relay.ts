// The server that the agent talks to. It publishes again what the hosted server lists and passes the calls on,
// except for the tools of this computer, which run in src/local/. docs/design/received-schemas.md says why it
// uses the low-level server.
import { hiddenBy, toolListEntry, type Manifest } from '@gripforgeai/mcp-contract'
import { contractFailure, type Failure, type HttpClient } from '@gripforgeai/mcp-core'
import {
	ProtocolError,
	ProtocolErrorCode,
	Server,
	type CallToolResult,
	type Tool
} from '@modelcontextprotocol/server'
import { LocalFailure, type LocalTools } from '../local/index.js'
import { localGuide, localRecipe } from '../local/recipe.js'
import { isStudioTool, type ClosedWindows, type OpenStudio } from '../studio/index.js'
import { failureOf } from './failure.js'
import type { Hosted } from './hosted.js'

export interface RelayOptions {
	manifest: Manifest
	/** Error given to every call when there is no usable key. Nothing is sent then. */
	refusal: Failure['code'] | null
	hosted: Hosted
	local?: LocalTools
	/** False on a computer that cannot show a window: the studio tools are then neither listed nor called. */
	studios?: boolean
	/** Completes the answer of studio_open. Without it, that answer goes through like the others. */
	openStudio?: OpenStudio
	/** Knows the works whose window is gone. */
	closed?: ClosedWindows
	/** Applied to all that comes from the hosted server: whatever it quotes, the agent never reads the key. */
	hideKey: HttpClient['hideKey']
	log: (line: string) => void
}

/** Makes a server for each connection, as the SDK asks. */
export function createRelay({
	manifest,
	refusal,
	hosted,
	local = new Map(),
	studios = true,
	openStudio,
	closed,
	hideKey,
	log
}: RelayOptions): () => Server {
	const { version, instructions } = manifest
	const own = manifest.tools.filter(({ name }) => local.has(name))
	/** Listed by the hosted server, but replaced here by something simpler. They can still be called. */
	const hidden = hiddenBy(own)
	/** Tools that never call the server: they work without a key. */
	const free = new Set(
		own.filter(({ access }) => access.scope === 'none').map(({ name }) => name)
	)
	const isAbsent = (name: string) => !studios && isStudioTool(name)
	const previews = manifest.tools.filter(({ availability }) => availability === 'preview')
	/**
	 * Those in preview that the hosted server lists, by its last list: a server may not have opened them yet. `null`: it did
	 * not answer. `undefined`: not asked yet.
	 */
	let opened: ReadonlySet<string> | null | undefined
	/** A tool of this computer in preview works with those of its category on the server: it is listed with them. */
	const openedBy = (hostedTools: Tool[]): ReadonlySet<string> => {
		const listed = previews.filter(({ name }) => hostedTools.some((tool) => tool.name === name))
		const categories = new Set(listed.map(({ category }) => category))
		return new Set(
			previews
				.filter(({ runs, category }) => runs === 'local' && categories.has(category))
				.concat(listed)
				.map(({ name }) => name)
		)
	}
	const withOwn = (hostedTools: Tool[], open: ReadonlySet<string>) => [
		...hostedTools.filter(({ name }) => !hidden.has(name) && !isAbsent(name)),
		...own
			.filter(({ name, availability }) => availability !== 'preview' || open.has(name))
			.map((tool) => toolListEntry(tool) as Tool)
	]
	/** What is listed when the hosted server says nothing: never a tool in preview, which only the server can open. */
	const embedded = withOwn(
		manifest.tools
			.filter(({ runs, availability }) => runs === 'hosted' && availability === 'stable')
			.map((tool) => toolListEntry(tool) as Tool),
		new Set()
	)

	const failed = (name: string, failure: Failure): CallToolResult =>
		contractFailure(manifest, {
			scope: manifest.tools.find((tool) => tool.name === name)?.access.scope,
			...failure
		})

	async function listTools(signal: AbortSignal): Promise<Tool[]> {
		if (refusal) return embedded
		try {
			const listed = hideKey(await hosted.listTools(signal))
			opened = openedBy(listed)
			return withOwn(listed, opened)
		} catch (error) {
			opened = null
			const { code, detail } = failureOf(error)
			log(
				`the list of the tools could not be read (${detail ?? code}); showing the one of this package`
			)
			return embedded
		}
	}

	async function callTool(
		name: string,
		input: ToolInput,
		signal: AbortSignal
	): Promise<CallToolResult> {
		const isListed = () => embedded.some((tool) => tool.name === name)
		if (isAbsent(name) || (refusal && !isListed()))
			throw new ProtocolError(ProtocolErrorCode.InvalidParams, `Unknown tool: ${name}`)
		try {
			const guide = name === 'doc_get' ? localGuide(manifest, input) : null
			if (guide) {
				// Asked once: a silent server would hold back every recipe.
				if (opened === undefined) await listTools(signal)
				const recipe = localRecipe(manifest, guide, input, opened ?? new Set())
				return {
					content: [{ type: 'text', text: JSON.stringify(recipe) }],
					structuredContent: { ...recipe }
				}
			}
			if (refusal && !free.has(name)) return failed(name, { code: refusal })
			const run = local.get(name)
			if (run) return hideKey(await run(input ?? {}, signal))
			const ask = (args: ToolInput) => hosted.callTool({ name, arguments: args }, signal)
			if (openStudio && name === 'studio_open')
				return hideKey(await openStudio(ask, input ?? {}, signal))
			const result = await ask(input)
			const isJob = name === 'job_get' || name === 'job_list'
			return hideKey(closed && isJob ? closed.settle(result) : result)
		} catch (error) {
			if (error instanceof LocalFailure) return hideKey(failed(name, error.failure))
			// The hosted server does not have what this tool is made of.
			if (local.has(name) && isUnknownTool(error))
				return failed(name, { code: 'tool.unavailable' })
			// An error of the protocol, such as an unknown tool, stays one.
			if (error instanceof ProtocolError && !local.has(name))
				throw new ProtocolError(error.code, hideKey(error.message), hideKey(error.data))
			return hideKey(failed(name, failureOf(error)))
		}
	}

	return () => {
		const server = new Server(
			{ name: 'gripforge', title: 'GripForge', version },
			{ capabilities: { tools: {} }, instructions }
		)
		server.setRequestHandler('tools/list', async (_request, { mcpReq }) => ({
			tools: await listTools(mcpReq.signal)
		}))
		server.setRequestHandler('tools/call', ({ params }, { mcpReq }) =>
			callTool(params.name, params.arguments, mcpReq.signal)
		)
		return server
	}
}

const isUnknownTool = (error: unknown) =>
	error instanceof ProtocolError && error.code === ProtocolErrorCode.InvalidParams

type ToolInput = Record<string, unknown> | undefined
