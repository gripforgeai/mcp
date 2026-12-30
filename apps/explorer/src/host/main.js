// The page of the explorer. It holds the key, in memory only, and the relay; it draws the closed frame, and shows
// what the frame may not hold: the address of an opened studio, the addresses of an answer, of which the frame reads
// a handle, and the link to the documentation of a tool.
// It stores nothing and writes nothing in the console.
import data from './data.js'
import { createRelay, Refused } from './relay.js'
import { rereadAsset } from './studio.js'
import { fill, langOf, TEXTS, TOOL_UI_EN, TOOL_UI_FR } from './texts.js'

const lang = langOf(location.search, navigator.languages)
const texts = TEXTS[lang]
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id))
const server = new URL(data.server, location.href).href
/** The only address the frame may hold: frame.html, next to this page. */
const frameAddress = Object.assign(new URL('frame.html', location.href), {
	search: '',
	hash: ''
}).href

// The policy written in the page says "a frame of this site". This second one, which only adds to the first, names the
// file: the frame cannot be moved to another address of the site either.
document.head.append(
	Object.assign(document.createElement('meta'), {
		httpEquiv: 'Content-Security-Policy',
		content: `frame-src ${frameAddress.replace(/[;,]/g, encodeURIComponent)}`
	})
)

/** The key. It lives in this variable and nowhere else: no storage, no address, no attribute. */
let key = ''
/** @type {HTMLIFrameElement | null} */
let frame = null
/** @type {MessagePort | null} */
let port = null
/** Names the server listed: a documentation link is opened for one of them only. */
let listed = new Set()

/**
 * What the button "Read the asset again" sends to the frame, for the studio shown.
 * @type {import('./studio.js').Reread | null}
 */
let reread = null

const status = (text) => ($('status').textContent = text)

/** What the server had to say in time, or not. */
const noAnswer = fill(texts.noAnswer, { seconds: Math.round(data.timeout / 1000) })

/**
 * The connection in use: a key, its frame and its relay. Another key makes another one, and `end` closes the first: what
 * the server answers to it later is not shown, since the buttons of the page would then act with the new key.
 * `calls` holds the requests of the frame that have no answer yet, by the number the frame gave them: it may cancel these,
 * and no other.
 * @type {{ relay: ReturnType<typeof createRelay>, calls: Map<number, AbortController>, end: () => void } | null}
 */
let connection = null

function openConnection() {
	const life = new AbortController()
	const relay = createRelay({
		server,
		key: () => key,
		sheets: data.tools,
		studioOrigins: data.studioOrigins.map((origin) => new URL(origin, location.href).origin),
		texts: { ...texts, noAnswer },
		signal: life.signal,
		timeout: data.timeout,
		onTools(names) {
			listed = new Set(names)
			status(fill(texts.listed, { n: names.length }))
		},
		onStatus(code) {
			if (code === 401 || code === 403) status(texts.refusedKey)
			else if (code >= 400) status(fill(texts.failed, { status: code }))
		},
		onNoAnswer: () => status(noAnswer),
		onOpened: showStudio,
		onLinks: showLinks
	})
	return { relay, calls: new Map(), end: () => life.abort() }
}

/** The address of the documentation page of a tool, on the site. The frame only names the tool. */
const docs = new URL(data.docs, location.href).href
const docAddress = (tool) => new URL(`${encodeURIComponent(tool)}/`, docs).href

/** @param {import('./relay.js').Opened} opened */
function showStudio({ tool, href, assetId, expiresAt, warnings }) {
	const panel = $('studio')
	const link = /** @type {HTMLAnchorElement} */ ($('studio-link'))
	$('studio-by').textContent = fill(texts.openedBy, { tool })
	link.hidden = !href
	if (href) link.href = href
	else link.removeAttribute('href')
	// The studio opens in a tab that cannot reach this page, so it cannot say that it saved: the user asks.
	reread = href ? rereadAsset(assetId, data.reread) : null
	$('studio-reread').hidden = !reread
	$('studio-refused').hidden = Boolean(href)
	const time = expiresAt ? new Date(expiresAt) : null
	$('studio-expires').textContent =
		time && !Number.isNaN(time.getTime())
			? fill(texts.expires, { time: time.toLocaleString(lang) })
			: ''
	// What the server says about this address, in its own words.
	$('studio-warnings').replaceChildren(
		...warnings
			.filter((warning) => typeof warning?.message === 'string')
			.map((warning) =>
				Object.assign(document.createElement('li'), { textContent: warning.message })
			)
	)
	const doc = /** @type {HTMLAnchorElement} */ ($('studio-doc'))
	doc.href = docAddress(tool)
	doc.textContent = fill(texts.docOf, { tool })
	panel.hidden = false
}

/**
 * The addresses of the last answer that had some. The frame read `link:1`; the page says where it leads, when it
 * accepts to lead there.
 * @param {import('./relay.js').Link[]} links
 */
function showLinks(links) {
	$('links-list').replaceChildren(
		...links.map(({ handle, href }) => {
			const line = document.createElement('li')
			line.append(Object.assign(document.createElement('code'), { textContent: handle }), ' ')
			line.append(
				href
					? Object.assign(document.createElement('a'), {
							href,
							target: '_blank',
							rel: 'noopener noreferrer',
							referrerPolicy: 'no-referrer',
							// Where it leads, without what its query may carry.
							textContent: new URL(href).host + new URL(href).pathname
						})
					: texts.linkRefused
			)
			return line
		})
	)
	$('links').hidden = false
}

