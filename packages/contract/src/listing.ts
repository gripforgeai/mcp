import { withoutKeyword, withShortForms } from './json-schema.js'
import type { ManifestTool } from './manifest.js'
import type { JsonSchema } from './types.js'

/** A tool as an MCP client receives it in `tools/list`. */
export interface ToolListEntry {
	name: string
	title: string
	description: string
	inputSchema: JsonSchema
	outputSchema: JsonSchema
	annotations: ManifestTool['annotations']
	_meta?: Record<string, unknown>
}

/**
 * Takes a tool of the contract or of the manifest: both give the same entry.
 * Agents read English; the French texts are for the documentation, and are not sent.
 * What several tools repeat is sent in its short form, which names the tool that sends the whole one.
 */
export function toolListEntry(tool: ManifestTool): ToolListEntry {
	return {
		name: tool.name,
		title: tool.title.en,
		description: tool.description.en,
		inputSchema: withoutKeyword(tool.input, 'x-fr'),
		outputSchema: withoutKeyword(withShortForms(tool.output, tool.name), 'x-fr'),
		annotations: tool.annotations,
		...(tool.always_load ? { _meta: { 'anthropic/alwaysLoad': true } } : {})
	}
}
