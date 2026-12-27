// Rules about a recipe that its JSON Schema cannot express: they read the tools it calls and names.
import { citedTools, PRICE } from './cited.js'
import { acceptPlaceholders, isObject } from './json-schema.js'
import { PLACEHOLDER, problemsOf, type Validator } from './validator.js'
import type { Contract, Guide, GuideStep, Texts, Tool } from './types.js'

type Add = (rule: string, message: string) => void

/** The id that doc_get takes to read a recipe. */
export const docIdOf = (id: string) => `guide-${id}`

/** The id that doc_get takes to list the recipes. */
export const GUIDES_DOC_ID = 'guides'

/** A key with one of these scopes changes what cannot be taken back: the user says yes first, each time. */
const SCOPES_WITH_YES = ['publish', 'delete', 'team']

/** Every text of a recipe, with where it is. */
export function textsOfGuide(guide: Guide): [where: string, texts: Texts][] {
	return [
		['title', guide.title],
		['summary', guide.summary],
		['intro', guide.intro],
		...guide.steps.map(({ text }, index): [string, Texts] => [`step ${index + 1}`, text]),
		...(guide.sections ?? []).flatMap(({ id, title, text }): [string, Texts][] => [
			[`section ${id}, title`, title],
			[`section ${id}`, text]
		])
	]
}

/** The tools that a recipe calls or names, in the order of the alphabet. */
export function toolsOfGuide(guide: Guide, contract: Contract): string[] {
	const named = textsOfGuide(guide).flatMap(([, { en }]) => citedTools(en, contract))
	const called = guide.steps.flatMap(({ call }) => (call ? [call.tool] : []))
	return [...new Set([...named, ...called])].sort()
}

export function checkGuide(guide: Guide, contract: Contract, validator: Validator, add: Add) {
	if (guide.file !== `guides/${guide.id}.guide.json`)
		add('file', `must be guides/${guide.id}.guide.json`)
	const sections = (guide.sections ?? []).map(({ id }) => id)
	for (const id of new Set(sections.filter((id, i) => sections.indexOf(id) !== i)))
		add('duplicate', `section "${id}" is written twice`)
	checkTexts(guide, contract, add)
	guide.steps.forEach((step, index) => checkStep(step, index, guide, contract, validator, add))
}

/** The recipes that a text sends to, by the id that doc_get takes. */
export const citedGuides = (text: string) => [
	...new Set(text.match(/\bguide-[a-z]+(?:-[a-z]+)*\b/g) ?? [])
]

function checkTexts(guide: Guide, contract: Contract, add: Add) {
	checkSentences(
		[
			...textsOfGuide(guide),
			['skill', { en: guide.skill.description, fr: guide.skill.description }]
		],
		contract,
		add
	)
}

/** The list of the recipes follows the rules of a recipe: it names what exists, and no price. */
export function checkGuideIndex(contract: Contract, add: Add) {
	const { title, intro, limits, skill } = contract.guideIndex
	checkSentences(
		[
			['title', title],
			['intro', intro],
			...limits.map((limit, index): [string, Texts] => [`limit ${index + 1}`, limit]),
			['skill', { en: skill.description, fr: skill.description }]
		],
		contract,
		add
	)
}

function checkSentences(texts: [string, Texts][], contract: Contract, add: Add) {
	const exists = (name: string) => contract.tools.some((tool) => tool.name === name)
	const recipes = contract.guides.map(({ id }) => docIdOf(id))
	for (const [where, { en, fr }] of texts) {
		for (const id of new Set([...citedGuides(en), ...citedGuides(fr)])) {
			if (!recipes.includes(id)) add('guide', `${where}: "${id}" is not a recipe`)
			else if (citedGuides(en).includes(id) !== citedGuides(fr).includes(id))
				add('languages', `${where}: "${id}" is named in one language only`)
		}
		const cited = { en: citedTools(en, contract), fr: citedTools(fr, contract) }
		for (const name of new Set([...cited.en, ...cited.fr])) {
			if (!exists(name)) add('guide', `${where}: "${name}" is not a tool`)
			else if (cited.en.includes(name) !== cited.fr.includes(name))
				add('languages', `${where}: "${name}" is named in one language only`)
		}
		if (PRICE.test(en) || PRICE.test(fr))
			add('guide', `${where}: no price in a recipe: the server tells what a start costs`)
	}
}

function checkStep(
	{ call, needs_yes }: GuideStep,
	index: number,
	guide: Guide,
	contract: Contract,
	validator: Validator,
	add: Add
) {
	if (!call) return
	const where = `step ${index + 1}`
	const tool = contract.tools.find(({ name }) => name === call.tool)
	if (!tool) return add('guide', `${where}: "${call.tool}" is not a tool`)
	for (const text of stringsOf(call.arguments)) {
		// What is sent must be a real value, or one read before: $any would leave nothing to send.
		if (text.startsWith('$') && (!PLACEHOLDER.test(text) || text === '$any'))
			add('guide', `${where}: "${text}" is not a placeholder allowed here`)
	}
	for (const problem of problemsOf(
		validator.compile(acceptPlaceholders(tool.input)),
		call.arguments
	))
		add('guide', `${where}, ${call.tool}: ${problem}`)
	if (!needsYes(tool, call.arguments)) return
	if (!needs_yes)
		add(
			'guide',
			`${where}: ${call.tool} acts for good or spends: the step must say needs_yes, after a step that asks the user`
		)
	// The first call only announces: what the user accepts is what that answer said.
	const announced = guide.steps
		.slice(0, index)
		.some((step) => step.call?.tool === call.tool && !('confirm' in step.call.arguments))
	if ('confirm' in call.arguments && !announced)
		add(
			'guide',
			`${where}: ${call.tool} with confirm needs the same call without it in a step before`
		)
}

/** With `confirm`, a tool acts. Without it, a tool in two steps only says what it would do. */
function needsYes({ access, input }: Tool, given: Record<string, unknown>): boolean {
	const twoSteps = isObject(input.properties) && 'confirm' in input.properties
	if ('confirm' in given) return true
	return !twoSteps && SCOPES_WITH_YES.includes(access.scope)
}

function stringsOf(value: unknown): string[] {
	if (typeof value === 'string') return [value]
	if (Array.isArray(value)) return value.flatMap(stringsOf)
	return isObject(value) ? Object.values(value).flatMap(stringsOf) : []
}
