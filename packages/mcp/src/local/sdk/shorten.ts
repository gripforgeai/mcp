// An answer of the SDK that an agent could not read whole: its beginning, in the same form.
import type { Answer } from './run.js'

/** Characters of JSON that an answer may have. A list of all the kits has about 22,000. */
const LONGEST = 50_000
/** Tried in turn: items of a list, characters of a text. */
const TRIES = [
	[200, 2000],
	[50, 1000],
	[15, 500],
	[5, 200]
] as const
const DEEPEST = 12
const LONGEST_KEY = 100

/** Null when the answer is short enough to be given as it is. */
export function shortened(answer: Answer): Answer | null {
	if (fits(answer)) return null
	for (const [items, characters] of TRIES) {
		const short = { ...(cut(answer, items, characters, 0) as object), ok: answer.ok }
		if (fits(short)) return short
	}
	const { ok, code, error } = answer
	return { ok, code: cut(code, 0, 100, DEEPEST), error: cut(error, 0, 2000, DEEPEST) }
}

function cut(value: unknown, items: number, characters: number, depth: number): unknown {
	if (typeof value === 'string')
		return value.length > characters ? `${value.slice(0, characters)}…` : value
	if (value === null || typeof value !== 'object') return value
	if (depth >= DEEPEST) return null
	const inside = (item: unknown) => cut(item, items, characters, depth + 1)
	if (Array.isArray(value)) return value.slice(0, items).map(inside)
	return Object.fromEntries(
		Object.entries(value)
			.filter(([key]) => key.length <= LONGEST_KEY)
			.slice(0, Math.max(items, 50))
			.map(([key, item]) => [key, inside(item)])
	)
}

function fits(value: unknown): boolean {
	try {
		return JSON.stringify(value).length <= LONGEST
	} catch {
		// Too deep to be written.
		return false
	}
}
