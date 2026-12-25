// What this package adds to the answer of studio_open: the page in a window of this computer when it can be, and
// otherwise why it is only a link. The work itself is followed by the hosted server.
import { isDeepStrictEqual } from 'node:util'
import type { ToolOutput } from '#generated/types.js'
import type { Manifest } from '@gripforgeai/mcp-contract'
import { contractWarning } from '@gripforgeai/mcp-core'
import type { CallToolResult } from '@modelcontextprotocol/client'
import { CARD, MISSING, type NotOpened, type StudioWindow } from './program.js'

export { hasGraphicalSession, systemFindsSession } from './display.js'
export { createStudioWindow, type StudioWindow } from './program.js'

/** The tools of a studio, those that this version does not know included. */
export const isStudioTool = (name: string) => name.startsWith('studio_')

/** `ask` calls the hosted tool. */
export type OpenStudio = (
	ask: () => Promise<CallToolResult>,
	signal: AbortSignal
) => Promise<CallToolResult>

/** In milliseconds. */
const LIMITS = {
	/** For the page to be there. */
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
	limits = LIMITS
}: {
	manifest: Manifest
	program: string | null
	window: StudioWindow | null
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

	return async (ask, signal) => {
		const start = performance.now()
		const result = await ask()
		const output = result.structuredContent as Output | undefined
		const url = output?.url
		// An error, or an answer that this version does not know: nothing to open.
		if (result.isError || !output || typeof url !== 'string' || !URL.canParse(url))
			return result
		const warnings = Array.isArray(output.warnings) ? output.warnings : []
		const asLink = (warning: Output['warnings'][number]) =>
			withOutput(result, { ...output, opened: 'link', warnings: [...warnings, warning] })

		if (!window) return asLink(contractWarning(manifest, { code: 'studio.window_off' }))
		const left = limits.call - (performance.now() - start)
		const opening = await window.open(new URL(url), Math.min(limits.open, left), signal)
		return opening.inWindow
			? withOutput(result, { ...output, opened: 'window' })
			: asLink(warningOf(opening))
	}
}

/** Some clients read the structured content, others the text that repeats it: both must say the same thing. */
function withOutput(result: CallToolResult, output: Output): CallToolResult {
	const text = { type: 'text' as const, text: JSON.stringify(output) }
	const repeats = (item: CallToolResult['content'][number]) =>
		item.type === 'text' && isDeepStrictEqual(parse(item.text), result.structuredContent)
	const content = result.content.map((item) => (repeats(item) ? { ...item, ...text } : item))
	return {
		...result,
		content: result.content.some(repeats) ? content : [...content, text],
		structuredContent: output
	}
}

function parse(text: string): unknown {
	try {
		return JSON.parse(text)
	} catch {
		return undefined
	}
}
