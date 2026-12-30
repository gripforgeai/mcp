// The only place that talks to the MCP server, and the only one that holds the key.
// The frame asks; this decides, adds the key, sends, and gives back an answer the frame may read.
import { createCleaner, ITEMS } from './clean.js'
import { judge, partsOf } from './policy.js'
import { ASSET, studioLink } from './studio.js'

/** @typedef {import('./policy.js').ToolSheets} ToolSheets */
/** @typedef {{ url: string, method: string, headers: [string, string][], body: string | null }} FrameRequest */
/** @typedef {{ status: number, headers: [string, string][], body: string }} FrameResponse */
/**
 * What a tool that opens a page gave back. `href` is the address, when the page accepts to show it.
 * `assetId` is the asset the frame asked to open. `followed`: GripForge follows the page with a job, so it is a studio that
 * can say it saved.
 * @typedef {{ tool: string, href: string | null, assetId: string | null, followed: boolean, expiresAt: string | null, warnings: { code?: string, message?: string }[] }} Opened
 */
/**
 * An address the frame only read a handle of. `href` is the address, when the page accepts to open it.
 * @typedef {{ handle: string, href: string | null }} Link
 */
/**
 * `server` is the only address a request may reach. `key` gives the key at the moment of a request: it is never kept
 * here. `studioOrigins` says where the page accepts to lead. `onTools` gets the tools the server listed, `onStatus`
 * the HTTP status of each of its answers, and `onLinks` the addresses of an answer, which the frame read as handles.
 *
 * One relay serves one connection, with one key. `signal` ends it: its requests are given up, and an answer that comes later
 * is told to nobody. `timeout` is the time the server has to answer in full, in milliseconds; past it the request is given
 * up, the frame reads an error, and `onNoAnswer` is called.
 * @typedef {{
 *   server: string,
 *   key: () => string,
 *   sheets: ToolSheets,
 *   studioOrigins: readonly string[],
 *   texts: { notPlayed: string, notRelayed: string, noAnswer?: string },
 *   signal?: AbortSignal,
 *   timeout?: number,
 *   fetch?: typeof fetch,
 *   onTools?: (names: string[]) => void,
 *   onOpened?: (opened: Opened) => void,
 *   onLinks?: (links: Link[]) => void,
 *   onStatus?: (status: number) => void,
 *   onNoAnswer?: () => void
 * }} RelayOptions
 */

/**
 * Headers of the frame that go to the server: these six, and no other. Never `authorization` nor `cookie`: the page
 * writes the key itself. The current protocol asks for `mcp-method` and `mcp-name`, which repeat the message, and refuses
 * them when they say something else: the page writes both from the message it judged, never from what the frame gave.
 */
export const SENT_HEADERS = Object.freeze([
	'accept',
	'content-type',
	'mcp-method',
	'mcp-name',
	'mcp-protocol-version',
	'mcp-session-id'
])
/** Those the page writes from the message. */
const REPEATED = ['mcp-method', 'mcp-name']
/** What the frame reads as the type of an answer: one of these texts, written here. */
const CONTENT_TYPES = [
	'application/json',
	'application/json; charset=utf-8',
	'text/event-stream',
	'text/event-stream; charset=utf-8'
]
/**
 * Headers of the server that go back to the frame, each with the only form it may have: a value of another form is
 * left out. Not `www-authenticate`: signing in is not the business of the frame.
 * @type {Readonly<Record<string, (value: string) => string | null>>}
 */
export const READ_HEADERS = Object.freeze({
	'content-type': (value) => {
		const written = value
			.trim()
			.toLowerCase()
			.replace(/\s*;\s*/g, '; ')
		return CONTENT_TYPES.find((type) => type === written) ?? null
	},
	'mcp-protocol-version': (value) => (/^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null),
	'mcp-session-id': (value) => (/^[A-Za-z0-9._-]{1,128}$/.test(value) ? value : null)
})

/**
 * A header of the server, as the frame may read it, or null: its name is one of the list, its value has the form
 * expected, and it does not hold the key.
 *
 * @param {string} name
 * @param {string} value
 * @param {string} [key]
 * @returns {string | null}
 */
export function readHeader(name, value, key = '') {
	const lower = name.toLowerCase()
	const read = Object.hasOwn(READ_HEADERS, lower) ? READ_HEADERS[lower](value) : null
	return read !== null && !(key && read.includes(key)) ? read : null
}

const json = (status, message) => ({
	status,
	headers: /** @type {[string, string][]} */ (
		message ? [['content-type', 'application/json']] : []
	),
	body: message ? JSON.stringify(message) : ''
})

/**
 * Time the server has to answer, in milliseconds, unless the page says another one. The third-party tool gives a
 * request up by itself after 60 seconds: the page must end well before it, or nobody reads what the page says.
 */
export const PATIENCE = 45_000
/** The code of a JSON-RPC error for a request that got no answer in time, as the MCP SDK writes it. */
const NO_ANSWER = -32001

/** Thrown to the frame as a failed request: it reached nothing, or nobody waits for it any more. */
export class Refused extends Error {}

/**
 * @param {RelayOptions} options
 * @returns {{ handle: (request: FrameRequest, call?: { signal?: AbortSignal }) => Promise<FrameResponse> }}
 */
