// An address the server gave: the one of a studio or of a page a tool opens, or any other one of an answer. The page
// checks where it leads before it shows it as a link. The frame reads a handle in its place: see clean.js.

/** What a studio of GripForge writes on each of its messages to the page that opened it. */
const SOURCE = 'gripforge-studio'
/** The argument that names an asset, in the tool that opens a studio and in the one that reads an asset. */
export const ASSET = 'asset_id'

/**
 * What the page asks the frame when a studio saved: run a tool that only reads, on the asset of that studio.
 * @typedef {{ type: 'reread', tool: string, args: Record<string, string> }} Reread
 */

/**
 * The message to the frame after a message of a studio, or null. The only message that counts is `saved`, about the asset
 * the studio was opened on. Nothing of it goes to the frame: the tool comes from the settings of the explorer, and the
 * asset from the call the frame made. Where the message comes from is judged by who receives it: see main.js.
 *
 * @param {unknown} message
 * @param {Pick<import('./relay.js').Opened, 'assetId' | 'followed'> | null} opened
 * @param {string | null} tool the tool that reads an asset, as data.js gives it
 * @returns {Reread | null}
 */
export function rereadOf(message, opened, tool) {
	if (!tool || !opened?.followed || typeof opened.assetId !== 'string') return null
	if (!message || typeof message !== 'object') return null
	const { source, type, assetId } = /** @type {Record<string, unknown>} */ (message)
	if (source !== SOURCE || type !== 'saved' || assetId !== opened.assetId) return null
	return { type: 'reread', tool, args: { [ASSET]: opened.assetId } }
}

/**
 * Whether a studio opened in a tab keeps a way back to the page: only one that GripForge follows with a job, and of another
 * origin, which can then write to the page and read nothing of it.
 *
 * @param {Pick<import('./relay.js').Opened, 'href' | 'followed'>} opened
 * @param {string} origin the one of the page
 */
export const isFollowed = ({ href, followed }, origin) =>
	followed && href !== null && new URL(href).origin !== origin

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
