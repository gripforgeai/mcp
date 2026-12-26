// First script of the closed frame, before the third-party tool. It runs only in a frame without an origin.
// It takes the network away from the tool: every request becomes a message to the page, which alone may send it.
// It knows no key and no address but the one the page gives.
;(() => {
	const root = document.documentElement
	if (self.origin !== 'null' || window.parent === window) {
		// Opened by itself, or in a frame that is not closed: nothing starts.
		root.dataset.gfx = 'refused'
		return
	}

	/** @type {MessagePort | null} */
	let port = null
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
				waiting.delete(id)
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
		window.gfxSheets?.({ port, options })
	}

	addEventListener('message', (event) => {
		if (event.source !== window.parent || port || event.data?.type !== 'gfx:init') return
		port = event.ports[0] ?? null
		if (!port) return
		port.onmessage = ({ data }) => {
			if (data?.type === 'stop') return stop()
			const asked =
				data?.type === 'response' || data?.type === 'refused' ? waiting.get(data.id) : null
			if (!asked) return
			waiting.delete(data.id)
			if (data.type === 'refused') asked.reject(failed())
			else asked.resolve(toResponse(data))
		}
		start(event.data.options)
	})
	// The frame has no origin and does not know the one of the page: this first message says nothing but "ready".
	window.parent.postMessage({ type: 'gfx:ready' }, '*')
})()
