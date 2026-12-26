// What the frame may read of an answer of the server. Pure functions, no network and no DOM.
//
// What protects is elsewhere: the frame has no network, so what it reads cannot leave. This file keeps two things out
// of the frame all the same. The key of the user, wherever the server would repeat it. And addresses: the frame reads
// a handle (`link:1`) in place of each one, and the page keeps the address. An address is known by where it is, not
// by how it looks: a field the contract declares as an address is replaced whole, whatever it holds. Anywhere else,
// one rule: a text that starts with `http://` or `https://` is an address, up to the next space.

export const HIDDEN = 'hidden'
/** A text holding JSON that holds JSON, and so on: deeper than this, it is read as plain text. */
const MAX_DEPTH = 6
/** An address in a text: `http://` or `https://`, slashes escaped or not, up to a space, a quote or an angle bracket. */
const ADDRESS = /https?:[/\\]{2}[^\s"<>]*/gi
/** What ends a sentence after an address is not part of it. */
const TAIL = /[.,;:!?)\]]*$/
/** In a mask, what stands for every item of a list. */
export const ITEMS = '[]'

/**
 * Where the addresses are in a value, as the contract declares it: `true` for an address, an object for what holds
 * one further down, by name of property, and by `ITEMS` for the items of a list.
 * @typedef {true | { [name: string]: Mask }} Mask
 */

/** The escapes a text may be written with, undone one level at a time. */
const ESCAPE = /\\(?:u([0-9a-f]{4})|x([0-9a-f]{2})|(["\\/]))/gi
/** Levels of escapes undone before giving up on a text. */
const MAX_ESCAPES = 64

/**
 * Whether a text holds one of these values behind escapes (`\u006b`, `\x6b`, `\\u006b`...), as a reader that reads it
 * as JSON once more would find it.
 *
 * @param {string} text
 * @param {readonly string[]} values
 * @returns {boolean}
 */
function hidesBehindEscapes(text, values) {
	let read = text
	for (let level = 0; level < MAX_ESCAPES; level++) {
		if (!read.includes('\\')) return false
		const next = read.replace(ESCAPE, (_, long, short, sign) =>
			sign ? sign : String.fromCharCode(parseInt(long ?? short, 16))
		)
		if (next === read) return false
		if (values.some((value) => next.includes(value))) return true
		read = next
	}
	// Too many levels to tell: a doubt.
	return true
}

/**
 * @param {object} [options]
 * @param {string} [options.key] the key of the user: never in what the frame reads
 * @param {(address: string) => string} [options.handle] keeps an address, and gives what the frame reads in its place
 * @returns {{ message: (value: unknown, mask?: Mask) => unknown, text: (value: string) => string }}
 */
export function createCleaner({ key = '', handle = () => HIDDEN } = {}) {
	const keyForms = key ? [...new Set([key, encodeURIComponent(key)])] : []

	/**
	 * A text that is not JSON: without the key, and a handle in place of each http(s) address. When the key is behind
	 * escapes, nothing of the text is kept: the frame could read it once more and find the key.
	 */
	const plain = (value) => {
		let shown = value
		for (const form of keyForms) shown = shown.split(form).join(HIDDEN)
		if (keyForms.length && hidesBehindEscapes(shown, keyForms)) return HIDDEN
		return shown.replace(ADDRESS, (address) => {
			const tail = /** @type {RegExpExecArray} */ (TAIL.exec(address))[0]
			return handle(address.slice(0, address.length - tail.length)) + tail
		})
	}

	/** A text: JSON is read and cleaned as a value; anything else is cleaned as a plain text. */
	function text(value, depth, mask) {
		const trimmed = value.trim()
		if (depth < MAX_DEPTH && /^[[{]/.test(trimmed)) {
			let parsed
			try {
				parsed = JSON.parse(trimmed)
			} catch {
				parsed = undefined
			}
			// Written again, never passed on as it came: a text can hide a value behind an escape or a repeated name.
			if (parsed && typeof parsed === 'object') {
				const indent = /\n([ \t]+)\S/.exec(trimmed)?.[1]
				return JSON.stringify(walk(parsed, depth + 1, mask), null, indent)
			}
		}
		return plain(value)
	}

	/** @param {Mask} [mask] where the contract declares an address in this value */
	function walk(value, depth, mask) {
		// A declared address: the frame reads a handle, whatever the server wrote there.
		if (typeof value === 'string')
			return mask === true ? (value ? handle(value) : value) : text(value, depth, mask)
		const inner = (name) =>
			mask === true ? true : mask && Object.hasOwn(mask, name) ? mask[name] : undefined
		if (Array.isArray(value)) return value.map((item) => walk(item, depth, inner(ITEMS)))
		if (value && typeof value === 'object')
			return Object.fromEntries(
				Object.entries(value).map(([name, item]) => [
					plain(name),
					walk(item, depth, inner(name))
				])
			)
		return value
	}

	return {
		message: (value, mask) => walk(value, 0, mask),
		text: (value) => text(value, 0)
	}
}
