#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { createHttpClient, readSettings, SettingsError } from '@gripforgeai/mcp-core'
import type { Manifest } from '@gripforgeai/mcp-contract'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { createLocalTools } from './local/index.js'
import { createHosted } from './proxy/hosted.js'
import { createRelay } from './proxy/relay.js'

/** The protocol owns the standard output: a line for the user goes to the standard error. */
const log = (line: string) => process.stderr.write(`gripforge-mcp: ${line}\n`)

try {
	// Copied next to this file when the package is built.
	const manifest: Manifest = JSON.parse(
		readFileSync(new URL('manifest.json', import.meta.url), 'utf8')
	)
	const settings = readSettings(process.env)
	const http = createHttpClient(settings, `gripforge-mcp/${manifest.version}`)
	const hosted = createHosted({ address: settings.address, version: manifest.version, http })
	const relay = createRelay({
		manifest,
		refusal: settings.refusal,
		hosted,
		local: createLocalTools({ manifest, hosted, http }),
		hideKey: http.hideKey,
		log
	})
	// The client has left: nobody reads the answers that are still awaited.
	process.stdin.once('end', () => void hosted.close())
	serveStdio(relay, { onerror: () => log('a message of the client could not be handled') })
} catch (error) {
	if (!(error instanceof SettingsError)) throw error
	log(error.message)
	process.exitCode = 1
}
