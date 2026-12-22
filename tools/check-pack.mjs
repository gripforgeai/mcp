// Guard of the published package: `npm pack` must contain the files of pack-files.json, no more, no less.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isMain, report } from './lib/report.mjs'
import { rootFromArgs } from './lib/tree.mjs'

/** @typedef {import('./lib/report.mjs').Finding} Finding */

const PACKAGE = 'packages/mcp'

/** Files `npm pack` would put in the package. Nothing is written, nothing is sent. */
export function packedFiles(root) {
	const args = ['pack', '--dry-run', '--json', '--ignore-scripts', '--workspace', PACKAGE]
	const npm = process.env.npm_execpath
	const output = npm
		? execFileSync(process.execPath, [npm, ...args], { cwd: root, encoding: 'utf8' })
		: execFileSync('npm', args, { cwd: root, encoding: 'utf8' })
	// An array of packages, or an object keyed by package name in recent npm versions.
	const [pack] = Object.values(JSON.parse(output))
	return pack.files.map(({ path }) => path)
}

/**
 * @param {string[]} actual
 * @param {string[]} expected
 * @returns {Finding[]}
 */
export function comparePack(actual, expected) {
	const finding = (path, message) => ({ file: `${PACKAGE}/${path}`, rule: 'pack', message })
	return [
		...actual
			.filter((path) => !expected.includes(path))
			.map((path) => finding(path, 'would be published but is not in tools/pack-files.json')),
		...expected
			.filter((path) => !actual.includes(path))
			.map((path) => finding(path, 'expected in the package but absent: run "npm run build"'))
	]
}

/** @returns {Finding[]} */
export function compareLicense(root, packaged) {
	if (root === packaged) return []
	const message = 'must be the same text as the root LICENSE'
	return [{ file: `${PACKAGE}/LICENSE`, rule: 'license', message }]
}

if (isMain(import.meta)) {
	const root = rootFromArgs()
	const read = (path) => readFileSync(join(root, path), 'utf8')
	const expected = JSON.parse(read('tools/pack-files.json'))
	report('check-pack', [
		...comparePack(packedFiles(root), expected),
		...compareLicense(read('LICENSE'), read(`${PACKAGE}/LICENSE`))
	])
}
