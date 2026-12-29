#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { createHttpClient, isPlainLocal, readSettings, SettingsError } from '@gripforgeai/mcp-core'
import type { Manifest } from '@gripforgeai/mcp-contract'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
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

/** The protocol owns the standard output: a line for the user goes to the standard error. */
const log = (line: string) => process.stderr.write(`gripforge-mcp: ${line}\n`)

try {
	// Copied next to this file when the package is built.
	const manifest: Manifest = JSON.parse(
		readFileSync(new URL('manifest.json', import.meta.url), 'utf8')
	)
	const settings = readSettings(process.env)
	// The headers of another server are secrets: the window finds them there, and no other program started from here.
	const forWindow = { ...process.env }
	delete process.env.GRIPFORGE_STUDIO_HEADERS
	const http = createHttpClient(settings, `gripforge-mcp/${manifest.version}`)
	const hosted = createHosted({ address: settings.address, version: manifest.version, http })
	const { studioWindow, studioWindowChosen, studioGpu: gpu } = settings
	const delivered = deliveredWindow(import.meta.url)
	// Even when it is refused: another one is not started in its place without a word.
	const usesDelivered =
		studioWindow && !studioWindowChosen && (await delivered.refusal()) !== 'missing'
	const program = usesDelivered ? delivered.program : studioWindow
	const refusal = usesDelivered ? delivered.refusal : undefined
	const allowLocal = isPlainLocal(settings.address)
	const window = program
		? createStudioWindow({
				program,
				gpu,
				env: forWindow,
				allowLocal,
				origin: settings.studioOrigin,
				downloads:
					settings.studioDownloads === 'off'
						? null
						: (settings.studioDownloads ?? downloadsFolder(process.env)),
				refusal
			})
		: null
	const closed = createClosedWindows()
	// Once: the list of the tools does not change while the program runs.
	const studios = await hasGraphicalSession(process.env, window)
	if (!studios)
		log(
			'no graphical session here: the studio tools are not listed. If there is a screen, pass on DISPLAY, or WAYLAND_DISPLAY and XDG_RUNTIME_DIR (Linux)'
		)
	const sdk = createSdk({ http, address: settings.sdkAddress, folder: settings.sdkFolder })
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
	// The client has left: nobody reads the answers that are still awaited.
	process.stdin.once('end', () => {
		void hosted.close()
		window?.close()
		sdk.close()
	})
	serveStdio(relay, { onerror: () => log('a message of the client could not be handled') })
} catch (error) {
	if (!(error instanceof SettingsError)) throw error
	log(error.message)
	process.exitCode = 1
}
