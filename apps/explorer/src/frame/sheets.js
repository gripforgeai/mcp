// Second script of the closed frame: what GripForge adds to the sheet of a tool, in the screen of the third-party tool.
// A "Documentation" button, which asks the page to open the page of the tool, and a note on a tool that is not played here.
// It also runs a tool that reads again, when the page asks for it: a studio saved the asset.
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

	const pickOf = (tool) =>
		[...document.querySelectorAll('.mcpi-pick')].find((pick) => pick.textContent === tool)

	/**
	 * Runs a tool with these arguments and no other, as the user would: on its sheet, by its button. The page asks for it;
	 * only a tool that reads is run, and the request goes through the page like any other.
	 */
	function reread({ tool, args }) {
		if (!Object.hasOwn(plays, tool) || plays[tool] !== 'read') return
		if (!args || !Object.values(args).every((value) => typeof value === 'string')) return
		// The list of the tools is on the first tab; the user may be on another one.
		if (!pickOf(tool)) document.querySelectorAll('.mcpi-tab')[0]?.click()
		pickOf(tool)?.click()
		const pane = [...document.querySelectorAll('.mcpi-pane')].find(
			(shown) => shown.dataset.item === tool
		)
		const run = pane?.querySelector('.mcpi-run')
		if (!run) return
		const start = () => {
			// What the user had left in the form, such as an older version, is not what was asked.
			for (const field of pane.querySelectorAll('.mcpi-form [data-field]')) {
				field.value = args[field.dataset.field] ?? ''
				field.dispatchEvent(new Event('input', { bubbles: true }))
			}
			run.click()
		}
		if (!run.disabled) return start()
		// A call of this tool is on its way: its answer may be older than what was saved. One more, right after it.
		waiting?.disconnect()
		waiting = new MutationObserver(() => {
			if (run.disabled) return
			waiting.disconnect()
			start()
		})
		waiting.observe(run, { attributes: true, attributeFilter: ['disabled'] })
	}
	/** @type {MutationObserver | undefined} */
	let waiting
	return { reread }
}
