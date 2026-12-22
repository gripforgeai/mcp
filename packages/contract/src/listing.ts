import { withoutKeyword } from './json-schema.js'
import type { JsonSchema, Tool } from './types.js'

/** A tool as an MCP client receives it in `tools/list`. */
export interface ToolListEntry {
	name: string
	title: string
	description: string
	inputSchema: JsonSchema
	outputSchema: JsonSchema
	annotations: Tool['annotations']
	_meta?: Record<string, unknown>
}

/** Agents read English; the French texts are for the documentation, and are not sent. */
export function toolListEntry(tool: Tool): ToolListEntry {
	return {
		name: tool.name,
		title: tool.title.en,
		description: tool.description.en,
		inputSchema: withoutKeyword(tool.input, 'x-fr'),
		outputSchema: withoutKeyword(tool.output, 'x-fr'),
		annotations: tool.annotations,
		...(tool.always_load ? { _meta: { 'anthropic/alwaysLoad': true } } : {})
	}
}
