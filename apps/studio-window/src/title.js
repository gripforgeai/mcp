// Without a title, the window would show the address, with its token. Ours gives way to the one of the page.
new globalThis.MutationObserver((_, observer) => {
	const { head } = globalThis.document
	if (!head) return
	observer.disconnect()
	const titles = () => head.querySelectorAll('title').length
	if (titles()) return
	const ours = globalThis.document.createElement('title')
	ours.textContent = 'GripForge'
	head.prepend(ours)
	new globalThis.MutationObserver((_, observer) => {
		if (titles() < 2) return
		observer.disconnect()
		ours.remove()
	}).observe(head, { childList: true })
}).observe(globalThis.document, { childList: true, subtree: true })
