// An error in the single form of the contract, made from the texts of the manifest.
import type { Manifest } from '@gripforgeai/mcp-contract'

/** What is known of an error before it is worded. */
export interface Failure {
	code: string
	/** Text of the hosted server. Without it, the one of the contract is used. */
	message?: string | undefined
	/** Instruction of the hosted server. Without it, the one of the contract is used. */
	how_to_fix?: string
	/** Technical detail without anything private, such as `HTTP 502`. */
	detail?: string | undefined
	url?: string
	/** Messages by path of the faulty argument. */
	fields?: Record<string, string[]>
	retry_after_s?: number
	/** Scope that the called tool needs. */
	scope?: string | undefined
	/** Given instead when nothing says how to fix this one. `service.no_answer` by default. */
	otherwise?: Failure
}

/** The result of a tool call that failed: an ordinary MCP result, marked `isError`. */
export interface FailureResult {
	[key: string]: unknown
	isError: true
	content: { type: 'text'; text: string }[]
	structuredContent: { error: Record<string, unknown> }
}

/** Code of an error that nothing else can explain. */
const NO_ANSWER = 'service.no_answer'

export function contractFailure(manifest: Manifest, failure: Failure): FailureResult {
	const { code, detail, url, fields, retry_after_s, scope } = failure
	const known = manifest.errors.find((error) => error.code === code)
	const text = failure.message ?? known?.message?.en
	const fix = failure.how_to_fix || (known && fill(known.how_to_fix.en, { scope, retry_after_s }))
	if (!text || !fix) {
		if (code === NO_ANSWER) throw new Error(`${NO_ANSWER} has no text in the manifest`)
		return contractFailure(
			manifest,
			failure.otherwise ?? { code: NO_ANSWER, detail: detail ?? code }
		)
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
				...(fields !== undefined && { fields }),
				...(retry_after_s !== undefined && { retry_after_s })
			}
		}
	}
}

/** Advice in a result that succeeded, made from the texts of an error of the contract. */
export function contractWarning(
	manifest: Manifest,
	{ code, detail, values = {} }: { code: string; detail?: string | undefined; values?: Values }
): { code: string; message: string; how_to_fix: string } {
	const known = manifest.errors.find((error) => error.code === code)
	const text = known?.message?.en ?? code
	return {
		code,
		message: detail ? `${text} (${detail})` : text,
		how_to_fix: (known && fill(known.how_to_fix.en, values)) ?? ''
	}
}

type Values = Record<string, unknown>

/** Null when a value is missing: an instruction with a hole helps nobody. */
function fill(text: string, values: Values): string | null {
	let complete = true
	const filled = text.replace(/\{(\w+)\}/g, (_hole, name: string) => {
		complete &&= values[name] !== undefined
		return String(values[name])
	})
	return complete ? filled : null
}
