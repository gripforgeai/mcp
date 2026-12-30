// Loaded before every test (see "test" in package.json) and inherited by the processes they start.
// 1. No connection leaves the machine: only the loopback is reachable.
// 2. No key is readable, except the one of this client: a test can neither spend nor leak anything.
import dgram from 'node:dgram'
import dns from 'node:dns'
import { syncBuiltinESMExports } from 'node:module'
import net from 'node:net'

// 0.0.0.0 and :: are this machine too: Node 22 looks them up when it binds a datagram socket.
const LOOPBACK = /^(?:localhost|0\.0\.0\.0|::|127(?:\.\d{1,3}){3}|::1|::ffff:127(?:\.\d{1,3}){3})$/i
const CREDENTIAL = /_(?:API_?KEY|KEY|TOKEN|SECRET|PASSWORD|CREDENTIALS)$/i
const OWN_KEY = 'GRIPFORGE_API_KEY'

function assertLoopback(host) {
	if (host && !LOOPBACK.test(host))
		throw new Error(`Network blocked in tests: ${host} is not the loopback`)
}

const connect = net.Socket.prototype.connect
net.Socket.prototype.connect = function (...args) {
	// Node calls this method with its arguments already gathered in an array.
	const [first, second] = Array.isArray(args[0]) ? args[0] : args
	if (first && typeof first === 'object') assertLoopback(first.path ? undefined : first.host)
	else if (typeof second === 'string') assertLoopback(second)
	return connect.apply(this, args)
}

const guardNames = (target) => {
	for (const name of Object.getOwnPropertyNames(target)) {
		if (!/^(?:lookup|resolve|reverse)/.test(name) || typeof target[name] !== 'function')
			continue
		const original = target[name]
		target[name] = function (host, ...rest) {
			assertLoopback(host)
			return original.call(this, host, ...rest)
		}
	}
}
guardNames(dns)
guardNames(dns.promises)
guardNames(dns.Resolver.prototype)
guardNames(dns.promises.Resolver.prototype)

const connectDatagram = dgram.Socket.prototype.connect
dgram.Socket.prototype.connect = function (port, address, ...rest) {
	if (typeof address === 'string') assertLoopback(address)
	return connectDatagram.call(this, port, address, ...rest)
}

const send = dgram.Socket.prototype.send
dgram.Socket.prototype.send = function (...args) {
	assertLoopback(args.slice(1).findLast((value) => typeof value === 'string'))
	return send.apply(this, args)
}

const isForbidden = (name) => typeof name === 'string' && name !== OWN_KEY && CREDENTIAL.test(name)

process.env = new Proxy(process.env, {
	get(target, name) {
		if (isForbidden(name)) throw new Error(`Tests must not read the credential ${name}`)
		return Reflect.get(target, name)
	},
	// The default would redefine the property, which Node refuses for a variable that already exists.
	set: (target, name, value) => Reflect.set(target, name, value),
	// Hidden from { ...process.env }: child processes never receive them.
	ownKeys: (target) => Reflect.ownKeys(target).filter((name) => !isForbidden(name))
})

// Without this, `import { lookup } from 'node:dns'` would still give the original function.
syncBuiltinESMExports()

const importFlag = `--import=${import.meta.url}`
if (!process.env.NODE_OPTIONS?.includes(importFlag))
	process.env.NODE_OPTIONS = [process.env.NODE_OPTIONS, importFlag].filter(Boolean).join(' ')
