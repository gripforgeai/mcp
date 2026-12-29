// Writes packages/mcp/bin/, what npm receives: each command in one file, and the manifest next to them.
// The other packages of this repository are not on npm, so their code is put inside. The public packages
// stay outside: npm installs them, as the package.json of the package says.
import { cpSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { build } from 'esbuild'
import { isMain } from './lib/report.mjs'
import { rootFromArgs } from './lib/tree.mjs'

/** The commands of the package: the name of each one, then the file that it starts from. */
export const COMMANDS = {
	'gripforge-mcp': 'packages/mcp/dist/bin.js',
	gripforge: 'packages/mcp/dist/gripforge.js'
}

/**
 * Puts a command in one file: the same settings for npm and for the ZIP of zip.mjs.
 * @param {string} root folder of the repository
 * @param {import('esbuild').BuildOptions} options what differs: the command, the output, the packages left outside
 */
export function buildProgram(root, options) {
	return build({
		absWorkingDir: root,
		bundle: true,
		platform: 'node',
		format: 'esm',
		target: 'node22',
		metafile: true,
		logLevel: 'warning',
		...options
	})
}

/** @param {string} root folder of the repository */
export async function bundle(root) {
	const folder = join(root, 'packages/mcp')
	const { dependencies } = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'))
	rmSync(join(folder, 'bin'), { recursive: true, force: true })
	for (const [name, entry] of Object.entries(COMMANDS)) {
		const { metafile } = await buildProgram(root, {
			entryPoints: [entry],
			outfile: `packages/mcp/bin/${name}.js`,
			external: Object.keys(dependencies)
		})
		const [output] = Object.values(metafile.outputs)
		const foreign = Object.keys(output.inputs).filter((path) => path.includes('node_modules/'))
		if (foreign.length > 0) {
			rmSync(join(folder, 'bin'), { recursive: true })
			throw new Error(`a dependency is missing in packages/mcp/package.json: ${foreign[0]}`)
		}
	}
	cpSync(join(root, 'generated/manifest.json'), join(folder, 'bin/manifest.json'))
}

if (isMain(import.meta)) await bundle(rootFromArgs())
