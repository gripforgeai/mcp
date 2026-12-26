// The only place that talks to the MCP server, and the only one that holds the key.
// The frame asks; this decides, adds the key, sends, and gives back an answer the frame may read.
import { judge, messagesOf } from './policy.js'
import { hide, HIDDEN, secretsOf, studioLink } from './studio.js'

/** @typedef {import('./policy.js').ToolSheets} ToolSheets */
/** @typedef {{ url: string, method: string, headers: [string, string][], body: string | null }} FrameRequest */
/** @typedef {{ status: number, headers: [string, string][], body: string }} FrameResponse */
/**
 * What a tool that opens a page gave back. `href` is the address, when the page accepts to show it.
 * @typedef {{ tool: string, href: string | null, expiresAt: string | null, warnings: { code?: string, message?: string }[] }} Opened
 */
/**
 * `server` is the only address a request may reach. `key` gives the key at the moment of a request: it is never kept
 * here. `studioOrigins` says where an opened page may be. `onTools` gets the tools the server listed, and `onStatus` the
 * HTTP status of each of its answers.
 * @typedef {{
 *   server: string,
 *   key: () => string,
 *   sheets: ToolSheets,
 *   studioOrigins: readonly string[],
 *   texts: { notPlayed: string, notRelayed: string, linkKept: string },
 *   fetch?: typeof fetch,
 *   onTools?: (names: string[]) => void,
 *   onOpened?: (opened: Opened) => void,
 *   onStatus?: (status: number) => void
 * }} RelayOptions
 */

/** Headers of the frame that go to the server. Never `authorization` nor `cookie`: the page writes the key itself. */
const isSentHeader = (name) => /^(?:accept|content-type|last-event-id|mcp-[a-z-]+)$/.test(name)
/** Headers of the server that go back to the frame. Not `www-authenticate`: signing in is not the business of the frame. */
const isReadHeader = (name) => /^(?:content-type|mcp-[a-z-]+)$/.test(name)

const json = (status, message) => ({
	status,
	headers: /** @type {[string, string][]} */ (
		message ? [['content-type', 'application/json']] : []
	),
	body: message ? JSON.stringify(message) : ''
})

/** Thrown to the frame as a failed request: it reached nothing. */
export class Refused extends Error {}

/**
 * @param {RelayOptions} options
 * @returns {{ handle: (request: FrameRequest) => Promise<FrameResponse> }}
 */
export function createRelay(options) {
	const { sheets, studioOrigins, texts } = options
	const send = options.fetch ?? ((...args) => globalThis.fetch(...args))
	const server = new URL(options.server).href

	/**
	 * @param {FrameRequest} request
	 * @returns {Promise<FrameResponse>}
	 */
	async function handle(request) {
		let target
		try {
			target = new URL(request.url).href
		} catch {
			throw new Refused('address')
		}
		if (target !== server) throw new Refused('address')
		const method = String(request.method).toUpperCase()
		// The stream a client may open to listen: not relayed, the server "does not offer it".
		if (method === 'GET') return { status: 405, headers: [], body: '' }
		if (method !== 'POST' && method !== 'DELETE') throw new Refused('method')

		/** @type {import('./policy.js').Verdict} */
		let verdict = { action: 'relay' }
		if (method === 'POST') {
			let message
			try {
				message = JSON.parse(request.body ?? '')
			} catch {
				message = undefined
			}
			verdict = judge(message, sheets, texts)
			if (verdict.action === 'answer') return json(verdict.status, verdict.message)
		}

		const key = options.key()
		const headers = new Headers()
		for (const [name, value] of request.headers)
			if (isSentHeader(name.toLowerCase())) headers.set(name, value)
		if (key) headers.set('authorization', `Bearer ${key}`)
		const response = await send(server, {
			method,
			headers,
			body: method === 'POST' ? request.body : undefined,
			credentials: 'omit',
			redirect: 'error',
			referrerPolicy: 'no-referrer',
			cache: 'no-store'
		})
		options.onStatus?.(response.status)
		const contentType = response.headers.get('content-type') ?? ''
		let body = await response.text()
		// A server that would repeat the key in an answer: the frame does not get it.
		if (key) body = body.split(key).join(HIDDEN)

		if (verdict.lists && response.ok) {
			const names = messagesOf(body, contentType).flatMap((message) => {
				const tools = /** @type {any} */ (message.result)?.tools
				return Array.isArray(tools) ? tools.map((tool) => String(tool?.name)) : []
			})
			options.onTools?.(names)
		}
		if (verdict.play === 'open' && response.ok) {
			const kept = keepLinks(verdict.tool, body, contentType)
			if (kept === null) return json(200, withheld(request.body))
			body = kept
		}
		/** @type {[string, string][]} */
		const read = []
		for (const [name, value] of response.headers)
			if (isReadHeader(name.toLowerCase())) read.push([name, value])
		return { status: response.status, headers: read, body }
	}

	/** Gives each opened address to the page, and takes its secrets out of what the frame reads. */
	function keepLinks(tool, body, contentType) {
		let shown = body
		for (const message of messagesOf(body, contentType)) {
			const result = /** @type {any} */ (message.result)?.structuredContent
			if (!result || typeof result.url !== 'string') continue
			options.onOpened?.({
				tool,
				href: studioLink(result.url, studioOrigins)?.href ?? null,
				expiresAt: typeof result.expires_at === 'string' ? result.expires_at : null,
				warnings: Array.isArray(result.warnings) ? result.warnings : []
			})
			const secrets = secretsOf(result.url)
			const hidden = secrets && hide(shown, secrets)
			if (typeof hidden !== 'string') return null
			shown = hidden
		}
		return shown
	}

	/** The answer given in place of one whose secret could not be hidden. */
	function withheld(body) {
		let id = null
		try {
			id = JSON.parse(body ?? '').id ?? null
		} catch {
			// No id to answer to.
		}
		return {
			jsonrpc: '2.0',
			id,
			result: { isError: true, content: [{ type: 'text', text: texts.linkKept }] }
		}
	}

	return { handle }
}
