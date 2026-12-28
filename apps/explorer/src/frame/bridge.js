// The script of the closed frame that decides whether the third-party tool runs at all. The tool is written in the
// page as a text; this script makes a script of it only in a frame without an origin, after it took the network away:
// every request becomes a message to the page, which alone may send it.
// It knows no key and no address but the one the page gives.
;(() => {
	const root = document.documentElement
	// Who drew this frame, when the browser says it: the page must be of the site that serves this file.
	const ancestors = globalThis.location?.ancestorOrigins
	const stranger = Boolean(ancestors?.length) && ancestors[0] !== location.origin
	if (self.origin !== 'null' || window.parent === window || stranger) {
		// Opened by itself, in a frame that is not closed, or by a page of another site: nothing starts, and the tool
		// stays a text.
		root.dataset.gfx = 'refused'
		return
	}
	const refuse = () => {
		throw new TypeError('Not in the closed frame')
	}
	const fixed = (owner, name, value) => {
		try {
			Object.defineProperty(owner, name, { value, writable: false, configurable: false })
		} catch {
			// A browser that does not let go of the name: the policy of the page stays.
		}
	}
	// No peer connection in this frame: the policy of the page blocks them, and their names are taken away too.
	for (const name of [
		'RTCPeerConnection',
		'webkitRTCPeerConnection',
		'RTCDataChannel',
		'RTCIceTransport',
		'RTCDtlsTransport',
		'RTCSctpTransport'
	])
		fixed(globalThis, name, undefined)

	/**
	 * A policy cannot keep a browser from following the hints of a page (`<link rel="preconnect">`, `prerender`...):
	 * such a link asks the outside by its mere presence. So no such element is made here. The policy of the page
	 * refuses every text given as HTML (trusted types); what follows closes the other ways to make an element: by
	 * its name. A frame, an object and a script are refused with it: nothing here needs one more.
	 */
	const NOT_MADE = ['link', 'meta', 'base', 'script', 'iframe', 'frame', 'object', 'embed']
	const closeElements = () => {
		const named = (owner, method, at) => {
			const original = owner?.[method]
			if (typeof original !== 'function') return
			fixed(owner, method, function (...args) {
				// Read once: a name that changes between two readings would pass.
				if (args[at] !== null && args[at] !== undefined) args[at] = String(args[at])
				const local = String(args[at]).split(':').pop().trim().toLowerCase()
				if (NOT_MADE.includes(local)) refuse()
				return original.apply(this, args)
			})
		}
		named(globalThis.Document?.prototype, 'createElement', 0)
		named(globalThis.Document?.prototype, 'createElementNS', 1)
		named(globalThis.DOMImplementation?.prototype, 'createDocument', 1)
		// An element of the browser under another name: not here.
		const registry = globalThis.CustomElementRegistry?.prototype
		const define = registry?.define
		if (typeof define === 'function')
			fixed(registry, 'define', function (name, constructor, options) {
				if (options?.extends !== undefined) refuse()
				return define.call(this, name, constructor)
			})
		// Ways to turn a text into elements that the policy of the page does not see.
		fixed(globalThis, 'XSLTProcessor', undefined)
		for (const [owner, name] of [
			[globalThis.Element?.prototype, 'setHTML'],
			[globalThis.ShadowRoot?.prototype, 'setHTML'],
			[globalThis.Document, 'parseHTML'],
			[globalThis.Document?.prototype, 'execCommand']
		])
			if (owner && name in owner) fixed(owner, name, undefined)
	}

	/** @type {MessagePort | null} */
	let port = null
	/** @type {{ reread: (asked: object) => void } | undefined} */
	let sheets
	let next = 0
	/** @type {Map<number, { resolve: (response: Response) => void, reject: (error: Error) => void }>} */
	const waiting = new Map()
	const failed = () => new TypeError('Failed to fetch')

	/** The page answers every request; statuses that carry no body are built without one. */
	const toResponse = ({ status, headers, body }) =>
		new Response([101, 204, 205, 304].includes(status) ? null : body, { status, headers })

	globalThis.fetch = async (input, init = {}) => {
		const request = input instanceof Request ? input : null
		const signal = init.signal ?? request?.signal
		// A request "without CORS" only tests whether an address answers: the frame tests nothing.
		if (!port || init.mode === 'no-cors' || signal?.aborted) throw failed()
		const url = new URL(request ? request.url : String(input), document.baseURI).href
		const headers = [...new Headers(init.headers ?? request?.headers)]
		const body =
			typeof init.body === 'string'
				? init.body
				: request && !init.body
					? await request.text()
					: null
		const id = ++next
		return new Promise((resolve, reject) => {
			waiting.set(id, { resolve, reject })
			signal?.addEventListener('abort', () => {
				// The page gives the request up too. A call that has its answer has nothing to give up.
				if (waiting.delete(id)) port.postMessage({ type: 'cancel', id })
				reject(new DOMException('Aborted', 'AbortError'))
			})
			port.postMessage({
				type: 'fetch',
				id,
				url,
				method: init.method ?? request?.method ?? 'GET',
				headers,
				body
			})
		})
	}

	/** The page asked to forget everything: the tool is closed and its screen emptied. */
	function stop() {
		for (const { reject } of waiting.values()) reject(failed())
		waiting.clear()
		document.querySelector('mcp-inspector')?.remove()
	}

	/** Mounts the tool with what the page chose. Its script defined the element when it loaded. */
	function start(options) {
		for (const [name, value] of Object.entries(options.colors ?? {}))
			if (/^--mcpi-[a-z0-9-]+$/.test(name) && /^#[0-9a-f]{3,8}$/i.test(String(value)))
				root.style.setProperty(name, String(value))
		root.lang = options.lang
		const inspector = /** @type {any} */ (document.createElement('mcp-inspector'))
		inspector.className = 'mcpi'
		inspector.options = {
			lang: 'en',
			ui: options.ui,
			servers: [options.server],
			layout: ['servers'],
			featured: false,
			registry: false,
			filters: [],
			history: false,
			syncUrl: false,
			openFirst: true,
			holdPrivate: false,
			appFrame: false,
			debugHelp: false,
			storagePrefix: 'gfx'
		}
		document.body.append(inspector)
		root.dataset.gfx = 'started'
		sheets = window.gfxSheets?.({ port, options })
	}

	addEventListener('message', (event) => {
		if (event.source !== window.parent || port || event.data?.type !== 'gfx:init') return
		port = event.ports[0] ?? null
		if (!port) return
		port.onmessage = ({ data }) => {
			if (data?.type === 'stop') return stop()
			if (data?.type === 'reread') return sheets?.reread(data)
			const asked =
				data?.type === 'response' || data?.type === 'refused' ? waiting.get(data.id) : null
			if (!asked) return
			waiting.delete(data.id)
			if (data.type === 'refused') asked.reject(failed())
			else asked.resolve(toResponse(data))
		}
		start(event.data.options)
	})
	// The tool, now: the same text, as a script. The policy of the page names it by its hash, as any script here, and
	// lets one policy turn a text into a script: this one, used once, for this text. Then the elements are closed,
	// and only then does the tool run.
	const text = document.getElementById('gfx-tool')?.textContent ?? ''
	const tool = document.createElement('script')
	const trusted = globalThis.trustedTypes?.createPolicy('gfx', {
		createScript: (asked) => (asked === text ? asked : refuse())
	})
	closeElements()
	tool.textContent = trusted ? trusted.createScript(text) : text
	document.body.append(tool)
	// The frame has no origin and does not know the one of the page: this first message says nothing but "ready".
	window.parent.postMessage({ type: 'gfx:ready' }, '*')
})()
