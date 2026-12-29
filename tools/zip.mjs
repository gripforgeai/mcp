// Writes dist/zip/: the program as a ZIP that only needs Node.js, every dependency inside, and
// latest.json, which describes it. The same commit always gives the same bytes. The npm package, written
// by bundle.mjs, is another output: nothing here changes it.
// With --studio-window <program>, also the ZIP of the studio window for Linux, from the program already compiled.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { isBuiltin } from 'node:module'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { zipSync } from 'fflate'
import { buildProgram, COMMANDS } from './bundle.mjs'
import { checkContractOf } from './check-contract.mjs'
import { checkVersion, readRelease } from './check-release.mjs'
import { licencesText } from './lib/licences.mjs'
import { isMain } from './lib/report.mjs'
import { rustLicences } from './lib/rust-licences.mjs'
import { rootFromArgs } from './lib/tree.mjs'

/** The folder that the ZIP opens into: the same for every version, so the command of an agent keeps working. */
const FOLDER = 'gripforge-mcp'

/** Copied as they are: the name in the ZIP, then the original. */
const COPIES = {
	'manifest.json': 'generated/manifest.json',
	'README.md': 'packages/mcp/zip/README.md',
	'README.fr.md': 'packages/mcp/zip/README.fr.md',
	LICENSE: 'LICENSE'
}

/** The studio window, for the only system it is delivered for. */
const WINDOW = {
	system: 'linux-x64',
	target: 'x86_64-unknown-linux-gnu',
	source: 'apps/studio-window',
	/** The folder of its ZIP, and the program in it. packages/mcp/src/delivered-window.ts looks for them. */
	name: 'gripforge-studio-window',
	/** The version 2 of glibc that its README announces: 2.34. */
	glibc: 34,
	copies: {
		'README.md': 'packages/mcp/zip/studio-window/README.md',
		'README.fr.md': 'packages/mcp/zip/studio-window/README.fr.md',
		LICENSE: 'LICENSE'
	}
}

/**
 * The version of a build without a tag: `<next version>-dev.<date and time of the commit, UTC>.<commit>`.
 * @param {{ packageVersion: string, commit: string, date: Date }} options
 */
export function versionOf({ packageVersion, commit, date }) {
	const [, major, minor, patch, preview] = /^(\d+)\.(\d+)\.(\d+)(-)?/.exec(packageVersion)
	// After 1.2.3 comes a build of 1.2.4; 1.2.3-dev.0 is already on its way to 1.2.3.
	const next = `${major}.${minor}.${preview ? patch : Number(patch) + 1}`
	const minutes = date.toISOString().replace(/\D/g, '').slice(0, 12)
	return `${next}-dev.${minutes}.${commit.slice(0, 7)}`
}

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')

/** What is copied as it is, by name in the folder of a ZIP. */
const copiesOf = (root, copies) =>
	Object.fromEntries(
		Object.entries(copies).map(([name, original]) => [name, readFileSync(join(root, original))])
	)

/**
 * Refuses a tag when the repository is not ready for this version, or when its contract breaks a rule: the record of
 * the tools is read by the check of the contract. npm has its own conditions, not asked here.
 */
function requireReady(root, tag) {
	const findings = [...checkVersion(readRelease(root, tag)), ...checkContractOf(root)]
	if (findings.length === 0) return
	const list = findings.map(({ file, message }) => `${file}: ${message}`)
	throw new Error(`no ZIP for the tag "${tag}":\n${list.join('\n')}`)
}

/** The program and what goes with it, by name in the folder of the ZIP. */
async function filesOf(root) {
	const programs = {}
	const inputs = new Set()
	for (const [command, entry] of Object.entries(COMMANDS)) {
		// .mjs: there is no package.json next to it to say that it is a module.
		const name = `${command}.mjs`
		const { metafile, outputFiles } = await buildProgram(root, {
			entryPoints: [entry],
			outfile: name,
			write: false
		})
		const [output] = Object.values(metafile.outputs)
		const missing = output.imports.find(({ path, external }) => external && !isBuiltin(path))
		if (missing) throw new Error(`${missing.path} is not in the program`)
		for (const path of Object.keys(output.inputs)) inputs.add(path)
		programs[name] = outputFiles[0].contents
	}
	return {
		...programs,
		'THIRD-PARTY-LICENSES.txt': Buffer.from(licencesText(root, [...inputs])),
		...copiesOf(root, COPIES)
	}
}

/**
 * Refuses a program that would not start where its README says, or that tells who compiled it: the ZIP is public.
 * @param {Buffer} program
 */
