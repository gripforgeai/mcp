// Without a title, the window shows the address, with its token. Ours is there as soon as the page has an element
// to hold it, and gives way to the one of the page. Until then, which may be long, the address goes without its
// token. All is in its place again before the page runs any script.
if (globalThis.top === globalThis) {
	const { document, history, location } = globalThis
	const address = location.href
	const ours = document.createElement('title')
	ours.textContent = 'GripForge'
	let hidden = false
	const giveWay = (head, observer) => {
		if (head.querySelectorAll('title').length < 2) return
		observer.disconnect()
		ours.remove()
	}
	const place = (observer) => {
		const { documentElement, head } = document
		if (!documentElement) return
		if (!ours.isConnected) documentElement.prepend(ours)
		if (hidden) history.replaceState(null, '', address)
		hidden = false
		if (!head) return
		observer.disconnect()
		head.prepend(ours)
		const wait = new globalThis.MutationObserver(() => giveWay(head, wait))
		wait.observe(head, { childList: true })
		giveWay(head, wait)
	}
	if (!document.documentElement) {
		hidden = true
		// Chromium only shows the shorter address if there was a title when it changed. The page cannot be built
		// around an element that stays.
		document.append(ours)
		history.replaceState(null, '', location.pathname)
		ours.remove()
	}
	const observer = new globalThis.MutationObserver(() => place(observer))
	observer.observe(document, { childList: true, subtree: true })
	place(observer)
}
