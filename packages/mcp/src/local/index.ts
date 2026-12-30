// The tools that run on this computer, as the relay calls them.
import {
	createValidator,
	problemsByPath,
	problemsOf,
	type Manifest
} from '@gripforgeai/mcp-contract'
import { contractWarning } from '@gripforgeai/mcp-core'
import type { CallToolResult } from '@modelcontextprotocol/client'
import { createAssetDownload } from './asset-download.js'
import { createAssetUpload } from './asset-upload.js'
import { createGameSync } from './game/sync.js'
import { createMediaUpload } from './media-upload.js'
import { createSdkTools } from './sdk/index.js'
import { HostedRefusal, LocalFailure, type LocalContext } from './tool.js'

export { createSdk } from './sdk/index.js'
export { LocalFailure } from './tool.js'

/** By name. A call gives the result of the tool, a refusal of the hosted server, or throws. */
export type LocalTools = Map<
	string,
	(input: Record<string, unknown>, signal: AbortSignal) => Promise<CallToolResult>
>

export interface LocalOptions extends Omit<LocalContext, 'warningOf'> {
	manifest: Manifest
}

/**
 * Planned tools are left out, as they are from any list. Throws when a tool that must be served is not written here:
 * the manifest and the program of a package always go together.
 */
export function createLocalTools({ manifest, ...context }: LocalOptions): LocalTools {
	const shared: LocalContext = {
		...context,
		warningOf: (code, detail) => contractWarning(manifest, { code, detail })
	}
	const run = {
		asset_upload: createAssetUpload(shared),
		asset_download: createAssetDownload(shared),
		media_upload: createMediaUpload(shared),
		game_sync: createGameSync(shared),
		...createSdkTools(shared)
	} as Record<string, (input: unknown, signal: AbortSignal) => Promise<Record<string, unknown>>>

	const validator = createValidator()
	const served = manifest.tools.filter(
		({ runs, availability }) => runs === 'local' && availability !== 'planned'
	)
	return new Map(
		served.map(({ name, input: schema }) => {
			const tool = run[name]
			if (!tool) throw new Error(`${name} is not a tool of this program`)
			const validate = validator.compile(schema)
			return [
				name,
				async (input, signal) => {
					const problems = problemsOf(validate, input)
					if (problems.length > 0)
						throw new LocalFailure({
							code: 'validation.failed',
							fields: problemsByPath(problems)
						})
					try {
						const output = await tool(input, signal)
						return {
							content: [{ type: 'text', text: JSON.stringify(output) }],
							structuredContent: output
						}
					} catch (error) {
						if (error instanceof HostedRefusal) return error.result
						throw error
					}
				}
			]
		})
	)
}
