// Writes everything that comes from the contract: generated/, docs/reference/, docs/guides/<language>/, plugin/ and
// server.json.
// With --check, writes nothing and fails when a file is missing, out of date or no longer produced.
// packages/contract must be built first, which "npm run gen" does.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import {
	ContractError,
	createManifest,
	loadContract,
	measureContract
} from '@gripforgeai/mcp-contract'
import { guidePages } from './gen/guides.mjs'
import { jsonText } from './gen/json.mjs'
import { pluginFiles } from './gen/plugin.mjs'
import { referencePages } from './gen/reference.mjs'
import { serverEntry } from './gen/server.mjs'
import { siteCatalogs } from './gen/site.mjs'
import { typesOf } from './gen/types.mjs'
import { isMain, report } from './lib/report.mjs'
import { readTree, rootFromArgs } from './lib/tree.mjs'

/** @typedef {import('./lib/report.mjs').Finding} Finding */

const FOLDERS = /^(?:generated|docs\/reference|docs\/guides\/(?:en|fr)|plugin)\//
const README = /(?:^|\/)README\.md$/

/**
 * Text of every generated file, by path. The same contract always gives the same texts.
 * @param {import('@gripforgeai/mcp-contract').Contract} contract
 * @param {Record<string, any>} published package.json of the published package
 * @returns {Map<string, string>}
 */
export function generate(contract, published) {
	const manifest = createManifest(contract, published.version)
	return new Map([
		['generated/manifest.json', jsonText(manifest)],
		['generated/types.d.ts', typesOf(manifest)],
		...siteCatalogs(manifest),
		...referencePages(manifest),
		...guidePages(manifest),
		...pluginFiles(manifest, published),
		['server.json', serverEntry(published)]
	])
}

/**
 * What differs between the generated files and the repository. The folders of generated files hold
 * nothing else, except a README.md written by hand.
 * @param {Map<string, string>} expected
 * @returns {Finding[]}
 */
export function compare(expected, root) {
	const actual = new Map(readTree(root).map(({ path, text }) => [path, text]))
	const finding = (file, message) => ({ file, rule: 'generated', message })
	return [
		...[...expected]
			.filter(([path, text]) => actual.get(path) !== text)
			.map(([path]) =>
				finding(path, `${actual.has(path) ? 'out of date' : 'missing'}: run "npm run gen"`)
			),
		...[...actual.keys()]
			.filter((path) => FOLDERS.test(path) && !README.test(path) && !expected.has(path))
			.map((path) => finding(path, 'not generated any more: run "npm run gen"'))
	]
}

/** @returns {string[]} the files written or removed */
export function write(expected, root) {
	return compare(expected, root).map(({ file }) => {
		const path = join(root, file)
		// Also when it is a link: what it leads to must not be written.
		rmSync(path, { force: true })
		if (expected.has(file)) {
			mkdirSync(dirname(path), { recursive: true })
			writeFileSync(path, expected.get(file))
		}
		return file
	})
}

function main(args) {
	const root = rootFromArgs(args.filter((arg) => arg !== '--check'))
	const contract = loadContract(join(root, 'contract'))
	const published = JSON.parse(readFileSync(join(root, 'packages/mcp/package.json'), 'utf8'))
	const expected = generate(contract, published)
	if (args.includes('--check')) return report('gen --check', compare(expected, root))

	const changed = write(expected, root)
	for (const file of changed) console.log(file)
	console.log(`gen: ${changed.length} file(s) changed out of ${expected.size}`)
	for (const { file, what, value, limit } of measureContract(contract))
		console.log(`  ${file}: ${value} ${what}, ${limit} at most`)
}

if (isMain(import.meta)) {
	try {
		main(process.argv.slice(2))
	} catch (error) {
		if (!(error instanceof ContractError)) throw error
		console.error(error.message)
		process.exitCode = 1
	}
}
