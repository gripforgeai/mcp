// What the frame may read of an answer of the server. Pure functions, no network and no DOM.
//
// The answer is read as JSON first, then cleaned value by value, then written again: the frame never gets the text
// the server wrote. Two things are taken out: the key, wherever it is repeated, and the secret parts of every address.

export const HIDDEN = 'hidden'
/** From this length on, a hidden value of an address is also hidden wherever the answer repeats it. */
const MIN_REPEATED = 16
/** A text holding JSON that holds JSON, and so on: deeper than this, it is read as plain text. */
const MAX_DEPTH = 6
/** An address in a text, slashes escaped or not. It stops at a space, a quote, a bracket or a backslash. */
const ADDRESS = /[a-z][a-z0-9+.-]*:(?:\\?\/){2}[^\s"'<>`{}|^]+/gi
/** A part of a path that is a token rather than a name: a signed token, or a long run without a separator. */
const SECRET_SEGMENT = /^(?:eyJ[\w-]{8,}\.[\w-]+(?:\.[\w-]*)?|[A-Za-z0-9_~+=%-]{40,})$/

/**
 * One address, as the frame may read it.
 *
 * Its path stays. Its query stays only when every parameter is one the contract documents; any other parameter is a
 * doubt (a token, a signature, an expiry) and the whole query becomes `hidden`. A fragment, a user name and a
 * password are always hidden.
 *
 * @param {string} address
 * @param {ReadonlySet<string>} known names of the parameters the contract documents
 * @param {Set<string>} [found] gets the values that were hidden
 * @returns {string}
 */
export function maskAddress(address, known, found = new Set()) {
	let url
	try {
		url = new URL(address)
	} catch {
		return HIDDEN
	}
	// An address written with escapes is not read twice the same way: nothing of it is kept.
	if (address.includes('\\')) return HIDDEN
	const [beforeHash, ...fragment] = address.split('#')
	const [base, ...query] = beforeHash.split('?')
	const note = (value) => {
		if (!value) return
		found.add(value)
		try {
			found.add(decodeURIComponent(value))
		} catch {
			// Not an encoded value: the raw one is enough.
		}
	}
	let shown = base
	if (url.username || url.password) {
		note(url.username)
		note(url.password)
		shown = `${url.protocol}//${HIDDEN}@${url.host}${url.pathname}`
	}
	const [, origin = shown, path = ''] = /^([^/]*\/\/[^/]*)(.*)$/.exec(shown) ?? []
	shown =
		origin +
		path
			.split('/')
			.map((segment) => {
				if (!SECRET_SEGMENT.test(segment)) return segment
				note(segment)
				return HIDDEN
			})
			.join('/')
	if (query.length) {
		const text = query.join('?')
		const params = [...new URLSearchParams(text)]
		if (params.every(([name]) => known.has(name))) shown += `?${text}`
		else {
			for (const [, value] of params) note(value)
			shown += `?${HIDDEN}`
		}
	}
	if (fragment.length) {
		const text = fragment.join('#')
		if (text) note(text)
		shown += text ? `#${HIDDEN}` : '#'
	}
	return shown
}

/**
 * @param {object} options
 * @param {string} [options.key] the key of the user: never in what the frame reads
 * @param {Iterable<string>} [options.params] names of the address parameters the contract documents
 * @returns {{ message: (value: unknown) => unknown, text: (value: string) => string }}
 */
export function createCleaner({ key = '', params = [] } = {}) {
	const known = new Set(params)
	/** @type {Set<string>} */
	const found = new Set()

	const withoutKey = (text) => {
		if (!key) return text
		let shown = text.split(key).join(HIDDEN)
		const encoded = encodeURIComponent(key)
		if (encoded !== key) shown = shown.split(encoded).join(HIDDEN)
		return shown
	}

	/** A text: JSON is read and cleaned as a value; in anything else, each address is masked. */
	function text(value, depth) {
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
				return JSON.stringify(walk(parsed, depth + 1), null, indent)
			}
		}
		return withoutKey(value).replace(ADDRESS, (address) => {
			const [, kept, tail] = /^(.*?)([.,;:!?)\]]*)$/s.exec(address) ?? [null, address, '']
			return maskAddress(kept, known, found) + tail
		})
	}

	function walk(value, depth) {
		if (typeof value === 'string') return text(value, depth)
		if (Array.isArray(value)) return value.map((item) => walk(item, depth))
		if (value && typeof value === 'object')
			return Object.fromEntries(
				Object.entries(value).map(([name, item]) => [withoutKey(name), walk(item, depth)])
			)
		return value
	}

	/** What an address hid is hidden too wherever the answer repeats it, when it is long enough to be told apart. */
	function withoutFound(value) {
		const secrets = [...found].filter((secret) => secret.length >= MIN_REPEATED)
		if (!secrets.length) return value
		const forms = new Set(
			secrets.flatMap((secret) => [
				secret,
				encodeURIComponent(secret),
				JSON.stringify(secret).slice(1, -1)
			])
		)
		const hide = (shown) => {
			for (const form of forms) shown = shown.split(form).join(HIDDEN)
			return shown
		}
		const again = (item) =>
			typeof item === 'string'
				? hide(item)
				: Array.isArray(item)
					? item.map(again)
					: item && typeof item === 'object'
						? Object.fromEntries(
								Object.entries(item).map(([name, inner]) => [
									hide(name),
									again(inner)
								])
							)
						: item
		return again(value)
	}

	return {
		message: (value) => withoutFound(walk(value, 0)),
		text: (value) => /** @type {string} */ (withoutFound(text(value, 0)))
	}
}