function showDoc(tool) {
	if (typeof tool !== 'string' || !listed.has(tool)) return
	const address = docAddress(tool)
	const link = /** @type {HTMLAnchorElement} */ ($('doc-link'))
	link.href = address
	link.textContent = fill(texts.docOf, { tool })
	$('doc').hidden = false
	// The click in the frame counts as a gesture of the user for the page too; if the browser disagrees, the link stays.
	window.open(address, '_blank', 'noopener,noreferrer')
}

/** What the frame says of a reading the page asked for: these words, and no other. */
const REREAD = Object.freeze({
	started: texts.rereadStarted,
	waiting: texts.rereadWaiting,
	queued: texts.rereadQueued,
	missed: texts.rereadMissed
})

async function onFrameMessage({ data: message, target }) {
	if (!port || target !== port || !connection || !message || typeof message !== 'object') return
	if (message.type === 'doc') return showDoc(message.tool)
	if (message.type === 'reread') {
		if (Object.hasOwn(REREAD, message.state)) status(REREAD[message.state])
		return
	}
	const { relay, calls } = connection
	if (message.type === 'cancel') return calls.get(message.id)?.abort()
	// A number that is in use names one request: the frame cannot give it to a second one.
	if (message.type !== 'fetch' || typeof message.id !== 'number' || calls.has(message.id)) return
	const answerTo = port
	const cancel = new AbortController()
	calls.set(message.id, cancel)
	try {
		const response = await relay.handle(
			{
				url: String(message.url),
				method: String(message.method),
				headers: Array.isArray(message.headers) ? message.headers : [],
				body: typeof message.body === 'string' ? message.body : null
			},
			{ signal: cancel.signal }
		)
		answerTo.postMessage({ type: 'response', id: message.id, ...response })
	} catch (error) {
		if (!(error instanceof Refused)) status(fill(texts.failed, { status: 0 }))
		answerTo.postMessage({ type: 'refused', id: message.id })
	} finally {
		calls.delete(message.id)
	}
}

/** Closes the frame and forgets the key. */
function forget(reason = texts.idle) {
	connection?.end()
	connection = null
	key = ''
	listed = new Set()
	reread = null
	port?.postMessage({ type: 'stop' })
	port?.close()
	port = null
	frame?.remove()
	frame = null
	$('studio').hidden = true
	$('links').hidden = true
	$('links-list').replaceChildren()
	$('doc').hidden = true
	$('forget').hidden = true
	status(reason)
}

function connect(typed) {
	forget(texts.connecting)
	key = typed
	connection = openConnection()
	$('forget').hidden = false
	const created = document.createElement('iframe')
	frame = created
	// The closed frame: scripts only. No origin, so no storage, no cookie and no session; no form, popup or download.
	created.setAttribute('sandbox', 'allow-scripts')
	created.setAttribute('referrerpolicy', 'no-referrer')
	created.setAttribute('allow', '')
	created.title = texts.frameTitle
	created.id = 'frame'
	let loads = 0
	created.addEventListener('load', () => {
		// One load is the frame itself. A second one means it went somewhere else.
		if (++loads > 1 && frame === created) forget(texts.left)
	})
	created.src = frameAddress
	$('tools').append(created)
}

addEventListener('message', (event) => {
	if (!frame || event.source !== frame.contentWindow || event.origin !== 'null') return
	if (event.data?.type !== 'gfx:ready' || port) return
	const channel = new MessageChannel()
	port = channel.port1
	port.onmessage = onFrameMessage
	// The frame has no origin to name. This message carries no secret: the address of the server, texts and colours.
	frame.contentWindow?.postMessage(
		{
			type: 'gfx:init',
			options: {
				lang,
				ui: lang === 'fr' ? TOOL_UI_FR : TOOL_UI_EN,
				colors: data.colors,
				server: {
					key: 'gripforge',
					name: 'GripForge',
					url: server,
					examples: Object.entries(data.tools).flatMap(([tool, sheet]) =>
						sheet.examples.map(({ label, args }) => ({
							tool,
							args,
							label: label[lang]
						}))
					)
				},
				sheets: {
					plays: Object.fromEntries(
						Object.entries(data.tools).map(([tool, sheet]) => [tool, sheet.play])
					),
					texts: { documentation: texts.documentation, agentOnly: texts.agentOnly }
				}
			}
		},
		'*',
		[channel.port2]
	)
})

document.documentElement.lang = lang
document.title = texts.title
for (const element of document.querySelectorAll('[data-text]'))
	element.textContent = texts[/** @type {HTMLElement} */ (element).dataset.text]
$('server').textContent = server
status(texts.idle)

$('connection').addEventListener('submit', (event) => {
	event.preventDefault()
	const field = /** @type {HTMLInputElement} */ ($('key'))
	const typed = field.value.trim()
	// The field is emptied at once: the key is then only in the variable above.
	field.value = ''
	if (typed) connect(typed)
})
$('forget').addEventListener('click', () => forget())
$('studio-reread').addEventListener('click', () => {
	// The frame answers what became of it: started, waiting for its turn, or not done.
	if (port && reread) port.postMessage(reread)
})
