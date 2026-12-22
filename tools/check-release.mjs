// Guard run by publish.yml before anything is published: the tag, the package and the registry
// manifest must say the same version, the package must be marked as publishable, and the contract must
// be ready. It runs before anything is installed: it only reads JSON files.
import { readFileSync } from 'node:fs'
import { isMain, report } from './lib/report.mjs'

/** @typedef {import('./lib/report.mjs').Finding} Finding */

/**
 * @param {{ tag: string | undefined, manifest: any, server: any, released: any, awaited: string[] }} release
 * @returns {Finding[]}
 */
export function checkRelease({ tag, manifest, server, released, awaited }) {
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
	if (released.version !== manifest.version)
		add('contract/released.json', `must record the tools of ${manifest.version}`)
	if (awaited.length > 0)
		add('tools/contract-awaited.json', 'the instructions name tools that are not served yet')
	return findings
}

if (isMain(import.meta)) {
	const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'))
	report(
		'check-release',
		checkRelease({
			tag: process.argv[2],
			manifest: read('packages/mcp/package.json'),
			server: read('server.json'),
			released: read('contract/released.json'),
			awaited: read('tools/contract-awaited.json')
		})
	)
}
