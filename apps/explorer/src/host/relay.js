// The only place that talks to the MCP server, and the only one that holds the key.
// The frame asks; this decides, adds the key, sends, and gives back an answer the frame may read.
import { createCleaner } from './clean.js'
import { judge, partsOf } from './policy.js'
import { studioLink } from './studio.js'

/** @typedef {import('./policy.js').ToolSheets} ToolSheets */
/** @typedef {{ url: string, method: string, headers: [string, string][], body: string | null }} FrameRequest */
/** @typedef {{ status: number, headers: [string, string][], body: string }} FrameResponse */
/**
 * What a tool that opens a page gave back. `href` is the address, when the page accepts to show it.
 * @typedef {{ tool: string, href: string | null, expiresAt: string | null, warnings: { code?: string, message?: string }[] }} Opened
 */
/**
 * `server` is the only address a request may reach. `key` gives the key at the moment of a request: it is never kept
 * here. `studioOrigins` says where an opened page may be. `addressParams` names the parameters of an address the
 * contract documents: the frame reads them, and no other. `onTools` gets the tools the server listed, and `onStatus`
 * the HTTP status of each of its answers.
 * @typedef {{
 *   server: string,
 *   key: () => string,
 *   sheets: ToolSheets,
 *   studioOrigins: readonly string[],
 *   addressParams?: readonly string[],
 *   texts: { notPlayed: string, notRelayed: string },
 *   fetch?: typeof fetch,
 *   onTools?: (names: string[]) => void,
 *   onOpened?: (opened: Opened) => void,
 *   onStatus?: (status: number) => void
 * }} RelayOptions
 */

/**
 * Headers of the frame that go to the server: these four, and no other. Never `authorization` nor `cookie`: the page
 * writes the key itself.
 */
export const SENT_HEADERS = Object.freeze([
	'accept',
	'content-type',
	'mcp-protocol-version',
	'mcp-session-id'
])
/** Headers of the server that go back to the frame. Not `www-authenticate`: signing in is not the business of the frame. */
export const READ_HEADERS = Object.freeze([
	'content-type',
	'mcp-protocol-version',
	'mcp-session-id'
])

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
		/** @type {string | undefined} */
		let sent
		if (method === 'POST') {
			let message
			try {
				message = JSON.parse(request.body ?? '')
			} catch {
				message = undefined
			}
			verdict = judge(message, sheets, texts)
			if (verdict.action === 'answer') return json(verdict.status, verdict.message)
			// The server gets the message that was judged, written again: never the text of the frame, which could
			// say something else to a server that reads it another way (a name written twice, for one).
			sent = JSON.stringify(message)
		}

		const key = options.key()
		const headers = new Headers()
		for (const [name, value] of request.headers)
			if (SENT_HEADERS.includes(String(name).toLowerCase())) headers.set(name, value)
		if (key) headers.set('authorization', `Bearer ${key}`)
		const response = await send(server, {
			method,
			headers,
			body: sent,
			credentials: 'omit',
			redirect: 'error',
			referrerPolicy: 'no-referrer',
			cache: 'no-store'
		})
		options.onStatus?.(response.status)
		const contentType = response.headers.get('content-type') ?? ''
		const { stream, parts } = partsOf(await response.text(), contentType)
		// The frame reads what the page wrote again from each message: without the key, wherever a server would
		// repeat it, and without the secret parts of any address, whatever the tool.
		const cleaner = createCleaner({ key, params: options.addressParams })
		const shown = parts.map((part) => {
			if (!part.message) return { ...part, text: cleaner.text(part.text) }
			if (response.ok) learn(verdict, part.message)
			return { ...part, text: JSON.stringify(cleaner.message(part.message)) }
		})
		const body = stream
			? shown
					.map(({ event, text }) =>
						[
							...(event ? [`event: ${event}`] : []),
							...text.split(/\r\n|\r|\n/).map((line) => `data: ${line}`),
							'',
							''
						].join('\n')
					)
					.join('')
			: (shown[0]?.text ?? '')
		/** @type {[string, string][]} */
		const read = []
		for (const [name, value] of response.headers)
			if (READ_HEADERS.includes(name.toLowerCase())) read.push([name, value])
		return { status: response.status, headers: read, body }
	}

	/** What the page learns from a message of the server, before the frame reads its cleaned copy. */
	function learn(verdict, message) {
		const result = /** @type {any} */ (message.result)
		if (verdict.lists && Array.isArray(result?.tools))
			options.onTools?.(result.tools.map((tool) => String(tool?.name)))
		const opened = result?.structuredContent
		if (verdict.play === 'open' && opened && typeof opened.url === 'string')
			options.onOpened?.({
				tool: verdict.tool,
				href: studioLink(opened.url, studioOrigins)?.href ?? null,
				expiresAt: typeof opened.expires_at === 'string' ? opened.expires_at : null,
				warnings: Array.isArray(opened.warnings) ? opened.warnings : []
			})
	}

	return { handle }
}
