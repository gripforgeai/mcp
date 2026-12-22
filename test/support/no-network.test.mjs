import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import dgram from 'node:dgram'
import dns, { lookup } from 'node:dns'
import { resolve4 } from 'node:dns/promises'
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

test('a datagram socket cannot be connected to the outside', async (t) => {
	const socket = dgram.createSocket('udp4')
	t.after(() => socket.close())
	assert.throws(() => socket.connect(53, OUTSIDE), BLOCKED)
	socket.connect(9)
	await once(socket, 'connect')
})

test('names imported from the DNS modules are blocked too', () => {
	assert.throws(() => lookup('gripforge.ai', () => {}), BLOCKED)
	assert.throws(() => resolve4('gripforge.ai'), BLOCKED)
})

test('a resolver created by a test is blocked', () => {
	for (const { Resolver } of [dns, dns.promises]) {
		const resolver = new Resolver({ timeout: 100, tries: 1 })
		for (const method of ['resolve', 'resolve4', 'resolveTxt', 'reverse'])
			assert.throws(() => resolver[method](OUTSIDE, () => {}), BLOCKED, method)
	}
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

test('a variable can be changed twice', () => {
	process.env.NODE_ENV = 'one'
	process.env.NODE_ENV = 'two'
	assert.equal(process.env.NODE_ENV, 'two')
	delete process.env.NODE_ENV
})

test('a child Node.js process inherits the lock', () => {
	const script = `try { require('net').connect(443, '${OUTSIDE}') } catch (e) { console.log(e.message) }`
	assert.match(execFileSync(process.execPath, ['-e', script], { encoding: 'utf8' }), BLOCKED)
})
