// Guard run by publish.yml before anything is published: the tag, the package and the registry
// manifest must say the same version, and the package must be marked as publishable.
import { readFileSync } from 'node:fs'
import { isMain, report } from './lib/report.mjs'

/** @typedef {import('./lib/report.mjs').Finding} Finding */

/**
 * @param {{ tag: string | undefined, manifest: any, server: any }} release
 * @returns {Finding[]}
 */
export function checkRelease({ tag, manifest, server }) {
	/** @type {Finding[]} */
	const findings = []
	const add = (file, message) => findings.push({ file, rule: 'release', message })
	if (manifest.private)
		add('packages/mcp/package.json', 'the package is private: not releasable yet')
	if (!/^\d+\.\d+\.\d+$/.test(manifest.version))
		add('packages/mcp/package.json', `${manifest.version} is not a release version`)
	if (tag !== `v${manifest.version}`)
		add('packages/mcp/package.json', `the tag must be v${manifest.version}`)
	const bundled = manifest.bundleDependencies ?? []
	for (const name of Object.keys(manifest.dependencies ?? {})) {
		if (name.startsWith('@gripforgeai/') && !bundled.includes(name))
			add('packages/mcp/package.json', `${name} is not on npm: it must be bundled`)
	}
	const versions = [server.version, ...server.packages.map((item) => item.version)]
	if (versions.some((version) => version !== manifest.version))
		add('server.json', `every version must be ${manifest.version}`)
	return findings
}

if (isMain(import.meta)) {
	const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'))
	report(
		'check-release',
		checkRelease({
			tag: process.argv[2],
			manifest: read('packages/mcp/package.json'),
			server: read('server.json')
		})
	)
}
