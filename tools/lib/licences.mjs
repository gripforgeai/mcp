// The licences of the public packages whose code ends up in a bundle, and the text that gathers licences.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const LICENCE_FILE = /^(?:licen[cs]e|notice|copying)(?:\.(?:md|txt))?$/i
/** The folder of a package, in the path of one of its files. */
const PACKAGE_FOLDER = /^.*node_modules\/(?:@[^/]+\/)?[^/]+/
/** The mark that a build leaves in front of a file it copied: `//#region …/node_modules/<name>/…`. */
const COPIED_FILE = /^\s*\/\/#region \S*node_modules\/((?:@[^/\s]+\/)?[^/\s]+)\//gm

/**
 * The packages that the files of a bundle come from, and those whose code was copied into these files:
 * the MCP SDK carries some, which no lock file mentions.
 * @param {string} root folder of the repository
 * @param {string[]} inputs paths of the files, from the root
 * @returns {{ name: string, folder: string }[]} sorted, one per name and version
 */
export function bundledPackages(root, inputs) {
	const folders = new Set()
	const copied = new Set()
	for (const path of inputs) {
		const folder = PACKAGE_FOLDER.exec(path)?.[0]
		if (!folder) continue
		folders.add(folder)
		const text = readFileSync(join(root, path), 'utf8')
		for (const [, name] of text.matchAll(COPIED_FILE)) copied.add(name)
	}
	const found = new Map([...folders].sort().map((folder) => [identify(root, folder), folder]))
	const names = new Set([...folders].map((folder) => nameOf(folder)))
	for (const name of [...copied].sort()) {
		if (names.has(name)) continue
		const folder = `node_modules/${name}`
		if (!existsSync(join(root, folder)))
			throw new Error(`the code of ${name} is embedded: install it, for its licence`)
		found.set(identify(root, folder), folder)
	}
	return [...found.values()]
		.map((folder) => ({ name: nameOf(folder), folder }))
		.sort((a, b) => (a.name + a.folder < b.name + b.folder ? -1 : 1))
}

const nameOf = (folder) => folder.split('node_modules/').at(-1)

function identify(root, folder) {
	const { name, version } = JSON.parse(readFileSync(join(root, folder, 'package.json'), 'utf8'))
	return `${name}@${version}`
}

/**
 * The text that goes with the bundle: each package, then its licence as it is.
 * @param {string} root
 * @param {string[]} inputs
 */
export function licencesText(root, inputs) {
	return formatLicences(
		'gripforge-mcp.mjs',
		bundledPackages(root, inputs).map(({ name, folder }) => ({
			name,
			license: JSON.parse(readFileSync(join(root, folder, 'package.json'), 'utf8')).license,
			texts: readdirSync(join(root, folder))
				.filter((file) => LICENCE_FILE.test(file))
				.sort()
				.map((file) => readFileSync(join(root, folder, file), 'utf8'))
		}))
	)
}

/**
 * @param {string} program the file that holds the code
 * @param {{ name: string, license: string | null, texts: string[] }[]} packages
 */
export function formatLicences(program, packages) {
	const line = '='.repeat(80)
	const parts = packages.map(({ name, license, texts }) => {
		if (texts.length === 0) throw new Error(`${name} has no licence file`)
		const text = texts.map((one) => one.trim()).join('\n\n')
		return `${line}\n${name} (${license})\n${line}\n\n${text}\n`
	})
	const intro = `${program} contains code of these packages, each under its own licence.\n`
	// Some licences come with the line endings of Windows.
	return [intro, ...parts].join('\n').replaceAll('\r\n', '\n')
}
