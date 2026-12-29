// The recipes that need no key are read here: doc_get asks the hosted server for the others.
import { STEPS_SECTION, type Manifest } from '@gripforgeai/mcp-contract'
import type { ToolOutput } from '#generated/types.js'
import { wrongArgument } from './tool.js'

/** The page of a recipe whose tools all work without a key, or null for any other page. */
export function localRecipe(
	{ guides, tools }: Manifest,
	input: Record<string, unknown> | undefined
): ToolOutput<'doc_get'> | null {
	const guide = guides.find(({ doc_id }) => doc_id === input?.doc_id)
	const isFree = (name: string) =>
		tools.some((tool) => tool.name === name && tool.access.scope === 'none')
	if (!guide || !guide.tools.every(isFree)) return null

	const language = input?.language === 'fr' ? 'fr' : 'en'
	const sections = [
		{
			section: STEPS_SECTION,
			title: language === 'fr' ? 'Étapes' : 'Steps',
			text: guide.steps
				.map(({ text, call }, index) =>
					[`${index + 1}. ${text[language]}`, call && `   \`${JSON.stringify(call)}\``]
						.filter(Boolean)
						.join('\n')
				)
				.join('\n')
		},
		...(guide.sections ?? []).map(({ id, title, text }) => ({
			section: id,
			title: title[language],
			text: text[language]
		}))
	]
	const asked = input?.section
	const found = sections.filter(({ section }) => asked === undefined || section === asked)
	if (found.length === 0)
		throw wrongArgument(
			'section',
			`is one of ${sections.map(({ section }) => section).join(', ')}`
		)
	const written = found.map(({ title, text }) => `## ${title}\n\n${text}`)
	return {
		doc_id: guide.doc_id,
		title: guide.title[language],
		text: [...(asked === undefined ? [guide.intro[language]] : []), ...written].join('\n\n'),
		complete: true,
		sections: sections.map(({ section, title }) => ({ section, title })),
		warnings: []
	}
}
