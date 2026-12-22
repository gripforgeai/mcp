// What the user sets, read from the environment and nowhere else: a key given on the command line would
// show in the list of the processes of the computer.

export const DEFAULT_ADDRESS = 'https://gripforge.ai/mcp'

export interface Settings {
	/** Address of the hosted server. The key is sent to its origin only. */
	address: URL
	/** Null when there is none, or when `refusal` says that it cannot be one. */
	key: string | null
	/** Error of the contract that every call gets while there is no usable key. */
	refusal: 'auth.missing' | 'auth.invalid' | null
}

/** A setting that stops the program. Its message never repeats the value: a key may have been pasted there. */
export class SettingsError extends Error {}

/** What an `Authorization: Bearer` header can carry. Anything else is a key that was badly copied. */
const KEY = /^[\w.~+/=-]{8,}$/
const LOOPBACK = /^(?:localhost|127(?:\.\d{1,3}){3}|\[::1\])$/

export function readSettings(env: Record<string, string | undefined>): Settings {
	const address = readAddress(env.GRIPFORGE_API_URL?.trim() || DEFAULT_ADDRESS)
	const key = env.GRIPFORGE_API_KEY?.trim()
	if (!key) return { address, key: null, refusal: 'auth.missing' }
	if (!KEY.test(key)) return { address, key: null, refusal: 'auth.invalid' }
	return { address, key, refusal: null }
}

export const isEncrypted = (address: URL) => address.protocol === 'https:'

/** Not encrypted, but it does not leave the computer: a server that someone runs to try things. */
export const isPlainLocal = (address: URL) =>
	address.protocol === 'http:' && LOOPBACK.test(address.hostname)

function readAddress(value: string): URL {
	const address = URL.canParse(value) ? new URL(value) : null
	if (!address || !(isEncrypted(address) || isPlainLocal(address)))
		throw new SettingsError('GRIPFORGE_API_URL must be an address that starts with https://')
	if (address.username || address.password || address.search || address.hash)
		throw new SettingsError(
			'GRIPFORGE_API_URL must be a plain address, without user name, "?" or "#"'
		)
	// The previous versions took the address of the site.
	if (address.pathname === '/') address.pathname = '/mcp'
	return address
}
