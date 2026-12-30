// generated/site/catalog.<language>.json: what a page of the site needs to list the tools, in one
// language. How a value is shown (a cost, a state) is left to the site.
import { fieldsOf } from './fields.mjs'
import { jsonText } from './json.mjs'
import { LANGUAGES } from './texts.mjs'

/**
 * @param {import('@gripforgeai/mcp-contract').Manifest} manifest
 * @returns {[path: string, text: string][]}
 */
export function siteCatalogs(manifest) {
	return LANGUAGES.map((language) => [
		`generated/site/catalog.${language}.json`,
		jsonText(catalogIn(language, manifest))
	])
}

function catalogIn(language, { version, fingerprint, categories, errors, tools }) {
	const entry = (tool) => ({
		name: tool.name,
		title: tool.title[language],
		description: tool.description[language],
		availability: tool.availability,
		since: tool.since,
		...(tool.deprecated && { deprecated: tool.deprecated }),
		runs: tool.runs,
		scope: tool.access.scope,
		cost: tool.cost,
		long: tool.long,
		arguments: fieldsOf(tool.input, language),
		result: fieldsOf(tool.output, language),
		errors: tool.errors.map((code) => ({
			code,
			how_to_fix: errors.find((error) => error.code === code).how_to_fix[language]
		})),
		examples: tool.examples.map(({ id, title, input, output }) => ({
			id,
			title: title[language],
			input,
			output
		}))
	})
	return {
		schema: 'gripforge.mcp-catalog/1',
		version,
		fingerprint,
		language,
		categories: categories
			.map(({ id, title }) => ({
				id,
				title: title[language],
				tools: tools.filter(({ category }) => category === id).map(entry)
			}))
			.filter((category) => category.tools.length > 0)
	}
}
