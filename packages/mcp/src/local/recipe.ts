// The recipes that can be done without a key are read here: doc_get asks the hosted server for the others.
import { STEPS_SECTION, type Manifest } from '@gripforgeai/mcp-contract'
import type { ToolOutput } from '#generated/types.js'
import { wrongArgument } from './tool.js'

type Input = Record<string, unknown> | undefined
type Guide = Manifest['guides'][number]

/** The recipe that is asked for, when it calls tools which work without a key. Null for any other page. */
export function localGuide({ guides, tools }: Manifest, input: Input): Guide | null {
	const isFree = (name: string) =>
		tools.some((tool) => tool.name === name && tool.access.scope === 'none')
	const guide = guides.find(({ doc_id }) => doc_id === input?.doc_id)
	return guide?.tools.some(isFree) ? guide : null
}

/**
 * The page of that recipe. A step that needs a key, such as the plan of a game, says how to go on without it. A step is
 * left out when its tool is still planned, or in preview and not among those that the hosted server has `opened`.
 */
export function localRecipe(
	{ tools }: Manifest,
	guide: Guide,
	input: Input,
	opened: ReadonlySet<string>
): ToolOutput<'doc_get'> {
	const isThere = (name: string) =>
		opened.has(name) ||
		tools.some((tool) => tool.name === name && tool.availability === 'stable')
	const steps = guide.steps.filter(({ call }) => !call || isThere(call.tool))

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
