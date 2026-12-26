// What the page lets through. Pure functions, no network and no DOM: the tests of this folder call them from Node.js.
//
// The frame holds a third-party tool. It asks the page for every request; the page answers by itself whatever is not in
// the closed list below. Nothing here names a tool: what may be played comes from the contract.

/** @typedef {'read' | 'open'} Play read: reads only. open: free, gives back the address of a page. */
/** @typedef {{ play: Play | null, examples: { label: { en: string, fr: string }, args: Record<string, unknown> }[] }} ToolSheet */
/** @typedef {Record<string, ToolSheet>} ToolSheets by tool name */
/** @typedef {{ jsonrpc?: string, id?: string | number | null, method?: string, params?: any, result?: unknown, error?: unknown }} RpcMessage */

/** JSON-RPC methods passed on as they are: the handshake, and lists. None of them changes anything. */
export const RELAYED_METHODS = Object.freeze([
	'server/discover',
	'initialize',
	'notifications/initialized',
	'notifications/cancelled',
	'ping',
	'tools/list',
	'prompts/list',
	'resources/list',
	'resources/templates/list'
])

/**
 * Whether the explorer plays a tool, from its declaration in the contract.
 *
 * A tool is played when the hosted server runs it, when it is free, and when it either only reads or gives back
 * the address of a page (`opened` in its result). Everything else is left to the agent: writing, publishing, spending.
 *
 * @param {{ runs?: string, cost?: string, annotations?: { readOnlyHint?: boolean }, output?: { properties?: object } }} tool
 * @returns {Play | null}
 */
export function playOf(tool) {
	if (tool.runs !== 'hosted' || tool.cost !== 'free') return null
	if (tool.output?.properties && Object.hasOwn(tool.output.properties, 'opened')) return 'open'
	return tool.annotations?.readOnlyHint === true ? 'read' : null
}

/**
 * @typedef {{ action: 'relay', tool?: string, play?: Play, lists?: boolean }
 *   | { action: 'answer', status: number, message: RpcMessage | null }} Verdict
 */

/**
 * Decides what happens to one JSON-RPC message of the frame.
 *
 * @param {unknown} message what the frame wants to send
 * @param {ToolSheets} sheets
 * @param {{ notPlayed: string, notRelayed: string }} texts said to the frame in place of the server
 * @returns {Verdict}
 */
export function judge(message, sheets, texts) {
	if (!message || typeof message !== 'object' || Array.isArray(message))
		return refuse(null, -32600, texts.notRelayed)
	const { id = null, method, params } = /** @type {RpcMessage} */ (message)
	if (method === undefined) {
		// An answer of the client to the server. The explorer declares nothing the server could ask for.
		return { action: 'answer', status: 202, message: null }
	}
	if (typeof method !== 'string') return refuse(id, -32600, texts.notRelayed)
	if (method === 'tools/call') {
		const name = typeof params?.name === 'string' ? params.name : ''
		const play = Object.hasOwn(sheets, name) ? sheets[name].play : null
		if (!play) {
			return {
				action: 'answer',
				status: 200,
				message: {
					jsonrpc: '2.0',
					id,
					result: { isError: true, content: [{ type: 'text', text: texts.notPlayed }] }
				}
			}
		}
		return { action: 'relay', tool: name, play }
	}
	if (RELAYED_METHODS.includes(method)) return { action: 'relay', lists: method === 'tools/list' }
	// A notification gets no answer; a request gets "method not found", from the page.
	if (id === null) return { action: 'answer', status: 202, message: null }
	return refuse(id, -32601, texts.notRelayed)
}

/** @returns {Verdict} */
function refuse(id, code, message) {
	return {
		action: 'answer',
		status: 200,
		message: { jsonrpc: '2.0', id, error: { code, message } }
	}
}

/**
 * The JSON-RPC messages of a response body: one JSON object, or the `data:` lines of an event stream.
 *
 * @param {string} body
 * @param {string} contentType
 * @returns {RpcMessage[]}
 */
export function messagesOf(body, contentType) {
	const texts = /event-stream/i.test(contentType)
		? body
				.split(/\r?\n\r?\n/)
				.map((event) =>
					event
						.split(/\r?\n/)
						.filter((line) => line.startsWith('data:'))
						.map((line) => line.slice(5).replace(/^ /, ''))
						.join('\n')
				)
				.filter(Boolean)
		: [body]
	const messages = []
	for (const text of texts) {
		try {
			const parsed = JSON.parse(text)
			if (parsed && typeof parsed === 'object') messages.push(parsed)
		} catch {
			// Not JSON: nothing to read in it.
		}
	}
	return messages
}
