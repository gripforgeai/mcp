// Paths given to Git as arguments.

/** Characters of paths in one command: Windows takes 32,767 in all. */
const LONGEST_PATHS = 16_000

/** Several commands rather than one that is too long. */
export function* inParts(paths: string[]): Generator<string[]> {
	let part: string[] = []
	let length = 0
	for (const path of paths.filter(Boolean)) {
		if (part.length > 0 && length + path.length > LONGEST_PATHS) {
			yield part
			part = []
			length = 0
		}
		part.push(path)
		length += path.length + 20
	}
	if (part.length > 0) yield part
}
