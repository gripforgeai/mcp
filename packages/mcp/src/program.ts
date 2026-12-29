// The program behind both commands: `gripforge-mcp`, which an agent starts, and `gripforge`, which a person types. One
// code, so a tool answers the same to both.
import { readFileSync } from 'node:fs'
import { createHttpClient, isPlainLocal, readSettings } from '@gripforgeai/mcp-core'
import type { Manifest } from '@gripforgeai/mcp-contract'
import { deliveredWindow } from './delivered-window.js'
import { createLocalTools, createSdk } from './local/index.js'
import { createHosted } from './proxy/hosted.js'
import { createRelay } from './proxy/relay.js'
import {
	createClosedWindows,
	createOpenStudio,
	createStudioWindow,
	downloadsFolder,
	hasGraphicalSession
} from './studio/index.js'

export interface ProgramOptions {
	/** Address of the file that was started: the manifest is next to it. */
	entry: string
	env: NodeJS.ProcessEnv
	log: (line: string) => void
	/** How long one call follows a download of the SDK, in milliseconds. */
	patience?: number
}

export type Program = Awaited<ReturnType<typeof createProgram>>

/** Copied next to the program when the package is built. */
export const readManifest = (entry: string): Manifest =>
	JSON.parse(readFileSync(new URL('manifest.json', entry), 'utf8'))

/** Throws a `SettingsError` when a setting cannot be used. */
export async function createProgram({ entry, env, log, patience }: ProgramOptions) {
	const manifest = readManifest(entry)
	const settings = readSettings(env)
	// The headers of another server are secrets: the window finds them there, and no other program started from here.
	const forWindow = { ...env }
	delete env.GRIPFORGE_STUDIO_HEADERS
	const http = createHttpClient(settings, `gripforge-mcp/${manifest.version}`)
	const hosted = createHosted({ address: settings.address, version: manifest.version, http })
	const { studioWindow, studioWindowChosen, studioGpu: gpu } = settings
	const delivered = deliveredWindow(entry)
	// Even when it is refused: another one is not started in its place without a word.
	const usesDelivered =
		studioWindow && !studioWindowChosen && (await delivered.refusal()) !== 'missing'
	const program = usesDelivered ? delivered.program : studioWindow
	const refusal = usesDelivered ? delivered.refusal : undefined
	const allowLocal = isPlainLocal(settings.address)
	/** The windows that were opened: each one settles when it is gone. */
	const shown: Promise<void>[] = []
	const made = program
		? createStudioWindow({
				program,
				gpu,
				env: forWindow,
				allowLocal,
				origin: settings.studioOrigin,
				downloads:
					settings.studioDownloads === 'off'
						? null
						: (settings.studioDownloads ?? downloadsFolder(env)),
				refusal
			})
		: null
	const window = made && {
		...made,
		async open(...args: Parameters<typeof made.open>) {
			const opening = await made.open(...args)
			if (opening.inWindow) shown.push(opening.ended)
			return opening
		}
	}
	const closed = createClosedWindows()
	// Once: the list of the tools does not change while the program runs.
	const studios = await hasGraphicalSession(env, window)
	const sdk = createSdk({
		http,
		address: settings.sdkAddress,
		folder: settings.sdkFolder,
		env,
		...(patience !== undefined && { patience })
	})
	const relay = createRelay({
		manifest,
		refusal: settings.refusal,
		hosted,
		local: createLocalTools({ manifest, hosted, http, address: settings.address, sdk }),
		studios,
		openStudio: createOpenStudio({ manifest, program, window, closed }),
		closed,
		hideKey: http.hideKey,
		log
	})
	return {
		manifest,
		settings,
		http,
		hosted,
		sdk,
		/** False when no window can be shown here: the studio tools are not listed. */
		studios,
		/** Makes the MCP server of one connection. */
		relay,
		/** Settles once no window is open and no game is served: what a call started may outlive its answer. */
		async ended() {
			await Promise.all([sdk.ended(), ...shown])
		},
		close() {
			void hosted.close()
			window?.close()
			sdk.close()
		}
	}
}
