// The program of the ZIP, started as an agent starts it, from a folder that holds nothing else.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { toolListEntry } from '@gripforgeai/mcp-contract'
import { unzipSync } from 'fflate'
import { manifestOf, readTool, spendingTool } from '#support/contract.mjs'
import { readManifest, startFakeBackend } from '#support/fake-backend/index.mjs'
import { fakeStudioWindow, loaded, OPENED } from '#support/fake-studio-window.mjs'
import { connectProgram, fakeScreen, REVISIONS, toolsOfProgram } from '#support/mcp-client.mjs'
import { rootFromArgs } from '#tools/lib/tree.mjs'
import { writeZip } from '#tools/zip.mjs'

const KEY = ['gf', 'test', 'only'].join('_')
const manifest = { ...manifestOf([readTool(), spendingTool()]), errors: readManifest().errors }

/** @returns {Promise<string>} the program, once the ZIP is opened in an empty folder */
async function unzipped(t) {
	const folder = mkdtempSync(join(tmpdir(), 'gripforge-unzipped-'))
	t.after(() => rmSync(folder, { recursive: true, force: true }))
	const out = join(folder, 'out')
	const { file } = await writeZip(rootFromArgs([]), {
		commit: '0'.repeat(40),
		date: new Date(0),
		out
	})
	for (const [name, content] of Object.entries(unzipSync(readFileSync(join(out, file))))) {
		mkdirSync(dirname(join(folder, name)), { recursive: true })
		writeFileSync(join(folder, name), content)
	}
	const program = join(folder, 'gripforge-mcp/gripforge-mcp.mjs')
	// Otherwise the test would prove nothing: a folder above could hold the dependencies.
	assert.throws(
		() => createRequire(program).resolve('@modelcontextprotocol/server'),
		/Cannot find module/
	)
	return program
}

for (const revision of Object.keys(REVISIONS)) {
	test(`${revision}: the ZIP starts as it is, without a key`, async (t) => {
		const program = await unzipped(t)
		const { client } = await connectProgram(t, { program, revision })
		assert.equal(client.getInstructions(), readManifest().instructions)
		const served = toolsOfProgram(readManifest())
		assert.ok(served.length > 0)
		assert.deepEqual((await client.listTools()).tools, served.map(toolListEntry))
	})

	test(`${revision}: the ZIP lists its tools without a key, and passes a call on with one`, async (t) => {
		const program = await unzipped(t)
		writeFileSync(join(dirname(program), 'manifest.json'), JSON.stringify(manifest))
		const backend = await startFakeBackend({ manifest, keys: { [KEY]: ['read'] } })
		t.after(() => backend.close())
		const env = { GRIPFORGE_API_URL: backend.url }

		const { client: stranger } = await connectProgram(t, { program, manifest, env, revision })
		assert.deepEqual((await stranger.listTools()).tools, manifest.tools.map(toolListEntry))

		const withKey = { ...env, GRIPFORGE_API_KEY: KEY }
		const { client } = await connectProgram(t, {
			program,
			manifest,
			env: withKey,
			revision
		})
		const result = await client.callTool({ name: 'asset_get', arguments: { asset_id: 'a' } })
		assert.deepEqual(result.structuredContent, { size: 3 })
	})
}

/** Calls studio_open with a window next to the program. `digest`: what the program knows of it, null for nothing. */
async function openBeside(t, { digest, chosen }) {
	const window = fakeStudioWindow(t, { lines: [OPENED, loaded()], stays: true })
	const program = await unzipped(t)
	const folder = join(dirname(dirname(program)), 'gripforge-studio-window')
	mkdirSync(folder)
	symlinkSync(window.path, join(folder, 'gripforge-studio-window'))
	const right = createHash('sha256').update(readFileSync(window.path)).digest('hex')
	const system = `${process.platform}-${process.arch}`
	if (digest !== null)
		writeFileSync(
			join(dirname(program), 'studio-window.json'),
			JSON.stringify({ version: '1.0.0', sha256: { [system]: digest ?? right } })
		)
	const real = readManifest()
	const answer = {
		job: { id: 'stu_1', kind: 'studio', status: 'waiting_user', progress: null },
		url: 'https://embed.gripforge.ai/embed/studio/a/',
		opened: 'link',
		expires_at: '2026-12-23T10:00:00Z',
		warnings: []
	}
	const backend = await startFakeBackend({
		manifest: real,
		keys: { [KEY]: ['read', 'write'] },
		answers: { studio_open: () => answer }
	})
	t.after(() => backend.close())
	const env = {
		DISPLAY: await fakeScreen(),
		GRIPFORGE_API_URL: backend.url,
		GRIPFORGE_API_KEY: KEY,
		...(chosen && { GRIPFORGE_STUDIO_WINDOW: window.path })
	}
	const { client } = await connectProgram(t, { program, env })
	const call = { name: 'studio_open', arguments: { asset_id: 'a' } }
	const { structuredContent: output } = await client.callTool(call)
	return { output, started: window.journal().length > 0 }
}

test('the window delivered with the program opens', async (t) => {
	const { output, started } = await openBeside(t, {})
	assert.deepEqual([output.opened, output.warnings, started], ['window', [], true])
})

for (const [name, digest, reason] of [
	['another file', '0'.repeat(64), /not the one of this version/],
	['a window that the program does not know', null, /came without a studio window/]
])
	test(`${name} is not started: the link is given, with the reason`, async (t) => {
		const { output, started } = await openBeside(t, { digest })
		assert.deepEqual([output.opened, started], ['link', false])
		assert.equal(output.warnings.at(-1).code, 'studio.window_failed')
		assert.match(output.warnings.at(-1).message, reason)
	})

test('the window that the user chose is started, whatever the program knows', async (t) => {
	const { output, started } = await openBeside(t, { digest: '0'.repeat(64), chosen: true })
	assert.deepEqual([output.opened, started], ['window', true])
})
