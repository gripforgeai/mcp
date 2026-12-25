import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { strFromU8, unzipSync } from 'fflate'
import { bundledPackages, licencesText } from '#tools/lib/licences.mjs'
import { rootFromArgs } from '#tools/lib/tree.mjs'
import { commitOf, versionOf, writeZip } from '#tools/zip.mjs'

const root = rootFromArgs([])
const commit = 'abcdef0123456789abcdef0123456789abcdef01'
const date = new Date('2026-01-02T03:04:05Z')

function folder(t, files = {}) {
	const path = mkdtempSync(join(tmpdir(), 'gripforge-zip-'))
	t.after(() => rmSync(path, { recursive: true, force: true }))
	for (const [name, text] of Object.entries(files)) {
		mkdirSync(dirname(join(path, name)), { recursive: true })
		writeFileSync(join(path, name), text)
	}
	return path
}

test('a build without a tag has a dated version, after the last one', () => {
	const version = (packageVersion) => versionOf({ packageVersion, commit, date })
	assert.equal(version('1.0.0-dev.0'), '1.0.0-dev.202601020304.abcdef0')
	assert.equal(version('1.0.9'), '1.0.10-dev.202601020304.abcdef0')
})

/** A small repository that is ready for version 1.2.3, except for what `changes` replaces. */
function ready(t, changes = {}) {
	const json = {
		'packages/mcp/package.json': { version: '1.2.3', private: true },
		'server.json': { version: '1.2.3', packages: [{ version: '1.2.3' }] },
		'contract/released.json': { version: '1.2.3', tools: [] },
		'tools/contract-awaited.json': [],
		'generated/manifest.json': { tools: [] },
		...changes
	}
	return folder(t, {
		'packages/mcp/dist/bin.js': "console.log('program')\n",
		'packages/mcp/zip/README.md': 'read me',
		'packages/mcp/zip/README.fr.md': 'lisez-moi',
		LICENSE: 'licence',
		...Object.fromEntries(
			Object.entries(json).map(([path, value]) => [path, JSON.stringify(value)])
		)
	})
}

test('a tag gives the version of the package, even one that npm would refuse', async (t) => {
	const path = ready(t)
	const { file, latest } = await writeZip(path, { commit, date, tag: 'v1.2.3' })
	assert.equal(file, 'gripforge-mcp-1.2.3.zip')
	assert.equal(latest.version, '1.2.3')
	assert.equal(latest.build, '1.2.3')
	assert.deepEqual(readdirSync(join(path, 'dist/zip')).sort(), [file, 'latest.json'])
})

test('a tag is refused when a file does not follow, and nothing is written', async (t) => {
	const late = { version: '1.2.2', packages: [{ version: '1.2.2' }] }
	const preview = '1.2.3-dev.0'
	for (const [changes, tag, message] of [
		[{}, 'v1.2.4', /the tag must be v1\.2\.3/],
		[{}, '1.2.3', /the tag must be v1\.2\.3/],
		[{}, '', /the tag must be v1\.2\.3/],
		[{ 'server.json': late }, 'v1.2.3', /server\.json: every version must be 1\.2\.3/],
		[{ 'contract/released.json': { version: null } }, 'v1.2.3', /contract\/released\.json/],
		[{ 'tools/contract-awaited.json': ['asset_get'] }, 'v1.2.3', /contract-awaited\.json/],
		[
			{ 'packages/mcp/package.json': { version: preview } },
			`v${preview}`,
			/is not a release version/
		]
	]) {
		const path = ready(t, changes)
		await assert.rejects(writeZip(path, { commit, date, tag }), message)
		assert.equal(existsSync(join(path, 'dist')), false)
	}
})

test('a build without a tag does not ask for a version that is ready', async (t) => {
	const path = ready(t, { 'contract/released.json': { version: null } })
	const { latest } = await writeZip(path, { commit, date })
	assert.equal(latest.version, '1.2.4-dev.202601020304.abcdef0')
})

