// The link with the hosted server, of which this package is an MCP client.
import type { HttpClient } from '@gripforgeai/mcp-core'
import {
	Client,
	StreamableHTTPClientTransport,
	type CallToolResult,
	type Tool
} from '@modelcontextprotocol/client'

export interface Hosted {
	listTools(signal?: AbortSignal): Promise<Tool[]>
	callTool(call: ToolCall, signal?: AbortSignal): Promise<CallToolResult>
}

export interface ToolCall {
	name: string
	arguments?: Record<string, unknown> | undefined
}

/** In milliseconds. */
export interface Limits {
	/** To connect, and to read the list: a client waits for it when it starts. */
	connect: number
	/** For a call. With the connection, it stays under the minute that some clients wait for. */
	call: number
}

const LIMITS: Limits = { connect: 10_000, call: 45_000 }

export function createHosted({
	address,
	version,
	http,
	limits = LIMITS
}: {
	address: URL
	version: string
	http: HttpClient
	limits?: Limits
}): Hosted {
	let connection: Promise<Client> | null = null

	async function connect(): Promise<Client> {
		const client = new Client(
			{ name: 'gripforge-mcp', version },
			{ versionNegotiation: { mode: 'auto' } }
		)
		const transport = new StreamableHTTPClientTransport(address, { fetch: http.fetch })
		await client.connect(transport, { timeout: limits.connect })
		return client
	}

	/** One connection for the whole life of the program. The one that fails is forgotten: the next call tries again. */
	function connected(): Promise<Client> {
		connection ??= connect().catch((error: unknown) => {
			connection = null
			throw error
		})
		return connection
	}

	const options = (timeout: number, signal: AbortSignal | undefined) => ({
		timeout,
		...(signal && { signal })
	})

	return {
		// Without the cache of the client, which would also check each result against the list.
		async listTools(signal) {
			const { tools } = await (
				await connected()
			).listTools(undefined, {
				...options(limits.connect, signal),
				cacheMode: 'bypass'
			})
			return tools
		},
		// Never sent twice: the call may have worked, and have been paid for, even when its answer is lost.
		async callTool({ name, arguments: input }, signal) {
			return (await connected()).callTool(
				{ name, ...(input && { arguments: input }) },
				options(limits.call, signal)
			)
		}
	}
}
