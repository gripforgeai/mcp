import { isDeepStrictEqual } from 'node:util'
import type { CallToolResult } from '@modelcontextprotocol/client'

/** Some clients read the structured content, others the text that repeats it: both must say the same thing. */
export function withOutput(
	result: CallToolResult,
	output: Record<string, unknown>
): CallToolResult {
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