test('the ZIP holds the expected files, and latest.json describes it', async (t) => {
	const out = join(folder(t), 'zip')
	const { file, latest } = await writeZip(root, { commit, date, out })
	assert.deepEqual(readdirSync(out).sort(), [file, 'latest.json'].sort())
	assert.deepEqual(JSON.parse(readFileSync(join(out, 'latest.json'), 'utf8')), latest)

	const zip = readFileSync(join(out, file))
	const sha256 = createHash('sha256').update(zip).digest('hex')
	assert.equal(file, `gripforge-mcp-${latest.version}.zip`)
	assert.deepEqual(latest, {
		schema: 1,
		version: latest.version,
		build: latest.version,
		commit,
		built_at: '2026-01-02T03:04:05.000Z',
		variants: { mcp: { files: [{ path: file, size: zip.length, sha256 }] } }
	})

	const files = unzipSync(zip)
	assert.deepEqual(Object.keys(files), [
		'gripforge-mcp/LICENSE',
		'gripforge-mcp/README.fr.md',
		'gripforge-mcp/README.md',
		'gripforge-mcp/THIRD-PARTY-LICENSES.txt',
		'gripforge-mcp/gripforge-mcp.mjs',
		'gripforge-mcp/manifest.json'
	])
	for (const [name, original] of [
		['LICENSE', 'LICENSE'],
		['manifest.json', 'generated/manifest.json']
	])
		assert.equal(
			strFromU8(files[`gripforge-mcp/${name}`]),
			readFileSync(join(root, original), 'utf8')
		)
	const licences = strFromU8(files['gripforge-mcp/THIRD-PARTY-LICENSES.txt'])
	// The last two are not dependencies: the MCP SDK carries a copy of them.
	for (const name of [
		'@modelcontextprotocol/client',
		'zod',
		'fast-uri',
		'ajv-formats',
		'content-type'
	])
		assert.match(licences, new RegExp(`^${name} \\(`, 'm'))
})

test('the same commit gives the same bytes, in another time zone too', async (t) => {
	const zone = process.env.TZ
	t.after(() => (zone === undefined ? delete process.env.TZ : (process.env.TZ = zone)))
	const build = async (name) => {
		process.env.TZ = name
		const out = folder(t)
		const { file } = await writeZip(root, { commit, date, out })
		return [file, 'latest.json'].map((path) => readFileSync(join(out, path)))
	}
	assert.deepEqual(await build('Pacific/Auckland'), await build('America/Los_Angeles'))
})

test('a previous build leaves nothing behind', async (t) => {
	const out = folder(t, { 'gripforge-mcp-0.0.1.zip': 'old', 'build.log': 'old' })
	const { file } = await writeZip(root, { commit, date, out })
	assert.deepEqual(readdirSync(out).sort(), [file, 'latest.json'].sort())
})

const installed = (name, more = {}) => ({
	[`node_modules/${name}/package.json`]: JSON.stringify({
		name,
		version: '1.0.0',
		license: 'MIT'
	}),
	[`node_modules/${name}/index.js`]: '',
	...more
})

test('a package copied into another one is found, and must be installed', (t) => {
	const inputs = ['packages/mcp/dist/bin.js', 'node_modules/outer/index.js']
	const copied =
		'//#region node_modules/.pnpm/@some+inner@2.0.0/node_modules/@some/inner/index.js\n'
	const outer = installed('outer', { 'node_modules/outer/index.js': copied })
	assert.throws(() => bundledPackages(folder(t, outer), inputs), /@some\/inner is embedded/)
	const names = bundledPackages(folder(t, { ...outer, ...installed('@some/inner') }), inputs)
	assert.deepEqual(
		names.map(({ name }) => name),
		['@some/inner', 'outer']
	)
})

test('a package without a licence file is refused', (t) => {
	const inputs = ['node_modules/outer/index.js']
	assert.throws(() => licencesText(folder(t, installed('outer')), inputs), /no licence file/)
	const licence = { 'node_modules/outer/LICENSE.md': 'Free\r\nfor all\r\n' }
	assert.match(licencesText(folder(t, installed('outer', licence)), inputs), /Free\nfor all\n$/)
})

test('the commit and its date are read, and changes that are not committed are refused', (t) => {
	const path = folder(t, { file: 'one' })
	const git = (...args) => execFileSync('git', args, { cwd: path, encoding: 'utf8' }).trim()
	git('init', '--quiet')
	git('add', 'file')
	const author = ['-c', 'user.name=test', '-c', 'user.email=', '-c', 'commit.gpgsign=false']
	git(...author, 'commit', '--quiet', '-m', 'one')
	const seconds = Number(git('log', '-1', '--format=%ct'))
	assert.deepEqual(commitOf(path), {
		commit: git('rev-parse', 'HEAD'),
		date: new Date(seconds * 1000)
	})
	writeFileSync(join(path, 'other'), 'two')
	assert.throws(() => commitOf(path), /commit your changes/)
})
