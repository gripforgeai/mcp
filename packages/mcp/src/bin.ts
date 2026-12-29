#!/usr/bin/env node
// Both commands of the package are this file: `npx` could not choose between two. An agent starts it without argument, and
// talks to it; a person or a script types a command.
import { SettingsError } from '@gripforgeai/mcp-core'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { main } from './cli/main.js'
import { createProgram } from './program.js'

/** The protocol owns the standard output: a line for the user goes to the standard error. */
const log = (line: string) => process.stderr.write(`gripforge-mcp: ${line}\n`)

async function serve() {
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
}

const args = process.argv.slice(2)
if (args.length > 0 || process.stdin.isTTY) process.exitCode = await main(args, import.meta.url)
else
	try {
		await serve()
	} catch (error) {
		if (!(error instanceof SettingsError)) throw error
		log(error.message)
		process.exitCode = 1
	}
