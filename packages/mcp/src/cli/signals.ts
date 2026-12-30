import type { ChildProcess } from 'node:child_process'

/**
 * Passes on to a program, in this terminal, the signals that this one receives: it decides how it ends, and this one waits.
 * @returns to call once the program is over
 */
export function passSignals(child: ChildProcess): () => void {
	const pass = (signal: NodeJS.Signals) => child.kill(signal)
	// A terminal gives Ctrl+C to both, also when the input or the output is a file: passed on, it would come twice, and a
	// second one often means "stop at once".
	const { stdin, stdout, stderr } = process
	const inTerminal = [stdin, stdout, stderr].some(({ isTTY }) => isTTY)
	const interrupt = inTerminal ? () => {} : pass
	process.on('SIGINT', interrupt).on('SIGTERM', pass).on('SIGHUP', pass)
	return () => {
		process.off('SIGINT', interrupt).off('SIGTERM', pass).off('SIGHUP', pass)
	}
}
