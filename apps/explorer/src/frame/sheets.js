// Second script of the closed frame: what GripForge adds to the sheet of a tool, in the screen of the third-party tool.
// A "Documentation" button, which asks the page to open the page of the tool, and a note on a tool that is not played here.
// It copies nothing of the documentation, and builds no address: the page does.
window.gfxSheets = ({ port, options }) => {
	const { plays, texts } = options.sheets

	/** @param {Element} item the sheet of one tool, as the tool draws it */
	function complete(item) {
		const name = item.querySelector(':scope > h3 > code')?.textContent
		const actions = item.querySelector(':scope > .mcpi-actions')
		if (!name || !actions || item.querySelector(':scope > .gfx-sheet')) return
		const line = document.createElement('p')
		line.className = 'gfx-sheet'
		const doc = document.createElement('button')
		doc.type = 'button'
		doc.className = 'mcpi-btn gfx-doc'
		doc.textContent = texts.documentation
		doc.addEventListener('click', () => port.postMessage({ type: 'doc', tool: name }))
		line.append(doc)
		if (!plays[name]) {
			const note = document.createElement('span')
			note.className = 'gfx-agent-only'
			note.textContent = texts.agentOnly
			line.append(note)
			item.classList.add('gfx-not-played')
			for (const run of actions.querySelectorAll('.mcpi-run'))
				run.setAttribute('disabled', '')
		}
		item.querySelector(':scope > h3')?.after(line)
	}

	const scan = () => document.querySelectorAll('.mcpi-item').forEach(complete)
	new MutationObserver(scan).observe(document.body, { childList: true, subtree: true })
	scan()
}
