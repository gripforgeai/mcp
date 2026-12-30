// Second script of the closed frame: what GripForge adds to the sheet of a tool, in the screen of the third-party tool.
// A "Documentation" button, which asks the page to open the page of the tool, and a note on a tool that is not played here.
// It also runs a tool that reads again, when the page asks for it.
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

	/** The least time between two readings that the page asks for, in milliseconds. */
	const PAUSE = 2000
	/** @type {{ tool: string, args: Record<string, string> } | null} the only reading that waits: the last one asked */
	let next = null
	let last = -Infinity
	/** Whether something already brings back to `next`: the end of the pause, or the end of a call. */
	let waiting = false
	/** The end of a call that is waited for, on the button that started it. @type {{ run: Element, stop: () => void } | null} */
	let call = null
	/**
	 * What became of what the page asked: `started`, `waiting` for the end of the pause, `queued` behind a call under way, or
	 * `missed`. The page has the words.
	 */
	const say = (state) => port.postMessage({ type: 'reread', state })

	/**
	 * The page asks to run a tool that only reads. Whatever the page sends, and however often, one reading at most waits and
	 * two of them are never closer than PAUSE: the server is not called in a loop.
	 */
	function reread({ tool, args }) {
		if (!Object.hasOwn(plays, tool) || plays[tool] !== 'read') return say('missed')
		if (!args || !Object.values(args).every((value) => typeof value === 'string'))
			return say('missed')
		next = { tool, args }
		// A button that is no longer in the page may never say that its call ended.
		if (!waiting || (call && !call.run.isConnected)) readNext()
		else say(call ? 'queued' : 'waiting')
	}

	/** Runs the tool with these arguments and no other, as the user would: on its sheet, by its button. */
	function readNext() {
		waiting = false
		call?.stop()
		call = null
		if (!next) return
		const left = last + PAUSE - performance.now()
		if (left > 0) {
			waiting = true
			setTimeout(readNext, left)
			return say('waiting')
		}
		const { tool, args } = next
		// The list of the tools is on the first tab; the user may be on another one.
		if (!pickOf(tool)) document.querySelectorAll('.mcpi-tab')[0]?.click()
		pickOf(tool)?.click()
		const pane = [...document.querySelectorAll('.mcpi-pane')].find(
			(shown) => shown.dataset.item === tool
		)
		const run = pane?.querySelector('.mcpi-run')
		if (run?.disabled) return afterCall(run)
		next = null
		if (!run) return say('missed')
		last = performance.now()
		// What the user had left in the form, such as an older version, is not what was asked.
		for (const field of pane.querySelectorAll('.mcpi-form [data-field]')) {
			field.value = args[field.dataset.field] ?? ''
			field.dispatchEvent(new Event('input', { bubbles: true }))
		}
		run.click()
		// The tool disables its button for the time of the call: without that, nothing was asked.
		say(run.disabled ? 'started' : 'missed')
	}

	/** A call of this tool is on its way: its answer may be older than what is asked. The reading comes right after it. */
	function afterCall(run) {
		waiting = true
		const end = new MutationObserver(() => {
			if (!run.disabled) readNext()
		})
		end.observe(run, { attributes: true, attributeFilter: ['disabled'] })
		call = { run, stop: () => end.disconnect() }
		say('queued')
	}
	return { reread }
}
