// The checks of a version. `checkVersion` holds for every output of a tag, and `npm run zip -- --tag` applies
// it. `checkNpm` adds what only npm needs. publish.yml runs both before anything is installed: this file
// only reads JSON files.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isMain, report } from './lib/report.mjs'

/** @typedef {import('./lib/report.mjs').Finding} Finding */
/** @typedef {{ tag: string | undefined, manifest: any, server: any, released: any, awaited: string[], awaitedPages: string[] }} Release */

const PACKAGE = 'packages/mcp/package.json'
const AWAITED_PAGES = 'contract/studio-urls-awaited.json'

const finding = (file, message) => ({ file, rule: 'release', message })

/**
 * What a version needs, wherever it goes: the tag, the package and the registry manifest say the same
 * version, and the contract is ready for it.
 * @param {Release} release
 * @returns {Finding[]}
 */
export function checkVersion({ tag, manifest, server, released, awaited, awaitedPages }) {
	const { version } = manifest
	/** @type {Finding[]} */
	const findings = []
	if (!/^\d+\.\d+\.\d+$/.test(version))
		findings.push(finding(PACKAGE, `${version} is not a release version`))
	if (tag !== `v${version}`) findings.push(finding(PACKAGE, `the tag must be v${version}`))
	if ([server, ...server.packages].some((item) => item.version !== version))
		findings.push(finding('server.json', `every version must be ${version}`))
	if (released.version !== version)
		findings.push(finding('contract/released.json', `must record the tools of ${version}`))
	if (awaited.length > 0)
		findings.push(
			finding(
				'tools/contract-awaited.json',
				'the instructions name tools that are not served yet'
			)
		)
	if (awaitedPages.length > 0)
		findings.push(
			finding(AWAITED_PAGES, 'a tool offers pages that the site does not serve yet')
		)
	return findings
}

/**
 * What only npm needs: a package that may be published, and that npm can install.
 * @param {Release['manifest']} manifest
 * @returns {Finding[]}
 */
export function checkNpm(manifest) {
	const bundled = manifest.bundleDependencies ?? []
	return [
		...(manifest.private
			? [finding(PACKAGE, 'the package is private: npm cannot receive it yet')]
			: []),
		...Object.keys(manifest.dependencies ?? {})
			.filter((name) => name.startsWith('@gripforgeai/') && !bundled.includes(name))
			.map((name) => finding(PACKAGE, `${name} is not on npm: it must be bundled`))
	]
}

/**
 * Everything that publish.yml asks for.
 * @param {Release} release
 * @returns {Finding[]}
 */
export function checkRelease(release) {
	return [...checkVersion(release), ...checkNpm(release.manifest)]
}

/**
 * @param {string} root folder of the repository
 * @param {string | undefined} tag
 * @returns {Release}
 */
export function readRelease(root, tag) {
	const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'))
	return {
		tag,
		manifest: read(PACKAGE),
		server: read('server.json'),
		released: read('contract/released.json'),
		awaited: read('tools/contract-awaited.json'),
		// The file is absent when nothing is awaited.
		awaitedPages: existsSync(join(root, AWAITED_PAGES))
			? read(AWAITED_PAGES).pages.map(({ id }) => id)
			: []
	}
}

if (isMain(import.meta)) {
	const root = join(import.meta.dirname, '..')
	report('check-release', checkRelease(readRelease(root, process.argv[2])))
}
