// A real MCP client: the one of the official SDK.
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client'

/** The two generations of the protocol: clients in use speak one or the other. */
export const REVISIONS = {
	'2025-11-25': 'legacy',
	'2026-07-28': { pin: '2026-07-28' }
}

/**
 * Connects a client, closed at the end of the test.
 * @param {import('node:test').TestContext} t
 * @param {string | import('@modelcontextprotocol/server').McpHttpHandler} server its address, or its
 * handler, which is then called without any socket
 * @param {keyof typeof REVISIONS} [revision]
 */
export async function connectClient(t, server, revision = '2026-07-28') {
	const client = new Client(
		{ name: 'test-client', version: '1.0.0' },
		{ versionNegotiation: { mode: REVISIONS[revision] } }
	)
	const inMemory = typeof server !== 'string'
	await client.connect(
		new StreamableHTTPClientTransport(
			new URL(inMemory ? 'http://localhost/mcp' : server),
			inMemory ? { fetch: (url, init) => server.fetch(new Request(url, init)) } : {}
		)
	)
	t.after(() => client.close())
	return client
}
