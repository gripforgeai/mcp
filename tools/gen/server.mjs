// server.json: the entry of the MCP registry. Its name, its version and its repository come from the
// package that npm receives, so that the two cannot disagree.
import { jsonText } from './json.mjs'

const SITE = 'https://gripforge.ai'
const KEY = {
	description: `GripForge API key (gf_...) — create one at ${SITE}/account/api-keys/`,
	isRequired: true,
	isSecret: true
}

/** @param {Record<string, any>} manifest package.json of the published package */
export function serverEntry({ name, version, mcpName, repository }) {
	const url = repository.url.replace(/^git\+/, '').replace(/\.git$/, '')
	return jsonText({
		$schema: 'https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json',
		name: mcpName,
		title: 'GripForge',
		// The registry refuses more than 100 characters.
		description: 'Make game assets from a prompt: 3D models, textures, skies, animations, HUD.',
		websiteUrl: SITE,
		icons: [
			{
				src: 'https://raw.githubusercontent.com/gripforgeai/mcp/main/icon.png',
				mimeType: 'image/png',
				sizes: ['512x512']
			}
		],
		repository: { url, source: 'github' },
		version,
		remotes: [
			{
				type: 'streamable-http',
				url: `${SITE}/mcp`,
				headers: [{ name: 'x-api-key', ...KEY }]
			}
		],
		packages: [
			{
				identifier: name,
				version,
				transport: { type: 'stdio' },
				registryType: 'npm',
				registryBaseUrl: 'https://registry.npmjs.org',
				environmentVariables: [{ name: 'GRIPFORGE_API_KEY', ...KEY }]
			}
		]
	})
}
