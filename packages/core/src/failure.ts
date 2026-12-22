// An error in the single form of the contract, made from the texts of the manifest.
import type { Manifest } from '@gripforgeai/mcp-contract'

/** What is known of an error before it is worded. */
export interface Failure {
	code: string
	/** Text of the hosted server. Without it, the one of the contract is used. */
	message?: string | undefined
	/** Technical detail without anything private, such as `HTTP 502`. */
	detail?: string | undefined
	url?: string
	retry_after_s?: number
	/** Scope that the called tool needs. */
	scope?: string | undefined
}

/** The result of a tool call that failed: an ordinary MCP result, marked `isError`. */
export interface FailureResult {
	[key: string]: unknown
	isError: true
	content: { type: 'text'; text: string }[]
	structuredContent: { error: Record<string, unknown> }
}

/** Code given when the hosted server gave none, or one that this version cannot explain. */
const NO_ANSWER = 'service.no_answer'

export function contractFailure(manifest: Manifest, failure: Failure): FailureResult {
	const { code, detail, url, retry_after_s, scope } = failure
	const known = manifest.errors.find((error) => error.code === code)
	const text = failure.message ?? known?.message?.en
	const fix = known && fill(known.how_to_fix.en, { scope, retry_after_s })
	if (!text || !fix) {
		if (code === NO_ANSWER) throw new Error(`${NO_ANSWER} has no text in the manifest`)
		return contractFailure(manifest, { code: NO_ANSWER, detail: detail ?? code })
	}
	const message = detail ? `${text} (${detail})` : text
	return {
		isError: true,
		content: [{ type: 'text', text: `${message} ${fix}` }],
		structuredContent: {
			error: {
				code,
				message,
				how_to_fix: fix,
				...(url !== undefined && { url }),
				...(retry_after_s !== undefined && { retry_after_s })
			}
		}
	}
}

/** Null when a value is missing: an instruction with a hole helps nobody. */
function fill(text: string, values: Record<string, unknown>): string | null {
	let complete = true
	const filled = text.replace(/\{(\w+)\}/g, (_hole, name: string) => {
		complete &&= values[name] !== undefined
		return String(values[name])
	})
	return complete ? filled : null
}
