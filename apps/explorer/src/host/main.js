// The page of the explorer. It holds the key, in memory only, and the relay; it draws the closed frame, and shows
// what the frame may not hold: the address of an opened studio, the addresses of an answer, of which the frame reads
// a handle, and the link to the documentation of a tool.
// It stores nothing and writes nothing in the console.
import data from './data.js'
import { createRelay, Refused } from './relay.js'
import { isFollowed, rereadOf } from './studio.js'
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
 * The studios opened with this key that may say they saved, by asset. An older tab may still be open.
 * @type {Map<string, { origin: string, opened: import('./relay.js').Opened }>}
 */
const followed = new Map()

const status = (text) => ($('status').textContent = text)

const relay = createRelay({
	server,
	key: () => key,
	sheets: data.tools,
	studioOrigins: data.studioOrigins.map((origin) => new URL(origin, location.href).origin),
	texts,
	onTools(names) {
		listed = new Set(names)
		status(fill(texts.listed, { n: names.length }))
	},
	onStatus(code) {
		if (code === 401 || code === 403) status(texts.refusedKey)
		else if (code >= 400) status(fill(texts.failed, { status: code }))
	},
	onOpened: showStudio,
	onLinks: showLinks
})

/** The address of the documentation page of a tool, on the site. The frame only names the tool. */
const docs = new URL(data.docs, location.href).href
const docAddress = (tool) => new URL(`${encodeURIComponent(tool)}/`, docs).href

/** @param {import('./relay.js').Opened} opened */
function showStudio(opened) {
	const { tool, href, assetId, expiresAt, warnings } = opened
	const panel = $('studio')
	const link = /** @type {HTMLAnchorElement} */ ($('studio-link'))
	$('studio-by').textContent = fill(texts.openedBy, { tool })
	link.hidden = !href
	if (href) link.href = href
	else link.removeAttribute('href')
	// A studio that can say it saved keeps a way to write to this page, and reads its origin to know where to write:
	// never its address. Any other page gets neither.
	const back = isFollowed(opened, location.origin)
	link.rel = back ? 'opener' : 'noopener noreferrer'
	link.referrerPolicy = back ? 'origin' : 'no-referrer'
	if (back && href && assetId) followed.set(assetId, { origin: new URL(href).origin, opened })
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

async function onFrameMessage({ data: message }) {
	if (!port || !message || typeof message !== 'object') return
	if (message.type === 'doc') return showDoc(message.tool)
	if (message.type !== 'fetch' || typeof message.id !== 'number') return
	const answerTo = port
	try {
		const response = await relay.handle({
			url: String(message.url),
			method: String(message.method),
			headers: Array.isArray(message.headers) ? message.headers : [],
			body: typeof message.body === 'string' ? message.body : null
		})
		answerTo.postMessage({ type: 'response', id: message.id, ...response })
	} catch (error) {
		if (!(error instanceof Refused)) status(fill(texts.failed, { status: 0 }))
		answerTo.postMessage({ type: 'refused', id: message.id })
	}
}

/**
 * A studio of this page saved: the frame reads the asset again, with a tool it may run already. The message must come from
 * the origin that the server gave for a studio of that asset.
 */
function onStudioMessage({ origin, data: message }) {
	const known = followed.get(message?.assetId)
	if (!port || !known || known.origin !== origin) return
	const asked = rereadOf(message, known.opened, data.reread)
	if (!asked) return
	port.postMessage(asked)
	status(texts.reread)
}

/** Closes the frame and forgets the key. */
function forget(reason = texts.idle) {
	key = ''
	listed = new Set()
	followed.clear()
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
	if (!frame) return
	if (event.source !== frame.contentWindow) return onStudioMessage(event)
	if (event.origin !== 'null') return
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
