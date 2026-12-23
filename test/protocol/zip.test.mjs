// The program of the ZIP, started as an agent starts it, from a folder that holds nothing else.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { toolListEntry } from '@gripforgeai/mcp-contract'
import { unzipSync } from 'fflate'
import { manifestOf, readTool, spendingTool } from '#support/contract.mjs'
import { readManifest, startFakeBackend } from '#support/fake-backend/index.mjs'
import { connectProgram, REVISIONS } from '#support/mcp-client.mjs'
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
		const served = readManifest().tools.filter(({ availability }) => availability !== 'planned')
		assert.deepEqual((await client.listTools()).tools, served.map(toolListEntry))
	})

	test(`${revision}: the ZIP lists its tools without a key, and passes a call on with one`, async (t) => {
		const program = await unzipped(t)
		writeFileSync(join(dirname(program), 'manifest.json'), JSON.stringify(manifest))
		const backend = await startFakeBackend({ manifest, keys: { [KEY]: ['read'] } })
		t.after(() => backend.close())
		const env = { GRIPFORGE_API_URL: backend.url }

		const { client: stranger } = await connectProgram(t, { program, env, revision })
		assert.deepEqual((await stranger.listTools()).tools, manifest.tools.map(toolListEntry))

		const withKey = { ...env, GRIPFORGE_API_KEY: KEY }
		const { client } = await connectProgram(t, { program, env: withKey, revision })
		const result = await client.callTool({ name: 'asset_get', arguments: { asset_id: 'a' } })
		assert.deepEqual(result.structuredContent, { size: 3 })
	})
}