export function createRelay(options) {
	const { sheets, studioOrigins, texts, signal, timeout = PATIENCE } = options
	const send = options.fetch ?? ((...args) => globalThis.fetch(...args))
	const server = new URL(options.server).href
	/** Handles given so far: each one names one address of one answer. */
	let handles = 0
	/**
	 * The requests that have no answer yet, by the id of their message. An MCP client of the current versions cancels one with
	 * the message `notifications/cancelled`, which names this id; the next ones abort their `fetch`, which is `call.signal`.
	 * @type {Map<unknown, AbortController>}
	 */
	const running = new Map()

	/**
	 * @param {FrameRequest} request
	 * @param {{ signal?: AbortSignal }} [call] `signal` cancels this request alone: it is given up, a late answer is told to
	 * nobody, and the connection goes on
	 * @returns {Promise<FrameResponse>}
	 */
	async function handle(request, call = {}) {
		const cancelled = new AbortController()
		const stops = [signal, call.signal, cancelled.signal].filter((stop) => stop !== undefined)
		const isOver = () => stops.some(({ aborted }) => aborted)
		if (isOver()) throw new Refused('over')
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
		/** @type {unknown} */
		let asset
		/** @type {string | undefined} */
		let sent
		/** The headers that repeat the message. @type {Record<string, string | undefined>} */
		let repeated = {}
		/** What a JSON-RPC answer repeats. @type {unknown} */
		let id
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
			id = message.id
			repeated = { 'mcp-method': message.method, 'mcp-name': verdict.tool }
			if (message.method === 'notifications/cancelled')
				running.get(message.params?.requestId)?.abort()
			asset = message.params?.arguments?.[ASSET]
		}

		const key = options.key()
		const headers = new Headers()
		for (const [given, value] of request.headers) {
			const name = String(given).toLowerCase()
			if (!SENT_HEADERS.includes(name)) continue
			const written = REPEATED.includes(name) ? repeated[name] : value
			if (written !== undefined) headers.set(name, written)
		}
		if (key) headers.set('authorization', `Bearer ${key}`)
		const giveUp = new AbortController()
		const end = () => giveUp.abort()
		let late = false
		const timer = setTimeout(() => {
			late = true
			end()
		}, timeout)
		for (const stop of stops) stop.addEventListener('abort', end)
		if (id !== undefined && !running.has(id)) running.set(id, cancelled)
		let response, text
		try {
			response = await send(server, {
				method,
				headers,
				body: sent,
				credentials: 'omit',
				redirect: 'error',
				referrerPolicy: 'no-referrer',
				cache: 'no-store',
				signal: giveUp.signal
			})
			text = await response.text()
		} catch (error) {
			if (isOver()) throw new Refused('over', { cause: error })
			if (!late) throw error
			options.onNoAnswer?.()
			if (id === undefined || !texts.noAnswer)
				throw new Refused('no answer', { cause: error })
			return json(200, {
				jsonrpc: '2.0',
				id,
				error: { code: NO_ANSWER, message: texts.noAnswer }
			})
		} finally {
			clearTimeout(timer)
			if (running.get(id) === cancelled) running.delete(id)
			for (const stop of stops) stop.removeEventListener('abort', end)
		}
		// The connection may have ended, or the call been cancelled, while the answer was read: nobody waits for it.
		if (isOver()) throw new Refused('over')
		options.onStatus?.(response.status)
		const contentType = response.headers.get('content-type') ?? ''
		const { stream, parts } = partsOf(text, contentType)
		// The frame reads what the page wrote again from each message: without the key, wherever a server would
		// repeat it, and with a handle in place of each address. The page keeps the addresses.
		/** @type {Map<string, string>} */
		const kept = new Map()
		const cleaner = createCleaner({
			key,
			handle(address) {
				if (!kept.has(address)) kept.set(address, `link:${++handles}`)
				return /** @type {string} */ (kept.get(address))
			}
		})
		// Where the contract declares an address in the result of this tool, as a value and as a text.
		const declared =
			verdict.tool && Object.hasOwn(sheets, verdict.tool) && sheets[verdict.tool].addresses
		const mask = declared
			? { result: { structuredContent: declared, content: { [ITEMS]: { text: declared } } } }
			: undefined
		const shown = parts.map((part) => {
			if (!part.message) return { ...part, text: cleaner.text(part.text) }
			if (response.ok) learn(verdict, part.message, asset)
			return { ...part, text: JSON.stringify(cleaner.message(part.message, mask)) }
		})
		if (kept.size)
			options.onLinks?.(
				[...kept].map(([address, handle]) => ({
					handle,
					href: studioLink(address, studioOrigins)?.href ?? null
				}))
			)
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
		for (const [name, value] of response.headers) {
			const allowed = readHeader(name, value, key)
			if (allowed !== null) read.push([name.toLowerCase(), allowed])
		}
		return { status: response.status, headers: read, body }
	}

	/** What the page learns from a message of the server, before the frame reads its cleaned copy. */
	function learn(verdict, message, asset) {
		const result = /** @type {any} */ (message.result)
		if (verdict.lists && Array.isArray(result?.tools))
			options.onTools?.(result.tools.map((tool) => String(tool?.name)))
		const opened = result?.structuredContent
		if (verdict.play === 'open' && opened && typeof opened.url === 'string')
			options.onOpened?.({
				tool: verdict.tool,
				href: studioLink(opened.url, studioOrigins)?.href ?? null,
				assetId: typeof asset === 'string' ? asset : null,
				followed: Boolean(opened.job),
				expiresAt: typeof opened.expires_at === 'string' ? opened.expires_at : null,
				warnings: Array.isArray(opened.warnings) ? opened.warnings : []
			})
	}

	return { handle }
}
