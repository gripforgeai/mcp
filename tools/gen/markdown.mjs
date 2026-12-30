// The Markdown that the pages of the documentation share.

export const link = (name) => `[${name}](${name}.md)`

export const table = (head, rows) =>
	[head, head.map(() => '---'), ...rows].map((cells) => `| ${cells.join(' | ')} |`).join('\n')

/** The texts of the contract are plain texts: nothing in them may be read as Markdown. */
export const plain = (text) =>
	text.replace(/[\\`*[\]<>|]|(?<!\w)_|_(?!\w)/g, '\\$&').replace(/\s+/g, ' ')

/** A name or a value, as code inside a table. */
export const code = (text) => `\`${String(text).replaceAll('|', '\\|')}\``

/** A text of the site, where only `code` is Markdown. */
export const withCode = (text) =>
	text
		.split(/(`[^`]+`)/)
		.map((part, index) => (index % 2 ? code(part.slice(1, -1)) : plain(part)))
		.join('')
