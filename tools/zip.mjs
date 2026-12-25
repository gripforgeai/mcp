// Writes dist/zip/: the program as a ZIP that only needs Node.js, every dependency inside, and
// latest.json, which describes it. The same commit always gives the same bytes. The npm package, written
// by bundle.mjs, is another output: nothing here changes it.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { isBuiltin } from 'node:module'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { zipSync } from 'fflate'
import { buildProgram } from './bundle.mjs'
import { checkVersion, readRelease } from './check-release.mjs'
import { licencesText } from './lib/licences.mjs'
import { isMain } from './lib/report.mjs'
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

/** Refuses a tag when the repository is not ready for this version. npm has its own conditions, not asked here. */
function requireReady(root, tag) {
	const findings = checkVersion(readRelease(root, tag))
	if (findings.length === 0) return
	const list = findings.map(({ file, message }) => `${file}: ${message}`)
	throw new Error(`no ZIP for the tag "${tag}":\n${list.join('\n')}`)
}

/** The program and what goes with it, by name in the folder of the ZIP. */
async function filesOf(root) {
	const { metafile, outputFiles } = await buildProgram(root, {
		// .mjs: there is no package.json next to it to say that it is a module.
		outfile: 'gripforge-mcp.mjs',
		write: false
	})
	const [{ inputs, imports }] = Object.values(metafile.outputs)
	const missing = imports.find(({ path, external }) => external && !isBuiltin(path))
	if (missing) throw new Error(`${missing.path} is not in the program`)
	return {
		'gripforge-mcp.mjs': outputFiles[0].contents,
		'THIRD-PARTY-LICENSES.txt': Buffer.from(licencesText(root, Object.keys(inputs))),
		...Object.fromEntries(
			Object.entries(COPIES).map(([name, original]) => [
				name,
				readFileSync(join(root, original))
			])
		)
	}
}

/**
 * @param {string} root folder of the repository, compiled
 * @param {{ commit: string, date: Date, tag?: string, out?: string }} options
 * @returns {Promise<{ out: string, file: string, latest: object }>} `file`: the name of the ZIP in `out`
 */
export async function writeZip(root, { commit, date, tag, out = join(root, 'dist/zip') }) {
	const { version: packageVersion } = JSON.parse(
		readFileSync(join(root, 'packages/mcp/package.json'), 'utf8')
	)
	if (tag !== undefined) requireReady(root, tag)
	const version = tag === undefined ? versionOf({ packageVersion, commit, date }) : packageVersion
	const files = await filesOf(root)
	const zip = zipSync(
		Object.fromEntries(
			Object.keys(files)
				.sort()
				.map((name) => [`${FOLDER}/${name}`, files[name]])
		),
		// A ZIP date has no time zone, and is written from the local one: this one is the same everywhere.
		{ level: 9, mtime: new Date(1980, 0, 1) }
	)
	const file = `gripforge-mcp-${version}.zip`
	const latest = {
		schema: 1,
		version,
		build: version,
		commit,
		// The date of the commit, not of the day: a second build must give the same file.
		built_at: date.toISOString(),
		variants: {
			mcp: {
				files: [
					{
						path: file,
						size: zip.length,
						sha256: createHash('sha256').update(zip).digest('hex')
					}
				]
			}
		}
	}
	rmSync(out, { recursive: true, force: true })
	mkdirSync(out, { recursive: true })
	writeFileSync(join(out, file), zip)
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
	const { values } = parseArgs({ options: { tag: { type: 'string' } } })
	const root = rootFromArgs([])
	const { out, file } = await writeZip(root, { ...commitOf(root), tag: values.tag })
	console.log(join(out, file))
}
