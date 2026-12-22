// Writes packages/mcp/bin/, what npm receives: the program in one file, and the manifest next to it.
// The other packages of this repository are not on npm, so their code is put inside. The public packages
// stay outside: npm installs them, as the package.json of the package says.
import { cpSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { build } from 'esbuild'
import { isMain } from './lib/report.mjs'
import { rootFromArgs } from './lib/tree.mjs'

/** @param {string} root folder of the repository */
export async function bundle(root) {
	const folder = join(root, 'packages/mcp')
	const { dependencies } = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'))
	rmSync(join(folder, 'bin'), { recursive: true, force: true })
	const { metafile } = await build({
		absWorkingDir: root,
		entryPoints: ['packages/mcp/dist/bin.js'],
		outfile: 'packages/mcp/bin/gripforge-mcp.js',
		bundle: true,
		platform: 'node',
		format: 'esm',
		target: 'node22',
		external: Object.keys(dependencies),
		metafile: true,
		logLevel: 'warning'
	})
	const [output] = Object.values(metafile.outputs)
	const foreign = Object.keys(output.inputs).filter((path) => path.includes('node_modules/'))
	if (foreign.length > 0) {
		rmSync(join(folder, 'bin'), { recursive: true })
		throw new Error(`a dependency is missing in packages/mcp/package.json: ${foreign[0]}`)
	}
	cpSync(join(root, 'generated/manifest.json'), join(folder, 'bin/manifest.json'))
}

if (isMain(import.meta)) await bundle(rootFromArgs())
