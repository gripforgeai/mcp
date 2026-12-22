// Loaded before every test (see "test" in package.json) and inherited by the processes they start.
// 1. No connection leaves the machine: only the loopback is reachable.
// 2. No key is readable, except the one of this client: a test can neither spend nor leak anything.
import dgram from 'node:dgram'
import dns from 'node:dns'
import net from 'node:net'

const LOOPBACK = /^(?:localhost|127(?:\.\d{1,3}){3}|::1|::ffff:127(?:\.\d{1,3}){3})$/i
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
	for (const name of Object.keys(target)) {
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
	// Hidden from { ...process.env }: child processes never receive them.
	ownKeys: (target) => Reflect.ownKeys(target).filter((name) => !isForbidden(name))
})

const importFlag = `--import=${import.meta.url}`
if (!process.env.NODE_OPTIONS?.includes(importFlag))
	process.env.NODE_OPTIONS = [process.env.NODE_OPTIONS, importFlag].filter(Boolean).join(' ')
