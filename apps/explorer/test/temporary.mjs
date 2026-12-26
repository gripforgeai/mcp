// Where the tests and the trial write: the temporary folder of the system, which is the one TMPDIR names when it is
// set. Nothing here chooses another place.
import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/**
 * A new empty folder. The folder TMPDIR names is created when it does not exist yet.
 *
 * @param {string} prefix the start of its name
 * @returns {string} its path
 */
export function temporaryFolder(prefix) {
	const parent = tmpdir()
	mkdirSync(parent, { recursive: true })
	return mkdtempSync(join(parent, prefix))
}
