// A computer for a test of the command `gripforge`: its own home, its own SDK folder, and the command as npm installs it.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { startFakeChannel } from '#support/fake-sdk.mjs'
import { installProgram } from '#support/mcp-client.mjs'

/** For what needs a version of the SDK: there is none for another system. */
export const ONLY = { skip: process.platform !== 'linux' || process.arch !== 'x64' }

/**
 * @param {import('node:test').TestContext} t
 * @param {Parameters<typeof startFakeChannel>[1]} [options] of the channel
 */
export async function computer(t, options) {
	const channel = await startFakeChannel(t, options)
	const home = realpathSync(mkdtempSync(join(tmpdir(), 'gripforge-cli-')))
	t.after(() => rmSync(home, { recursive: true, force: true }))
	const program = installProgram(t)
	const game = join(home, 'game')
	mkdirSync(game)
	const env = {
		PATH: process.env.PATH,
		NODE_OPTIONS: process.env.NODE_OPTIONS,
		HOME: home,
		LANG: 'C',
		GRIPFORGE_SDK_URL: channel.url,
		GRIPFORGE_SDK_DIR: join(home, 'sdk'),
		GRIPFORGE_STUDIO_WINDOW: 'off',
		// Nothing answers there: a test never calls the hosted server.
		GRIPFORGE_API_URL: 'http://127.0.0.1:9/mcp'
	}
	const run = async (args, { cwd = home, more = {}, input, interrupt = false } = {}) => {
		const child = spawn(process.execPath, [program, ...args], { cwd, env: { ...env, ...more } })
		child.stdin.end(input)
		let out = ''
		let err = ''
		child.stdout.setEncoding('utf8').on('data', (text) => {
			out += text
			// To this process alone, as a script or a service manager does.
			if (interrupt) child.kill('SIGINT')
		})
		child.stderr.setEncoding('utf8').on('data', (text) => (err += text))
		const [code] = await once(child, 'close')
		return { code, out, err }
	}
	return { channel, home, game, env, run }
}
