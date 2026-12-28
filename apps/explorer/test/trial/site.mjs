// Three servers of this computer for the trial: the fake MCP server, a site that serves the built page and passes
// /mcp on to it, and an "outside" that nothing may reach. Each one writes down what it receives. The outside also
// counts the connections nobody wrote a request on, and listens for the datagrams a peer connection would send.
import { createSocket } from 'node:dgram'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { extname, join, normalize } from 'node:path'
import { fakeBackend } from '../root.mjs'

const TYPES = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.txt': 'text/plain; charset=utf-8'
}

async function listen(handler, onConnection) {
	const server = createServer(handler)
	if (onConnection) server.on('connection', onConnection)
	server.listen(0, '127.0.0.1')
	await once(server, 'listening')
	return {
		origin: `http://127.0.0.1:${server.address().port}`,
		close() {
			server.closeAllConnections()
			server.close()
		}
	}
}

const bodyOf = async (request) => {
	const chunks = []
	for await (const chunk of request) chunks.push(chunk)
	return Buffer.concat(chunks).toString('utf8')
}

/**
 * @param {object} options
 * @param {() => string} options.folder the built page
 * @param {Record<string, string[]>} options.keys scopes by key, for the fake server
 * @param {(studio: string) => Record<string, (input: any) => any>} options.answers by tool, given the origin of the studio
 */
export async function startSite({ folder, keys, answers }) {
	const { startFakeBackend, readManifest } = await fakeBackend()
	/** Every request the outside received: it must stay empty. */
	const outside = { hits: [], connections: [], datagrams: [] }
	const out = await listen(
		(request, response) => {
			outside.hits.push(`${request.method} ${request.url}`)
			response.writeHead(200, {
				'content-type': 'text/plain',
				'access-control-allow-origin': '*'
			})
			response.end('outside')
		},
		(socket) => outside.connections.push(`${socket.remoteAddress}:${socket.remotePort}`)
	)
	// Where a peer connection is told to ask for its address (STUN). An address of the computer that is not the
	// loopback, when there is one: a browser does not always send from the loopback.
	const datagrams = createSocket('udp4')
	datagrams.on('message', (message, from) =>
		outside.datagrams.push(`${message.length} bytes from ${from.address}`)
	)
	datagrams.bind(0, '0.0.0.0')
	await once(datagrams, 'listening')
	const own = Object.values(networkInterfaces())
		.flat()
		.find((found) => found?.family === 'IPv4' && found['internal'] === false)
	const stun = [own?.address, '127.0.0.1']
		.filter(Boolean)
		.map((address) => `stun:${address}:${datagrams.address().port}`)
	/** Where a studio opens: another origin than the page, and isolated by the headers of the real one. */
	const studio = await listen((request, response) => {
		response.writeHead(200, {
			'content-type': 'text/html',
			'cross-origin-opener-policy': 'same-origin',
			'cross-origin-embedder-policy': 'credentialless'
		})
		response.end('<!doctype html><title>Studio</title><h1>Studio of the trial</h1>')
	})
	const backend = await startFakeBackend({ keys, answers: answers(studio.origin) })
	/** What the page sent to the MCP server: the headers and the body of each request. */
	const sent = []
	const docs = []
	/** The bodies of the calls that the page gave up before their answer. */
	const givenUp = []
	/** What /mcp waits for before it answers: the trial sets it to hold a call, by its body. */
	const gate = {
		hold: /** @type {(body: string) => Promise<void> | undefined} */ (() => undefined)
	}
	/** Every path of the site that was asked for, but /mcp and the documentation. */
	const pages = []
	const site = await listen(async (request, response) => {
		const { pathname } = new URL(request.url, 'http://localhost')
		if (pathname === '/mcp') {
			const body = await bodyOf(request)
			sent.push({ method: request.method, headers: request.headers, body })
			response.on('close', () => response.writableFinished || givenUp.push(body))
			const headers = new Headers()
			for (const [name, value] of Object.entries(request.headers))
				if (!['host', 'connection', 'content-length'].includes(name))
					headers.set(name, String(value))
			const answer = await fetch(backend.url, {
				method: request.method,
				headers,
				body: request.method === 'POST' ? body : undefined
			})
			await gate.hold(body)
			response.writeHead(answer.status, {
				'content-type': answer.headers.get('content-type') ?? 'text/plain',
				...(answer.headers.get('mcp-session-id')
					? { 'mcp-session-id': answer.headers.get('mcp-session-id') }
					: {})
			})
			return response.end(await answer.text())
		}
		if (pathname.startsWith('/mcp-docs/')) {
			docs.push(pathname)
			response.writeHead(200, { 'content-type': 'text/html' })
			return response.end('<!doctype html><title>Documentation</title>')
		}
		if (pathname === '/policy-probe') {
			// An empty page whose policy comes as a header: the trial measures what that policy does alone.
			response.writeHead(200, {
				'content-type': 'text/html',
				'content-security-policy': "webrtc 'block'"
			})
			return response.end('<!doctype html><title>Probe</title>')
		}
		pages.push(pathname)
		const file = normalize(pathname === '/' ? '/index.html' : pathname)
		try {
			const content = readFileSync(join(folder(), file))
			response.writeHead(200, {
				'content-type': TYPES[extname(file)] ?? 'application/octet-stream'
			})
			response.end(content)
		} catch {
			response.writeHead(404).end()
		}
	})
	return {
		origin: site.origin,
		studio: studio.origin,
		outside: { origin: out.origin, stun, ...outside },
		sent,
		gate,
		givenUp,
		docs,
		pages,
		manifest: readManifest(),
		async close() {
			site.close()
			out.close()
			datagrams.close()
			studio.close()
			await backend.close()
		}
	}
}
