// studio_open with the real program of apps/studio-window and a real browser, on a page of this computer.
// GRIPFORGE_STUDIO_WINDOW is the path of the program. It opens a window for a moment.
// With the path of a client taken out of its ZIP, that one is started, and finds the window delivered next to it by itself.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:http'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { readManifest, startFakeBackend } from '#support/fake-backend/index.mjs'
import { connectProgram } from '#support/mcp-client.mjs'

const [, , unzipped] = process.argv
if (unzipped) delete process.env.GRIPFORGE_STUDIO_WINDOW

const processes = () =>
	execFileSync('ps', ['-ww', '-eo', 'pid=,args='], { encoding: 'utf8', maxBuffer: 2 ** 26 })
const isOpen = () => processes().includes('--url-stdin --close-with-stdin')

test(
	'a real window shows the page, and closes with the client',
	{ timeout: 120_000 },
	async (t) => {
		const visits = []
		const site = createServer((request, response) => {
			visits.push(request.url)
			response.writeHead(200, { 'content-type': 'text/html' })
			response.end('<!doctype html><title>GripForge</title><h1>Studio window trial</h1>')
		}).listen(0, '127.0.0.1')
		await once(site, 'listening')
		t.after(() => {
			site.closeAllConnections()
			site.close()
		})
		const real = readManifest()
		const manifest = {
			...real,
			tools: real.tools.map((tool) => ({ ...tool, availability: 'stable' }))
		}
		const answer = {
			job: { id: 'stu_1', kind: 'studio', status: 'waiting_user', progress: null },
			url: `http://127.0.0.1:${site.address().port}/embed?token=SECRET`,
			opened: 'link',
			expires_at: '2026-12-23T10:00:00Z',
			warnings: []
		}
		const backend = await startFakeBackend({ manifest, answers: { studio_open: () => answer } })
		t.after(() => backend.close())
		const { client, journal } = await connectProgram(t, {
			// As a client that passes on the variables of the graphical session.
			env: {
				...process.env,
				GRIPFORGE_API_URL: backend.url,
				GRIPFORGE_API_KEY: ['gf', 'test', 'only'].join('_')
			},
			manifest,
			program: unzipped
		})
		const call = { name: 'studio_open', arguments: { asset_id: 'a' } }
		const { structuredContent } = await client.callTool(call)
		console.log(JSON.stringify(structuredContent))
		assert.deepEqual(structuredContent, { ...answer, opened: 'window' })
		// The window may be there before its page.
		for (let i = 0; i < 300 && visits.length === 0; i++) await setTimeout(100)
		assert.ok(visits.includes('/embed?token=SECRET'))
		assert.ok(isOpen())
		assert.ok(!processes().includes('token=SECRET'), 'the address is in the list of processes')
		assert.ok(!journal().includes('SECRET'))
		await client.close()
		for (let i = 0; i < 100 && isOpen(); i++) await setTimeout(100)
		assert.ok(!isOpen(), 'the window outlives the client')
		console.log('window closed with the client')
	}
)
