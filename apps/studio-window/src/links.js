// A link to another application (mailto:, and any other scheme that is not of the web) opens nothing. This event
// comes before the browser looks for the application, for a link as for a script. Only the scheme is told.
globalThis.navigation?.addEventListener('navigate', (event) => {
	const { protocol } = new URL(event.destination.url)
	if (['http:', 'https:', 'blob:', 'data:', 'about:'].includes(protocol)) return
	event.preventDefault()
	globalThis.gripforgeRefused(protocol)
})
