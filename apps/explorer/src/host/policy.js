// What the page lets through. Pure functions, no network and no DOM: the tests of this folder call them from Node.js.
//
// The frame holds a third-party tool. It asks the page for every request; the page answers by itself whatever is not in
// the closed list below. Nothing here names a tool: what may be played comes from the contract.

/** @typedef {'read' | 'open'} Play read: reads only. open: free, gives back the address of a page. */
/**
 * `addresses` says where the result of the tool holds an address, as the contract declares it.
 * @typedef {{ play: Play | null, examples: { label: { en: string, fr: string }, args: Record<string, unknown> }[],
 *   addresses?: import('./clean.js').Mask | null }} ToolSheet
 */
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
 * What is left to the agent although the rule below would play it. `needs` names needs of the contract: a tool that
 * answers one of them is not played. `tools` names tools, for what the contract gives no way to recognise.
 * @typedef {{ needs?: readonly string[], tools?: readonly string[] }} NotPlayed
 */

/**
 * Whether the explorer plays a tool, from its declaration in the contract.
 *
 * A tool is played when the hosted server runs it, when it is free, and when it either only reads, with the scope
 * `read`, or gives back the address of a page (`opened` in its result). Reading with another scope, such as the team
 * of a space, is not played. Everything else is left to the agent: writing, publishing, spending,
 * and what the settings of the explorer leave out.
 *
 * @param {{ name?: string, runs?: string, cost?: string, access?: { scope?: string },
 *   annotations?: { readOnlyHint?: boolean },
 *   output?: { properties?: object }, reflects?: { need?: string }[] }} tool
 * @param {NotPlayed} [notPlayed]
 * @returns {Play | null}
 */
export function playOf(tool, notPlayed = {}) {
	if (tool.runs !== 'hosted' || tool.cost !== 'free') return null
	if (typeof tool.name === 'string' && notPlayed.tools?.includes(tool.name)) return null
	if (
		tool.reflects?.some(
			({ need }) => typeof need === 'string' && notPlayed.needs?.includes(need)
		)
	)
		return null
	if (tool.output?.properties && Object.hasOwn(tool.output.properties, 'opened')) return 'open'
	return tool.annotations?.readOnlyHint === true && tool.access?.scope === 'read' ? 'read' : null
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

/** Names of events passed on to the frame: a closed list. A server could repeat anything in another name. */
export const EVENT_NAMES = Object.freeze(['message'])

/**
 * A response body, part by part: one JSON text, or the events of an event stream. A part that is JSON is read; the
 * other ones keep their text. Of an event, only its data is kept, and its name when it is one of the list.
 *
 * @param {string} body
 * @param {string} contentType
 * @returns {{ stream: boolean, parts: { event?: string, text: string, message?: RpcMessage }[] }}
 */
export function partsOf(body, contentType) {
	const stream = /event-stream/i.test(contentType)
	/** @type {{ event?: string, text: string, message?: RpcMessage }[]} */
	const parts = stream
		? body
				.split(/(?:\r\n|\r|\n){2,}/)
				.map((event) => {
					const lines = event.split(/\r\n|\r|\n/)
					const field = (name) =>
						lines
							.filter((line) => line.startsWith(`${name}:`))
							.map((line) => line.slice(name.length + 1).replace(/^ /, ''))
					const [named] = field('event')
					return {
						...(EVENT_NAMES.includes(named) ? { event: named } : {}),
						text: field('data').join('\n')
					}
				})
				.filter(({ text }) => text)
		: body
			? [{ text: body }]
			: []
	for (const part of parts) {
		try {
			const parsed = JSON.parse(part.text)
			if (parsed && typeof parsed === 'object') part.message = parsed
		} catch {
			// Not JSON: nothing to read in it.
		}
	}
	return { stream, parts }
}

/**
 * The JSON-RPC messages of a response body: one JSON object, or the `data:` lines of an event stream.
 *
 * @param {string} body
 * @param {string} contentType
 * @returns {RpcMessage[]}
 */
export const messagesOf = (body, contentType) =>
	partsOf(body, contentType).parts.flatMap(({ message }) => (message ? [message] : []))
