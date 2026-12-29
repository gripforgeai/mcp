// Which tools a text names. The instructions and the recipes are checked with it.
import { isObject, visitSchemas } from './json-schema.js'
import type { Contract } from './types.js'

type Named = Pick<Contract, 'verbs' | 'categories' | 'tools' | 'shapes'>

/** Scopes of a key that are written like the name of a tool. */
const SCOPES = ['project_read', 'project_write']

/**
 * The words of a text that are read as the name of a tool, each one once. `asset_id` starts like a tool, but it is an
 * argument. A name that ends with a verb is a tool. The code of an error is not one,
 * nor the scope of a key.
 */
export function citedTools(text: string, contract: Named): string[] {
	const verbs = contract.verbs.map(({ id }) => id)
	const objects = contract.categories.flatMap((category) => category.objects)
	const fields = fieldsOf(contract)
	// After a dot, the word is the end of an error code (`asset.not_rigged`), not a name. Before one, a file (`game_code.rs`).
	const words = text.match(/(?<![.\w])[a-z]+(?:_[a-z]+)+\b(?!\.[a-z])/g) ?? []
	return [...new Set(words)].filter((word) => {
		if (SCOPES.includes(word)) return false
		const parts = word.split('_')
		return verbs.includes(parts.at(-1)!) || (objects.includes(parts[0]!) && !fields.has(word))
	})
}

/** Names of the arguments and of the fields of the results, at any depth. */
function fieldsOf({ tools, shapes }: Named): Set<string> {
	const names = new Set<string>()
	for (const schema of [
		...tools.flatMap(({ input, output }) => [input, output]),
		...Object.values(shapes)
	]) {
		visitSchemas(schema, ({ properties }) => {
			if (isObject(properties)) for (const name of Object.keys(properties)) names.add(name)
		})
	}
	return names
}

/** A number followed by credits or by a currency. A price is told by the server, never written in a text. */
export const PRICE =
	/\d[\d.,]*\s*(?:credits?\b|crédits?(?![a-zà-ÿ])|euros?\b|dollars?\b|USD\b|EUR\b|[€$])|[€$]\s*\d/i
