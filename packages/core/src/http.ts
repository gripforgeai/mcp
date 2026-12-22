// The only HTTP client of the packages. Everything that leaves the computer goes through it, so the rule
// about the key is written once: it goes to the configured origin, and to nothing else.
import type { Settings } from './settings.js'

export interface HttpClient {
	/** Like `fetch`, but never follows a redirect by itself: the caller decides. */
	fetch(address: string | URL, init?: RequestInit): Promise<Response>
	/** The same value, where the key is replaced if it is there. */
	hideKey<T>(value: T): T
}

export function createHttpClient(
	{ address: configured, key }: Pick<Settings, 'address' | 'key'>,
	userAgent: string
): HttpClient {
	return {
		fetch(address, init = {}) {
			const target = new URL(address)
			const headers = new Headers(init.headers)
			headers.set('user-agent', userAgent)
			if (key && target.origin === configured.origin)
				headers.set('authorization', `Bearer ${key}`)
			return fetch(target, { ...init, headers, redirect: 'manual' })
		},
		hideKey(value) {
			const text = JSON.stringify(value)
			if (!key || !text?.includes(key)) return value
			return JSON.parse(text.replaceAll(key, '[key]'))
		}
	}
}
