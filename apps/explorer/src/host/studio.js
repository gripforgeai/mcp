// The address a tool gives back to open a studio or a page. The server writes it; the page checks where it leads
// and shows it to the user. What the frame reads of it is the business of clean.js.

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
