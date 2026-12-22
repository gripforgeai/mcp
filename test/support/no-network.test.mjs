import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import dgram from 'node:dgram'
import dns from 'node:dns'
import { once } from 'node:events'
import http from 'node:http'
import net from 'node:net'
import test from 'node:test'

const OUTSIDE = '192.0.2.1' // reserved for documentation: nothing answers there
const BLOCKED = /Network blocked in tests/

test('a connection to the outside is blocked', async () => {
	assert.throws(() => net.connect(443, OUTSIDE), BLOCKED)
	assert.throws(() => net.connect({ host: OUTSIDE, port: 443 }), BLOCKED)
	await assert.rejects(fetch('http://192.0.2.1/'), (error) => BLOCKED.test(error.cause?.message))
})

test('a name lookup and a datagram to the outside are blocked', async () => {
	assert.throws(() => dns.lookup('gripforge.ai', () => {}), BLOCKED)
	assert.throws(() => dns.promises.resolve4('gripforge.ai'), BLOCKED)
	const socket = dgram.createSocket('udp4')
	assert.throws(() => socket.send('x', 53, OUTSIDE), BLOCKED)
	socket.close()
})

test('the loopback stays reachable', async () => {
	const server = http.createServer((_, response) => response.end('ok')).listen(0, '127.0.0.1')
	await once(server, 'listening')
	const { port } = server.address()
	for (const url of [`http://127.0.0.1:${port}/`, `http://localhost:${port}/`]) {
		const response = await fetch(url)
		assert.equal(await response.text(), 'ok')
	}
	server.close()
})

test('a credential cannot be read, nor reach a child process', () => {
	const name = ['PROVIDER', 'API', 'KEY'].join('_')
	process.env[name] = 'x'
	process.env.GRIPFORGE_API_KEY = 'fake'
	assert.throws(() => process.env[name], /must not read the credential/)
	const seen = JSON.parse(
		execFileSync(process.execPath, ['-p', 'JSON.stringify(Object.keys(process.env))'], {
			encoding: 'utf8'
		})
	)
	assert.ok(!seen.includes(name))
	assert.ok(seen.includes('GRIPFORGE_API_KEY'))
	delete process.env.GRIPFORGE_API_KEY
})

test('a child Node.js process inherits the lock', () => {
	const script = `try { require('net').connect(443, '${OUTSIDE}') } catch (e) { console.log(e.message) }`
	assert.match(execFileSync(process.execPath, ['-e', script], { encoding: 'utf8' }), BLOCKED)
})
