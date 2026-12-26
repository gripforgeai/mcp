// An address the server gave: the one of a studio or of a page a tool opens, or any other one of an answer. The page
// checks where it leads before it shows it as a link. The frame reads a handle in its place: see clean.js.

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
