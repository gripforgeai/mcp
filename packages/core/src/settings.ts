// What the user sets, read from the environment and nowhere else: a key given on the command line would
// show in the list of the processes of the computer.
import { homedir } from 'node:os'
import { isAbsolute, join } from 'node:path'

export const DEFAULT_ADDRESS = 'https://gripforge.ai/mcp'

export interface Settings {
	/** Address of the hosted server. The key is sent to its origin only. */
	address: URL
	/** Null when there is none, or when `refusal` says that it cannot be one. */
	key: string | null
	/** Error of the contract that every call gets while there is no usable key. */
	refusal: 'auth.missing' | 'auth.invalid' | null
	/** Program that opens a studio in a window, there or not. Null when the user turned the window off. */
	studioWindow: string | null
	/** The user gave that path: it is started as it is. */
	studioWindowChosen: boolean
	/** Graphics card asked for that window, as it was written. Null when nothing is asked. */
	studioGpu: string | null
	/** Origin of the embedded pages of another server, that this window may also show. Null when there is none. */
	studioOrigin: string | null
	/** Folder where this window saves files, or `off`. Null when nothing is asked. */
	studioDownloads: string | null
}

/** A setting that stops the program. Its message never repeats the value: a key may have been pasted there. */
export class SettingsError extends Error {}

/** What an `Authorization: Bearer` header can carry. Anything else is a key that was badly copied. */
const KEY = /^[\w.~+/=-]{8,}$/
const LOOPBACK = /^(?:localhost|127(?:\.\d{1,3}){3}|\[::1\])$/

export function readSettings(env: Record<string, string | undefined>): Settings {
	const address = readAddress(env.GRIPFORGE_API_URL?.trim() || DEFAULT_ADDRESS)
	const studio = {
		studioWindow: readStudioWindow(env),
		studioWindowChosen: Boolean(env.GRIPFORGE_STUDIO_WINDOW?.trim()),
		studioGpu: env.GRIPFORGE_STUDIO_GPU?.trim().toLowerCase() || null,
		studioOrigin: readStudioOrigin(env),
		studioDownloads: readStudioDownloads(env)
	}
	const key = env.GRIPFORGE_API_KEY?.trim()
	if (!key) return { address, key: null, refusal: 'auth.missing', ...studio }
	if (!KEY.test(key)) return { address, key: null, refusal: 'auth.invalid', ...studio }
	return { address, key, refusal: null, ...studio }
}

export const isEncrypted = (address: URL) => address.protocol === 'https:'

/** Not encrypted, but it does not leave the computer: a server that someone runs to try things. */
export const isPlainLocal = (address: URL) =>
	address.protocol === 'http:' && LOOPBACK.test(address.hostname)

/** A page of this computer, for a browser: it asks nobody where a name that ends with `.localhost` is. */
export const isLocalPage = (address: URL) =>
	isPlainLocal(address) ||
	(address.protocol === 'http:' && address.hostname.endsWith('.localhost'))

function readStudioOrigin(env: Record<string, string | undefined>): string | null {
	const value = env.GRIPFORGE_STUDIO_ORIGIN?.trim()
	if (!value) {
		// The window reads them itself, and needs to know where they go.
		if (env.GRIPFORGE_STUDIO_HEADERS?.trim())
			throw new SettingsError(
				'GRIPFORGE_STUDIO_HEADERS needs GRIPFORGE_STUDIO_ORIGIN, the only address that receives them'
			)
		return null
	}
	const address = URL.canParse(value) ? new URL(value) : null
	if (!address || !(isEncrypted(address) || isLocalPage(address)))
		throw new SettingsError(
			'GRIPFORGE_STUDIO_ORIGIN must be an address that starts with https://'
		)
	if (address.href !== `${address.origin}/`)
		throw new SettingsError(
			'GRIPFORGE_STUDIO_ORIGIN must stop after the name of the server, without a path, "?" or "#"'
		)
	return address.origin
}

function readStudioDownloads(env: Record<string, string | undefined>): string | null {
	const value = env.GRIPFORGE_STUDIO_DOWNLOADS?.trim()
	if (!value) return null
	if (value.toLowerCase() === 'off') return 'off'
	if (!isAbsolute(value))
		throw new SettingsError(
			'GRIPFORGE_STUDIO_DOWNLOADS must be "off" or the complete path of a folder'
		)
	return value
}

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

function readStudioWindow(env: Record<string, string | undefined>): string | null {
	const value = env.GRIPFORGE_STUDIO_WINDOW?.trim()
	if (value?.toLowerCase() === 'off') return null
	const name = `gripforge-studio-window${process.platform === 'win32' ? '.exe' : ''}`
	return value || join(dataFolder(env), 'gripforge', 'bin', name)
}

/** Where this user keeps the data of programs: the studio window looks for its browser there too. */
function dataFolder(env: Record<string, string | undefined>): string {
	const folder = (path: string | undefined) => (path && isAbsolute(path) ? path : undefined)
	switch (process.platform) {
		case 'win32':
			return folder(env.LOCALAPPDATA) ?? join(homedir(), 'AppData', 'Local')
		case 'darwin':
			return join(homedir(), 'Library', 'Application Support')
		default:
			return folder(env.XDG_DATA_HOME) ?? join(homedir(), '.local', 'share')
	}
}