export function checkWindowProgram(program) {
	const isElf64 = program.subarray(0, 6).equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46, 2, 1]))
	if (!isElf64 || program.length < 20 || program.readUInt16LE(18) !== 0x3e)
		throw new Error('the studio window must be a program for Linux x64')
	const text = program.toString('latin1')
	const needed = Math.max(
		...[...text.matchAll(/GLIBC.2\.(\d+)/g)].map(([, minor]) => Number(minor))
	)
	if (needed > WINDOW.glibc)
		throw new Error(
			`the studio window needs glibc 2.${needed}, and its README says 2.${WINDOW.glibc}: compile it on an older system`
		)
	if (/\/(?:home|Users)\/[\w.-]+\//.test(text))
		throw new Error(
			'the studio window holds the path of a home folder: compile it with RUSTFLAGS="--remap-path-prefix=$HOME=/build"'
		)
}

/**
 * @param {string} folder the one that the ZIP opens into
 * @param {Record<string, Uint8Array>} files by name in this folder
 * @param {(name: string) => import('fflate').ZipOptions} [optionsOf]
 */
function pack(folder, files, optionsOf = () => ({})) {
	return zipSync(
		Object.fromEntries(
			Object.keys(files)
				.sort()
				.map((name) => [`${folder}/${name}`, [files[name], optionsOf(name)]])
		),
		// A ZIP date has no time zone, and is written from the local one: this one is the same everywhere.
		{ level: 9, mtime: new Date(1980, 0, 1) }
	)
}

/** An ordinary file of Unix, with these rights. */
const unixMode = (mode) => ({ os: 3, attrs: ((0o100000 | mode) << 16) >>> 0 })

/**
 * @typedef {{ program: Buffer, licences: { crates: string, library: Uint8Array } }} StudioWindow
 * the program of the studio window, compiled, and the licences of what it holds
 */

/**
 * @param {string} root folder of the repository, compiled
 * @param {{ commit: string, date: Date, tag?: string, out?: string, studioWindow?: StudioWindow }} options
 * @returns {Promise<{ out: string, file: string, latest: any }>} `file`: the name of the ZIP in `out`
 */
export async function writeZip(
	root,
	{ commit, date, tag, out = join(root, 'dist/zip'), studioWindow }
) {
	const { version: packageVersion } = JSON.parse(
		readFileSync(join(root, 'packages/mcp/package.json'), 'utf8')
	)
	if (tag !== undefined) requireReady(root, tag)
	const version = tag === undefined ? versionOf({ packageVersion, commit, date }) : packageVersion
	const files = await filesOf(root)
	const file = `gripforge-mcp-${version}.zip`
	/** By variant, the name of its ZIP and its bytes. */
	const zips = {}
	if (studioWindow) {
		const { program, licences } = studioWindow
		checkWindowProgram(program)
		// The program of the first ZIP only trusts the window that was packed with it.
		const digests = { version, sha256: { [WINDOW.system]: sha256(program) } }
		files['studio-window.json'] = Buffer.from(`${JSON.stringify(digests, null, 2)}\n`)
		const contents = {
			[WINDOW.name]: program,
			'THIRD-PARTY-LICENSES.txt': Buffer.from(licences.crates),
			'RUST-LIBRARY-LICENSES.html': licences.library,
			...copiesOf(root, WINDOW.copies)
		}
		zips[`window-${WINDOW.system}`] = [
			`${WINDOW.name}-${version}-${WINDOW.system}.zip`,
			pack(WINDOW.name, contents, (name) => unixMode(name === WINDOW.name ? 0o755 : 0o644))
		]
	}
	const all = Object.entries({ mcp: [file, pack(FOLDER, files)], ...zips })
	const latest = {
		schema: 1,
		version,
		build: version,
		commit,
		// The date of the commit, not of the day: a second build must give the same file.
		built_at: date.toISOString(),
		variants: Object.fromEntries(
			all.map(([variant, [path, zip]]) => [
				variant,
				{ files: [{ path, size: zip.length, sha256: sha256(zip) }] }
			])
		)
	}
	rmSync(out, { recursive: true, force: true })
	mkdirSync(out, { recursive: true })
	for (const [, [path, zip]] of all) writeFileSync(join(out, path), zip)
	writeFileSync(join(out, 'latest.json'), `${JSON.stringify(latest, null, 2)}\n`)
	return { out, file, latest }
}

/** The commit of the repository. Refuses changes that are not committed: the ZIP would not be this commit. */
export function commitOf(root) {
	const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
	if (git('status', '--porcelain')) throw new Error('commit your changes first')
	const [commit, date] = git('log', '-1', '--format=%H %cI').split(' ')
	return { commit, date: new Date(date) }
}

if (isMain(import.meta)) {
	const { values } = parseArgs({
		options: { tag: { type: 'string' }, 'studio-window': { type: 'string' } }
	})
	const root = rootFromArgs([])
	const source = commitOf(root)
	const path = values['studio-window']
	const studioWindow =
		path === undefined
			? undefined
			: {
					program: readFileSync(resolve(path)),
					licences: rustLicences(join(root, WINDOW.source), {
						program: WINDOW.name,
						target: WINDOW.target
					})
				}
	const { out, latest } = await writeZip(root, { ...source, tag: values.tag, studioWindow })
	for (const { files } of Object.values(latest.variants))
		for (const { path } of files) console.log(join(out, path))
}
