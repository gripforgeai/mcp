// Run in the page, out of reach of its own scripts: which graphics card does it really get?
;(async () => {
	const seen = { webgpu: null, webgl: null, http_status: null }
	try {
		const late = new Promise((resolve) => setTimeout(resolve, 5000))
		const adapter = await Promise.race([navigator.gpu?.requestAdapter(), late])
		if (adapter) {
			const { vendor, architecture, description, isFallbackAdapter } = adapter.info
			const software = isFallbackAdapter ?? adapter.isFallbackAdapter ?? null
			seen.webgpu = { vendor, architecture, description, software }
		}
	} catch {
		// No WebGPU here.
	}
	try {
		const gl = globalThis.document.createElement('canvas').getContext('webgl2')
		gl.getExtension('WEBGL_debug_renderer_info')
		// The real name of the card, which this extension allows to read.
		seen.webgl = gl.getParameter(0x9246)
		gl.getExtension('WEBGL_lose_context')?.loseContext()
	} catch {
		// No WebGL either.
	}
	seen.http_status = performance.getEntriesByType('navigation')[0]?.responseStatus || null
	return seen
})()
