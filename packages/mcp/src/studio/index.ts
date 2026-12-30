// What this package adds to the answer of studio_open: the page in a window of this computer when it can be, and
// otherwise why it is only a link. The work itself is followed by the hosted server.
import type { ToolOutput } from '#generated/types.js'
import type { Manifest } from '@gripforgeai/mcp-contract'
import { contractWarning } from '@gripforgeai/mcp-core'
import type { CallToolResult } from '@modelcontextprotocol/client'
import type { ClosedWindows } from './closed.js'
import { withOutput } from './output.js'
import { CARD, MISSING, type NotOpened, type StudioWindow } from './program.js'

export { createClosedWindows, type ClosedWindows } from './closed.js'
export { downloadsFolder } from './downloads.js'
export { hasGraphicalSession, systemFindsSession } from './display.js'
export { createStudioWindow, type StudioWindow } from './program.js'

/** The tools of a studio, those that this version does not know included. */
export const isStudioTool = (name: string) => name.startsWith('studio_')

type Input = Record<string, unknown>

/** `ask` calls the hosted tool, with the input of the agent or a completed one. */
export type OpenStudio = (
	ask: (input: Input) => Promise<CallToolResult>,
	input: Input,
	signal: AbortSignal
) => Promise<CallToolResult>

/** In milliseconds. */
export const LIMITS = {
	/**
	 * For the window to be there: a browser that starts for the first time on a slow disk needs more than 15 seconds. Longer than
	 * START in window.rs of apps/studio-window, so that the program can say why the browser did not answer. It says nothing in time
	 * when what comes before, such as asking the browser for its version, is slow too: the user then reads that the browser had not started.
	 */
	start: 35_000,
	/** For the page to be there, once the window is. */
	open: 15_000,
	/** For the whole call: some clients wait for a minute, and the link must not be lost. */
	call: 58_000
}

type Output = ToolOutput<'studio_open'>

/** Codes of the contract by reason of the program. Any other one is `studio.window_failed`. */
const WARNINGS: Record<string, string> = {
	[MISSING]: 'studio.window_missing',
	'display.missing': 'studio.display_missing',
	'browser.missing': 'studio.browser_missing',
	'address.origin_refused': 'studio.window_refused'
}

/** `program` is null, and `window` too, when the user turned the window off. */
export function createOpenStudio({
	manifest,
	program,
	window,
	closed,
	limits = LIMITS
}: {
	manifest: Manifest
	program: string | null
	window: StudioWindow | null
	/** Told of each work that a window shows. */
	closed?: ClosedWindows
	limits?: typeof LIMITS
}): OpenStudio {
	function warningOf({ reason, detail, advice = '' }: NotOpened): Output['warnings'][number] {
		const code = WARNINGS[reason] ?? 'studio.window_failed'
		return contractWarning(manifest, {
			code,
			detail:
				reason === CARD
					? 'the graphics card of GRIPFORGE_STUDIO_GPU is not available'
					: code === 'studio.window_failed'
						? (detail ?? reason)
						: detail,
			values: { program, advice }
		})
	}

	/**
	 * Some studios show first a tab that needs the user to be signed in: a window cannot show it. The first of their
	 * tabs that a window shows is then asked for, unless the agent chose one.
	 */
	async function askForWindow(ask: (input: Input) => Promise<CallToolResult>, input: Input) {
		const result = await ask(input)
		const opened = openedBy(result)
		if (!window || input.tab !== undefined || !opened || opened.output.job) return result
		const tab = embeddedTab(manifest, opened.url)
		if (!tab) return result
		const other = await ask({ ...input, tab }).catch(() => null)
		return other && openedBy(other)?.output.job ? other : result
	}

	return async (ask, input, signal) => {
		const start = performance.now()
		const result = await askForWindow(ask, input)
		const opened = openedBy(result)
		if (!opened) return result
		const { output, url } = opened
		const warnings = Array.isArray(output.warnings) ? output.warnings : []
		const asLink = (warning: Output['warnings'][number]) =>
			withOutput(result, { ...output, opened: 'link', warnings: [...warnings, warning] })

		if (!window) return asLink(contractWarning(manifest, { code: 'studio.window_off' }))
		const left = limits.call - (performance.now() - start)
		const page = Math.min(limits.open, left / 2)
		const opening = await window.open(url, page, signal, Math.min(limits.start, left - page))
		if (!opening.inWindow) return asLink(warningOf(opening))
		if (output.job) closed?.follow(output.job.id, opening.ended)
		return withOutput(result, { ...output, opened: 'window' })
	}
}

/** Null for an error, or an answer that this version does not know: nothing to open. */
function openedBy({ isError, structuredContent }: CallToolResult) {
	const output = structuredContent as Output | undefined
	const url = output?.url
	return !isError && output && typeof url === 'string' && URL.canParse(url)
		? { output, url: new URL(url) }
		: null
}

/** The first tab that can be embedded, of the studio whose ordinary page has this address. */
function embeddedTab({ studioUrls: { languages, pages } }: Manifest, { pathname }: URL) {
	const parts = pathname.split('/').filter(Boolean)
	if (languages.prefixed.includes(parts[0] ?? '')) parts.shift()
	const page = pages.find(({ route }) => {
		const names = route.split('/').filter(Boolean)
		// The last name is the tab: some addresses leave it out.
		const isOptional = (name: string | undefined) => name === undefined || name === '[tab]'
		return (
			parts.length <= names.length &&
			names.every((name, i) =>
				parts[i] === undefined
					? isOptional(name)
					: name.startsWith('[') || name === parts[i]
			)
		)
	})
	return page?.embed?.tabs?.[0]
}
