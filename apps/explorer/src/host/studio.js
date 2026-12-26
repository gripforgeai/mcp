// The address a tool gives back to open a studio or a page. The server writes it; the page checks where it leads,
// shows it to the user, and hides its secret parts from the frame.

/** A value under one of these names is a secret: the frame gets `hidden` in its place. */
const SECRET_NAME = /token|key|sig|secret|session|code|auth|ticket/i
/** Shorter than this, a value cannot be replaced safely in a text: the whole answer is withheld instead. */
const MIN_SECRET = 8
export const HIDDEN = 'hidden'

/**
 * Whether the page may show this address as a link: http(s) only, no user name, and an origin of the list.
 *
 * @param {unknown} address
 * @param {readonly string[]} origins origins the page accepts, such as `https://gripforge.ai`
 * @returns {{ href: string } | null}
 */
export function studioLink(address, origins) {
	if (typeof address !== 'string') return null
	let url
	try {
		url = new URL(address)
	} catch {
		return null
	}
	if (!/^https?:$/.test(url.protocol) || url.username || url.password) return null
	return origins.includes(url.origin) ? { href: url.href } : null
}

/**
 * The secret values an address carries: its token, a signature, and its fragment.
 *
 * @param {string} address
 * @returns {string[] | null} null when it cannot be read: nothing of it may then reach the frame
 */
export function secretsOf(address) {
	let url
	try {
		url = new URL(address)
	} catch {
		return null
	}
	const secrets = []
	for (const [name, value] of url.searchParams)
		if (value && SECRET_NAME.test(name)) secrets.push(value)
	if (url.hash.length > 1) secrets.push(url.hash.slice(1))
	if (url.username) secrets.push(url.username)
	if (url.password) secrets.push(url.password)
	return secrets
}

/**
 * Replaces every secret in a text, in the forms a server may have written it.
 *
 * @param {string} text the body of a response
 * @param {readonly string[]} secrets
 * @returns {string | null} null when a secret is too short to be replaced without breaking the text
 */
export function hide(text, secrets) {
	let hidden = text
	for (const secret of secrets) {
		if (secret.length < MIN_SECRET) return null
		const quoted = JSON.stringify(secret).slice(1, -1)
		// As it is, in an address, in a JSON text, and in a JSON text that is itself in a JSON text.
		const forms = [
			secret,
			encodeURIComponent(secret),
			quoted,
			JSON.stringify(quoted).slice(1, -1)
		]
		for (const form of new Set(forms)) hidden = hidden.split(form).join(HIDDEN)
	}
	return hidden
}
