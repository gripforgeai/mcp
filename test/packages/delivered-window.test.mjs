import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import { deliveredWindow } from '#mcp/delivered-window.js'

const digest = createHash('sha256').update('the window').digest('hex')

/** The two folders, side by side, as the two ZIP give them. */
function installed(t, { window, digests }) {
	const folder = mkdtempSync(join(tmpdir(), 'gripforge-delivered-'))
	t.after(() => rmSync(folder, { recursive: true, force: true }))
	mkdirSync(join(folder, 'gripforge-mcp'))
	mkdirSync(join(folder, 'gripforge-studio-window'))
	const program = join(folder, 'gripforge-studio-window/gripforge-studio-window')
	if (window !== undefined) writeFileSync(program, window)
	if (digests !== undefined)
		writeFileSync(join(folder, 'gripforge-mcp/studio-window.json'), digests)
	const url = pathToFileURL(join(folder, 'gripforge-mcp/gripforge-mcp.mjs')).href
	return { delivered: deliveredWindow(url, 'linux-x64'), program }
}

const digests = JSON.stringify({ version: '1.0.0', sha256: { 'linux-x64': digest } })

test('the window packed with this version is accepted, next to the folder of the program', async (t) => {
	const { delivered, program } = installed(t, { window: 'the window', digests })
	assert.equal(delivered.program, program)
	assert.equal(await delivered.refusal(), null)
})

test('another file is refused, even when it changes after a first look', async (t) => {
	const { delivered, program } = installed(t, { window: 'the window', digests })
	assert.equal(await delivered.refusal(), null)
	writeFileSync(program, 'another window')
	assert.equal(await delivered.refusal(), 'different')
})

test('without a digest for this system, nothing is trusted', async (t) => {
	for (const text of [
		undefined,
		'',
		'null',
		'{}',
		'{"sha256":{"other-x64":"0"}}',
		'{"sha256":{"linux-x64":1}}'
	]) {
		const { delivered } = installed(t, { window: 'the window', digests: text })
		assert.equal(await delivered.refusal(), 'unknown', text)
	}
})

test('a window that is not there is said to be missing', async (t) => {
	const { delivered } = installed(t, { digests })
	assert.equal(await delivered.refusal(), 'missing')
})
