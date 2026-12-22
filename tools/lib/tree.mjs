import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'

/** @typedef {{ path: string, text: string | null, link?: boolean }} RepoFile text is null for a binary file */

/** Repository root to check: `--root <folder>`, or this repository. */
export function rootFromArgs(args = process.argv.slice(2)) {
	const { values } = parseArgs({ args, options: { root: { type: 'string' } } })
	return (
		values.root ??
		execFileSync('git', ['rev-parse', '--show-toplevel'], {
			cwd: import.meta.dirname,
			encoding: 'utf8'
		}).trimEnd()
	)
}

/** @returns {RepoFile} */
export function fileFrom(path, buffer) {
	return { path, text: buffer.includes(0) ? null : buffer.toString('utf8') }
}

/**
 * Every file Git tracks or would add: what is about to become public, without build output.
 * @returns {RepoFile[]}
 */
export function readTree(root) {
	const list = execFileSync(
		'git',
		['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
		{ cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
	)
	return [...new Set(list.split('\0').filter(Boolean))]
		.filter((path) => existsSync(join(root, path)) || isLink(join(root, path)))
		.sort()
		.map((path) =>
			isLink(join(root, path))
				? { path, text: '', link: true }
				: fileFrom(path, readFileSync(join(root, path)))
		)
}

function isLink(path) {
	return lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink() ?? false
}
