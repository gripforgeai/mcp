/** @typedef {{ file: string, line?: number, rule: string, message: string }} Finding */

/**
 * Prints the findings and sets the exit code. The matched text is never printed: the CI log is public.
 * @param {string} name
 * @param {Finding[]} findings
 */
export function report(name, findings) {
	for (const { file, line, rule, message } of findings) {
		console.error(`${file}${line ? `:${line}` : ''}  [${rule}]  ${message}`)
	}
	if (findings.length > 0) {
		console.error(`${name}: ${findings.length} problem(s)`)
		process.exitCode = 1
	} else {
		console.log(`${name}: ok`)
	}
}

/** True when the module is run directly (`node tools/x.mjs`), false when a test imports it. */
export function isMain(meta) {
	return meta.main ?? process.argv[1] === meta.filename
}
