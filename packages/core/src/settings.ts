// What the user sets, read from the environment and nowhere else: a key given on the command line would
// show in the list of the processes of the computer.
import { homedir } from 'node:os'
import { isAbsolute, join } from 'node:path'

export const DEFAULT_ADDRESS = 'https://gripforge.ai/mcp'

/** Where the versions of the SDK of games are published. */
export const DEFAULT_SDK_ADDRESS = 'https://media.gripforge.ai/sdk/'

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
	/** Where the versions of the SDK are read. Ends with `/`. The key is never sent there. */
	sdkAddress: URL
	/** Folder that holds the installed versions of the SDK, there or not. */
	sdkFolder: string
}

/** A setting that stops the program. Its message never repeats the value: a key may have been pasted there. */
export class SettingsError extends Error {}

/** What an `Authorization: Bearer` header can carry. Anything else is a key that was badly copied. */
const KEY = /^[\w.~+/=-]{8,}$/
const LOOPBACK = /^(?:localhost|127(?:\.\d{1,3}){3}|\[::1\])$/

export function readSettings(env: Record<string, string | undefined>): Settings {
	const address = readServer(env.GRIPFORGE_API_URL?.trim() || DEFAULT_ADDRESS)
	const others = {
		sdkAddress: readSdkAddress(env.GRIPFORGE_SDK_URL?.trim() || DEFAULT_SDK_ADDRESS),
		sdkFolder: readSdkFolder(env),
		studioWindow: readStudioWindow(env),
		studioWindowChosen: Boolean(env.GRIPFORGE_STUDIO_WINDOW?.trim()),
		studioGpu: env.GRIPFORGE_STUDIO_GPU?.trim().toLowerCase() || null
	}
	const key = env.GRIPFORGE_API_KEY?.trim()
	if (!key) return { address, key: null, refusal: 'auth.missing', ...others }
	if (!KEY.test(key)) return { address, key: null, refusal: 'auth.invalid', ...others }
	return { address, key, refusal: null, ...others }
}

export const isEncrypted = (address: URL) => address.protocol === 'https:'

/** Not encrypted, but it does not leave the computer: a server that someone runs to try things. */
export const isPlainLocal = (address: URL) =>
	address.protocol === 'http:' && LOOPBACK.test(address.hostname)

function readAddress(name: string, value: string): URL {
	const address = URL.canParse(value) ? new URL(value) : null
	if (!address || !(isEncrypted(address) || isPlainLocal(address)))
		throw new SettingsError(`${name} must be an address that starts with https://`)
	if (address.username || address.password || address.search || address.hash)
		throw new SettingsError(`${name} must be a plain address, without user name, "?" or "#"`)
	return address
}

function readServer(value: string): URL {
	const address = readAddress('GRIPFORGE_API_URL', value)
	// The previous versions took the address of the site.
	if (address.pathname === '/') address.pathname = '/mcp'
	return address
}

function readSdkAddress(value: string): URL {
	const address = readAddress('GRIPFORGE_SDK_URL', value)
	if (!address.pathname.endsWith('/')) address.pathname += '/'
	return address
}

function readSdkFolder(env: Record<string, string | undefined>): string {
	const value = env.GRIPFORGE_SDK_DIR?.trim()
	if (value && !isAbsolute(value))
		throw new SettingsError('GRIPFORGE_SDK_DIR must be the complete path of a folder')
	return value || join(dataFolder(env), 'gripforge', 'sdk')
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
