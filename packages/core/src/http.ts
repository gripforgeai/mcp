// The only HTTP client of the packages. Everything that leaves the computer goes through it, so the rule
// about the key is written once: it goes to the configured origin, and to nothing else.
import { isEncrypted, isPlainLocal, type Settings } from './settings.js'

export interface HttpClient {
	/** Like `fetch`, but never follows a redirect by itself: the caller decides. */
	fetch(address: string | URL, init?: RequestInit): Promise<Response>
	/**
	 * For a signed address received from the hosted server: it opens one file by itself, so the key is never
	 * added, even when it is on the origin of that server. Throws an `UnsafeAddressError` for an address that is
	 * not encrypted, unless the configured server is itself a plain one on this computer.
	 */
	fetchSigned(address: string, init?: RequestInit): Promise<Response>
	/**
	 * For a public file, such as an archive of the SDK: the key is never added. Throws an `UnsafeAddressError` for an
	 * address that is neither encrypted nor on this computer.
	 */
	fetchPublic(address: URL, init?: RequestInit): Promise<Response>
	/** The same value, where the key is replaced if it is there. */
	hideKey<T>(value: T): T
}

/** Its message never repeats the address: a signed one gives access to a file. */
export class UnsafeAddressError extends Error {}

export function createHttpClient(
	{ address: configured, key }: Pick<Settings, 'address' | 'key'>,
	userAgent: string
): HttpClient {
	function send(target: URL, init: RequestInit, withKey: boolean) {
		const headers = new Headers(init.headers)
		headers.set('user-agent', userAgent)
		if (key && withKey) headers.set('authorization', `Bearer ${key}`)
		return fetch(target, { ...init, headers, redirect: 'manual' })
	}
	return {
		fetch(address, init = {}) {
			const target = new URL(address)
			return send(target, init, target.origin === configured.origin)
		},
		async fetchSigned(address, init = {}) {
			const target = URL.canParse(address) ? new URL(address) : null
			const accepted =
				target &&
				(isEncrypted(target) || (isPlainLocal(target) && isPlainLocal(configured)))
			if (!accepted || target.username || target.password)
				throw new UnsafeAddressError('A signed address cannot be used')
			return send(target, init, false)
		},
		async fetchPublic(address, init = {}) {
			if (!(isEncrypted(address) || isPlainLocal(address)))
				throw new UnsafeAddressError('A public address cannot be used')
			return send(address, init, false)
		},
		hideKey(value) {
			const text = JSON.stringify(value)
			if (!key || !text?.includes(key)) return value
			return JSON.parse(text.replaceAll(key, '[key]'))
		}
	}
}
