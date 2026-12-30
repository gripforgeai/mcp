// The recipes that can be done without a key are read here: doc_get asks the hosted server for the others.
import { STEPS_SECTION, type Manifest } from '@gripforgeai/mcp-contract'
import type { ToolOutput } from '#generated/types.js'
import { wrongArgument } from './tool.js'

/**
 * The page of a recipe that calls tools which work without a key, or null for any other page. A step that needs one, such
 * as the plan of a game, says how to go on without it. A step whose tool is still planned is left out.
 */
export function localRecipe(
	{ guides, tools }: Manifest,
	input: Record<string, unknown> | undefined
): ToolOutput<'doc_get'> | null {
	const guide = guides.find(({ doc_id }) => doc_id === input?.doc_id)
	const isFree = (name: string) =>
		tools.some((tool) => tool.name === name && tool.access.scope === 'none')
	if (!guide || !guide.tools.some(isFree)) return null
	const isPlanned = (name: string) =>
		tools.some((tool) => tool.name === name && tool.availability === 'planned')
	const steps = guide.steps.filter(({ call }) => !call || !isPlanned(call.tool))

	const language = input?.language === 'fr' ? 'fr' : 'en'
	const sections = [
		{
			section: STEPS_SECTION,
			title: language === 'fr' ? 'Étapes' : 'Steps',
			text: steps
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
