#!/usr/bin/env node
import { SettingsError } from '@gripforgeai/mcp-core'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { createProgram } from './program.js'

/** The protocol owns the standard output: a line for the user goes to the standard error. */
const log = (line: string) => process.stderr.write(`gripforge-mcp: ${line}\n`)

try {
	const program = await createProgram({ entry: import.meta.url, env: process.env, log })
	if (!program.studios)
		log(
			'no graphical session here: the studio tools are not listed. If there is a screen, pass on DISPLAY, or WAYLAND_DISPLAY and XDG_RUNTIME_DIR (Linux)'
		)
	// The client has left: nobody reads the answers that are still awaited.
	process.stdin.once('end', () => program.close())
	serveStdio(program.relay, {
		onerror: () => log('a message of the client could not be handled')
	})
} catch (error) {
	if (!(error instanceof SettingsError)) throw error
	log(error.message)
	process.exitCode = 1
}
