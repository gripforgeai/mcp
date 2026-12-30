// A link to another application (mailto:, and any other scheme that is not of the web) opens nothing. Only the scheme
// is told.
const isRefused = (url) => {
	if (!URL.canParse(url)) return false
	const { protocol } = new URL(url)
	if (['http:', 'https:', 'blob:', 'data:', 'about:', 'javascript:'].includes(protocol))
		return false
	globalThis.gripforgeRefused(protocol)
	return true
}

// This event comes before the browser looks for the application, for a link as for a script.
globalThis.navigation?.addEventListener('navigate', (event) => {
	if (isRefused(event.destination.url)) event.preventDefault()
})

// A link for a new window is no navigation of this page, and the application opens before that window can be closed.
for (const type of ['click', 'auxclick'])
	globalThis.addEventListener(
		type,
		(event) => {
			const link = event.composedPath().find((node) => node.matches?.('a[href], area[href]'))
			if (link && isRefused(link.href)) event.preventDefault()
		},
		true
	)
