// Tells the user what became of a file: the window has no other way to say it. Out of reach of the page, which cannot
// read the place of the file.
globalThis.gripforgeNotice = ({ what, path, name, reason }) => {
	const { document } = globalThis
	const root = document.documentElement
	const isFrench = root.lang.toLowerCase().startsWith('fr')
	const text = {
		saved: () => (isFrench ? `Fichier enregistré : ${path}` : `File saved: ${path}`),
		off: () =>
			isFrench
				? 'Fichier non enregistré : l’enregistrement de fichiers est coupé dans cette fenêtre.'
				: 'File not saved: saving files is turned off in this window.',
		origin: () =>
			isFrench
				? 'Fichier non enregistré : il ne vient pas de GripForge.'
				: 'File not saved: it does not come from GripForge.',
		failed: () =>
			isFrench
				? `Fichier non enregistré : ${name} (${reason}).`
				: `File not saved: ${name} (${reason}).`
	}[what]()

	const host = document.createElement('div')
	// Above everything, the dialogs of the page included.
	host.popover = 'manual'
	Object.assign(host.style, {
		position: 'fixed',
		inset: 'auto 0 24px',
		margin: '0 auto',
		width: 'fit-content',
		maxWidth: 'min(90vw, 720px)',
		padding: '0',
		border: '0',
		background: 'none'
	})
	const box = document.createElement('div')
	box.setAttribute('role', what === 'saved' ? 'status' : 'alert')
	Object.assign(box.style, {
		display: 'flex',
		gap: '12px',
		alignItems: 'center',
		padding: '12px 16px',
		border: `1px solid ${what === 'saved' ? '#5fbf77' : '#e5946b'}`,
		borderRadius: '8px',
		background: '#1b1b1b',
		color: '#fff',
		font: '14px/1.4 system-ui, sans-serif',
		overflowWrap: 'anywhere',
		userSelect: 'text'
	})
	const close = document.createElement('button')
	close.textContent = '×'
	close.ariaLabel = isFrench ? 'Fermer ce message' : 'Close this message'
	Object.assign(close.style, {
		border: '0',
		background: 'none',
		color: 'inherit',
		font: 'inherit',
		fontSize: '20px',
		cursor: 'pointer'
	})
	const remove = () => host.remove()
	close.addEventListener('click', remove)
	box.append(document.createTextNode(text), close)
	host.attachShadow({ mode: 'closed' }).append(box)
	globalThis.gripforgePrevious?.()
	globalThis.gripforgePrevious = remove
	root.append(host)
	host.showPopover()
	globalThis.setTimeout(remove, what === 'saved' ? 20_000 : 12_000)
}
