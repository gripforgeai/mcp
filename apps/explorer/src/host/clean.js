// What the frame may read of an answer of the server. Pure functions, no network and no DOM.
//
// The answer is read as JSON first, then cleaned value by value, then written again: the frame never gets the text
// the server wrote. Two things are taken out: the key, wherever it is repeated, and the secret parts of every address,
// written with a scheme or not, as a value or as the name of a property.

export const HIDDEN = 'hidden'
/** From this length on, a hidden value of an address is also hidden wherever the answer repeats it. */
const MIN_REPEATED = 16
/** A text holding JSON that holds JSON, and so on: deeper than this, it is read as plain text. */
const MAX_DEPTH = 6
/** An address in a text, slashes escaped or not. It stops at a space, a quote or an angle bracket, and at nothing else. */
const ADDRESS = /[a-z][a-z0-9+.-]*:(?:\\?\/){2}[^\s"<>`]+/gi
/** A run of text that may be an address without a scheme: it holds a slash, a query or a parameter of a path. */
const RUN = /[^\s"<>`]*[/?;][^\s"<>`]*/g
/** What ends a sentence after an address is not part of it. */
const TAIL = /^(.*?)([.,;:!?)\]]*)$/s
/** A part of a path that is a token rather than a name: a signed token, or a long run without a separator. */
const SECRET_SEGMENT = /^(?:eyJ[\w-]{8,}\.[\w-]+(?:\.[\w-]*)?|[A-Za-z0-9_~+=%-]{40,})$/
/** A parameter written in a part of a path (`;name=value`). */
const PATH_PARAM = /;[^;=/]*=/
/** What is still encoded once a value was decoded: an address may hide there. */
const ENCODED = /%[0-9a-f]{2}/i

/** @returns {(value: string) => void} writes down a hidden value, and its decoded form */
const noteIn = (found) => (value) => {
	if (!value || value === HIDDEN) return
	found.add(value)
	try {
		found.add(decodeURIComponent(value))
	} catch {
		// Not an encoded value: the raw one is enough.
	}
}

/** The path of an address, part by part: a part that is a token is hidden, and so is a parameter written in a part. */
function maskPath(path, found) {
	const note = noteIn(found)
	return path
		.split('/')
		.map((segment) => {
			const [, name, escape] = /** @type {RegExpExecArray} */ (/^(.*?)(\\*)$/s.exec(segment))
			if (SECRET_SEGMENT.test(name)) {
				note(name)
				return HIDDEN + escape
			}
			const param = PATH_PARAM.exec(name)
			if (!param) return segment
			for (const part of name.slice(param.index + 1).split(';'))
				note(part.slice(part.indexOf('=') + 1))
			return `${name.slice(0, param.index)};${HIDDEN}${escape}`
		})
		.join('/')
}

/**
 * The query of an address. It stays only when the contract documents every parameter, and when none of them carries
 * a token or an address that has something to hide; else nothing of it is read.
 */
function maskQuery(query, known, found) {
	const params = [...new URLSearchParams(query)]
	const read = params.every(
		([name, value]) =>
			known.has(name) &&
			!SECRET_SEGMENT.test(value) &&
			!ENCODED.test(value) &&
			maskText(value, known, new Set()) === value
	)
	if (read) return `?${query}`
	const note = noteIn(found)
	for (const [, value] of params) note(value)
	return `?${HIDDEN}`
}

/** A fragment is hidden, an empty one is nothing to hide. */
function maskFragment(fragment, found) {
	if (!fragment) return '#'
	noteIn(found)(fragment)
	return `#${HIDDEN}`
}

/**
 * One address, as the frame may read it.
 *
 * Its path stays, but a part of it that is a token. Its query stays only when every parameter is one the contract
 * documents; any other parameter is a doubt (a token, a signature, an expiry) and the whole query becomes `hidden`.
 * A fragment, a user name and a password are always hidden.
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
	const note = noteIn(found)
	let shown = base
	if (url.username || url.password) {
		note(url.username)
		note(url.password)
		shown = `${url.protocol}//${HIDDEN}@${url.host}${url.pathname}`
	}
	const [, origin = shown, path = ''] = /^([^/]*\/\/[^/]*)(.*)$/.exec(shown) ?? []
	shown = origin + maskPath(path, found)
	if (query.length) shown += maskQuery(query.join('?'), known, found)
	if (fragment.length) shown += maskFragment(fragment.join('#'), found)
	return shown
}

/**
 * A run of text that may be an address without a scheme (`/download/a1?token=…`, `//host/file?sig=…`,
 * `host/file?sig=…`), read as one: same path, same query, same fragment. A question mark is a query when a `=`
 * follows it; a text that only holds a slash keeps everything but a token.
 */
function maskRun(run, known, found) {
	const [, kept, tail] = /** @type {RegExpExecArray} */ (TAIL.exec(run))
	const hash = kept.indexOf('#')
	const beforeHash = hash < 0 ? kept : kept.slice(0, hash)
	const mark = beforeHash.indexOf('?')
	const asked = mark >= 0 && beforeHash.slice(mark + 1).includes('=')
	const base = asked ? beforeHash.slice(0, mark) : beforeHash
	let shown = maskPath(base, found)
	if (asked) shown += maskQuery(beforeHash.slice(mark + 1), known, found)
	if (hash >= 0) {
		const fragment = kept.slice(hash + 1)
		// `#/name` alone points inside a document; after an address, or with a value, it is a fragment to hide.
		const hides = (base && (asked || base.includes('/'))) || fragment.includes('=')
		shown += hides ? maskFragment(fragment, found) : `#${fragment}`
	}
	return shown + tail
}

/**
 * A text that is not JSON, as the frame may read it: every address in it is masked, with a scheme or not.
 *
 * @param {string} text
 * @param {ReadonlySet<string>} known
 * @param {Set<string>} found
 * @returns {string}
 */
function maskText(text, known, found) {
	return text
		.replace(ADDRESS, (address) => {
			const [, kept, tail] = /** @type {RegExpExecArray} */ (TAIL.exec(address))
			return maskAddress(kept, known, found) + tail
		})
		.replace(RUN, (run) => maskRun(run, known, found))
}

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

	const keyForms = key ? [...new Set([key, encodeURIComponent(key)])] : []

	/**
	 * A text that is not JSON: without the key, and each address masked. When the key is behind escapes, nothing of
	 * the text is kept: the frame could read it once more and find the key.
	 */
	const plain = (value) => {
		const shown = withoutKey(value)
		if (keyForms.length && hidesBehindEscapes(shown, keyForms)) return HIDDEN
		return maskText(shown, known, found)
	}

	/** A text: JSON is read and cleaned as a value; anything else is cleaned as a plain text. */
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
		return plain(value)
	}

	function walk(value, depth) {
		if (typeof value === 'string') return text(value, depth)
		if (Array.isArray(value)) return value.map((item) => walk(item, depth))
		if (value && typeof value === 'object')
			return Object.fromEntries(
				Object.entries(value).map(([name, item]) => [plain(name), walk(item, depth)])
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
