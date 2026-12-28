// An address the server gave: the one of a studio or of a page a tool opens, or any other one of an answer. The page
// checks where it leads before it shows it as a link. The frame reads a handle in its place: see clean.js.

/** What a studio of GripForge writes on each of its messages to the page that opened it. */
const SOURCE = 'gripforge-studio'
/** The argument that names an asset, in the tool that opens a studio and in the one that reads an asset. */
export const ASSET = 'asset_id'

/**
 * What the page asks the frame, when the user clicks or when a studio saved: run a tool that only reads, on the
 * asset of that studio.
 * @typedef {{ type: 'reread', tool: string, args: Record<string, string> }} Reread
 */

/**
 * The message to the frame that reads this asset again, or null without an asset or without a tool that reads.
 *
 * @param {unknown} asset the asset the frame asked to open
 * @param {string | null} tool the tool that reads an asset, as data.js gives it
 * @returns {Reread | null}
 */
export const rereadAsset = (asset, tool) =>
	tool && asset && typeof asset === 'string'
		? { type: 'reread', tool, args: { [ASSET]: asset } }
		: null

/**
 * For a page that shows the studio itself, in a frame of its own: the message to the closed frame after a message of the
 * studio, or null. The only message that counts is `saved`, about the asset the studio was opened on. Nothing of it goes to
 * the closed frame. It does not know who speaks: before it calls this function, the page checks that `event.source` is the
 * window of its frame and that `event.origin` is exactly the origin of `opened.href`.
 *
 * @param {unknown} message
 * @param {Pick<import('./relay.js').Opened, 'assetId' | 'followed'> | null} opened
 * @param {string | null} tool the tool that reads an asset, as data.js gives it
 * @returns {Reread | null}
 */
export function rereadOf(message, opened, tool) {
	if (!opened?.followed || !message || typeof message !== 'object') return null
	const { source, type, assetId } = /** @type {Record<string, unknown>} */ (message)
	if (source !== SOURCE || type !== 'saved' || assetId !== opened.assetId) return null
	return rereadAsset(opened.assetId, tool)
}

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
