// The program of the studio window that comes with this one, in a ZIP of its own: where it is expected, and whether
// it is the very file that was packed with this version.
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** The folder that its ZIP opens into, and the program in it: tools/zip.mjs writes both. */
const NAME = 'gripforge-studio-window'

export interface DeliveredWindow {
	/** Where the program is expected, there or not. */
	program: string
	/**
	 * Why it must not be started, or null when it is the right one. `missing`: it is not there. `unknown`: this
	 * version came without a window for this system. `different`: it is another file. To ask before each start.
	 */
	refusal(): Promise<'missing' | 'unknown' | 'different' | null>
}

/**
 * @param url the file that runs, as `import.meta.url`: `<folder>/gripforge-mcp/gripforge-mcp.mjs`. The window is
 * expected in `<folder>/gripforge-studio-window/`: both ZIP are opened in the same place.
 */
export function deliveredWindow(
	url: string,
	system = `${process.platform}-${process.arch}`
): DeliveredWindow {
	const folder = dirname(fileURLToPath(url))
	const program = join(dirname(folder), NAME, NAME)
	return {
		program,
		async refusal() {
			const content = await readFile(program).catch(() => null)
			if (!content) return 'missing'
			const expected = await digestOf(join(folder, 'studio-window.json'), system)
			if (!expected) return 'unknown'
			return createHash('sha256').update(content).digest('hex') === expected
				? null
				: 'different'
		}
	}
}

/** The SHA-256 written next to the program by tools/zip.mjs, or null when there is none that can be used. */
async function digestOf(path: string, system: string): Promise<string | null> {
	try {
		const digest = JSON.parse(await readFile(path, 'utf8')).sha256[system]
		return typeof digest === 'string' ? digest : null
	} catch {
		return null
	}
}
