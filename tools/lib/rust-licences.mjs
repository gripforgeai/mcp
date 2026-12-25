// The licences of the code that Cargo puts in a program: its crates, and the standard library of Rust.
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { formatLicences } from './licences.mjs'

/** `LICENSE-MIT`, `UNLICENSE`, `COPYRIGHT`, `LICENSE-Apache-2.0_WITH_LLVM-exception`, but no source file. */
const LICENCE_FILE = /^(?:(?:un)?licen[cs]e|copying|copyright|notice)(?:[-_.].*)?$/i
const SOURCE_FILE = /\.(?:rs|c|h|html)$/i

/**
 * The crates that a program is made of. Those that only test it or build it are left out.
 * @param {any} metadata what `cargo metadata` says
 * @returns {{ name: string, version: string, license: string | null, folder: string }[]} sorted
 */
export function linkedCrates({ packages, resolve }) {
	const nodes = new Map(resolve.nodes.map((node) => [node.id, node]))
	const reached = new Set([resolve.root])
	// A set also gives what is added while it is read.
	for (const id of reached)
		for (const { pkg, dep_kinds: kinds } of nodes.get(id).deps)
			if (kinds.some(({ kind }) => kind === null)) reached.add(pkg)
	reached.delete(resolve.root)
	return packages
		.filter(({ id }) => reached.has(id))
		.map(({ name, version, license, manifest_path: manifest }) => ({
			name,
			version,
			license,
			folder: dirname(manifest)
		}))
		.sort((a, b) => (`${a.name}@${a.version}` < `${b.name}@${b.version}` ? -1 : 1))
}

/** The text that goes with the program: each crate, then its licences as they are. */
export function crateLicences(program, metadata) {
	return formatLicences(
		program,
		linkedCrates(metadata).map(({ name, version, license, folder }) => {
			const files = readdirSync(folder, { withFileTypes: true })
				.filter((file) => file.isFile() && LICENCE_FILE.test(file.name))
				.map((file) => file.name)
				.filter((file) => !SOURCE_FILE.test(file))
			return {
				name: `${name} ${version}`,
				license,
				texts: files.sort().map((file) => readFileSync(join(folder, file), 'utf8'))
			}
		})
	)
}

/**
 * Asks Cargo, with the toolchain that the folder of the program pins. Cargo may download the sources of a crate.
 * @param {string} folder the one of Cargo.toml
 * @param {{ program: string, target: string }} options
 * @returns {{ crates: string, library: Buffer }} `library`: the page that Rust gives with its standard library
 */
export function rustLicences(folder, { program, target }) {
	const run = (command, ...args) =>
		execFileSync(command, args, {
			cwd: folder,
			encoding: 'utf8',
			maxBuffer: 64 * 1024 * 1024,
			stdio: ['ignore', 'pipe', 'inherit']
		})
	const metadata = JSON.parse(
		run('cargo', 'metadata', '--format-version=1', '--locked', `--filter-platform=${target}`)
	)
	const sysroot = run('rustc', '--print', 'sysroot').trim()
	return {
		crates: crateLicences(program, metadata),
		library: readFileSync(join(sysroot, 'share/doc/rust/COPYRIGHT-library.html'))
	}
}
