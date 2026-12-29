import { spawn } from 'node:child_process'
import { constants } from 'node:os'
import { CliError, EXIT } from '../cli.js'
import type { Found } from './find.js'

/** Starts a program, in this terminal unless it is `quiet`, and gives its exit code. */
export function start(
	program: Found,
	args: string[],
	{ env, quiet = false }: { env: NodeJS.ProcessEnv; quiet?: boolean }
): Promise<number> {
	return new Promise((resolve, reject) => {
		const child = spawn(program.command, [...program.before, ...args], {
			env,
			stdio: quiet ? 'ignore' : 'inherit'
		})
		const pass = (signal: NodeJS.Signals) => child.kill(signal)
		// A terminal sends Ctrl+C to both: the agent decides what it does with it.
		const interrupt = process.stdin.isTTY ? () => {} : pass
		const watch = (method: 'on' | 'off') => {
			process[method]('SIGINT', interrupt)
			process[method]('SIGTERM', pass)
			process[method]('SIGHUP', pass)
		}
		watch('on')
		child.once('error', () => {
			watch('off')
			reject(
				new CliError(EXIT.failed, 'agent.not_startable', {
					en: `${program.command} could not be started.`,
					fr: `${program.command} n'a pas pu être lancé.`
				})
			)
		})
		child.once('exit', (code, signal) => {
			watch('off')
			resolve(code ?? 128 + (signal ? constants.signals[signal] : 0))
		})
	})
}
