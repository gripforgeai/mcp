// Rules about a recipe that its JSON Schema cannot express: they read the tools it calls and names.
import { citedTools, PRICE } from './cited.js'
import { acceptPlaceholders, isObject } from './json-schema.js'
import { PLACEHOLDER, problemsOf, type Validator } from './validator.js'
import type { Contract, Guide, GuideStep, Texts, Tool } from './types.js'

type Add = (rule: string, message: string) => void

/**
 * The id that doc_get takes to list the recipes. The server names a page after its file:
 * `docs/<collection>/<language>/<page>.md` is `mcp/<collection>/<page>`, and the `README.md` of a collection is
 * `mcp/<collection>`. The recipes are the collection `guides`, so a server that holds their pages serves them.
 */
export const GUIDES_DOC_ID = 'mcp/guides'

/** The id that doc_get takes to read a recipe. */
export const docIdOf = (id: string) => `${GUIDES_DOC_ID}/${id}`

/** The section of a recipe that holds its steps: the name that the server gives to the title "Steps". */
export const STEPS_SECTION = 'steps'

/**
 * The name that the server gives to a section: the words of its English title, without accent nor capital, joined
 * by `-`. A recipe writes it as the `id` of the section, so that what the contract says is what doc_get takes.
 */
export const sectionIdOf = (title: string) =>
	(
		title
			.normalize('NFD')
			.replace(/\p{M}/gu, '')
			.toLowerCase()
			.match(/[\p{L}\p{N}]+/gu) ?? []
	).join('-')

/**
 * A tool that writes with one of these scopes changes what cannot be taken back, or what pays: the user says yes
 * first, each time. A tool in two steps is apart: its first call only announces.
 */
const SCOPES_WITH_YES = ['publish', 'delete', 'team', 'spend']

/**
 * Arguments that decide for the user, in a tool that otherwise only writes: which version is the current one, and
 * replacing a file of their computer.
 */
const ARGUMENTS_WITH_YES = ['current_version', 'overwrite']

/** What `game_save` does to a game that others may see, or that cannot simply be done again. */
const GAME_COMMANDS_WITH_YES = ['accept', 'roll_back', 'share', 'unshare', 'trash']

/** The calls that decide for the user in one tool only, whose other calls just write. */
const CALLS_WITH_YES: Record<string, (given: Record<string, unknown>) => boolean> = {
	asset_update: ({ licenses, media }) => licenses !== undefined || removesOne(media),
	game_save: ({ command, page }) =>
		GAME_COMMANDS_WITH_YES.includes(String(command)) ||
		(isObject(page) && removesOne(page.media)),
	// Moved into another project or into none, an asset leaves the one where it was, and the call does not say which: a pack
	// can no longer be changed once its items are apart.
	project_save: ({ asset_ids }) => asset_ids !== undefined
}

/** An image taken off a page is deleted for good. */
const removesOne = (media: unknown) =>
	Array.isArray(media) && media.some((one) => isObject(one) && one.remove === true)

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

/** The tools that the steps of a recipe call, in the order of the alphabet: without them, a step cannot be done. */
export function toolsOfGuide(guide: Guide): string[] {
	return [...new Set(guide.steps.flatMap(({ call }) => (call ? [call.tool] : [])))].sort()
}

/** The tools that the texts of a recipe name and that no step calls: a variant, or where to go next. */
export function namedToolsOfGuide(guide: Guide, contract: Contract): string[] {
	const called = toolsOfGuide(guide)
	const named = textsOfGuide(guide).flatMap(([, { en }]) => citedTools(en, contract))
	return [...new Set(named)].filter((name) => !called.includes(name)).sort()
}

export function checkGuide(guide: Guide, contract: Contract, validator: Validator, add: Add) {
	if (guide.file !== `guides/${guide.id}.guide.json`)
		add('file', `must be guides/${guide.id}.guide.json`)
	const sections = (guide.sections ?? []).map(({ id }) => id)
	for (const id of new Set(sections.filter((id, i) => sections.indexOf(id) !== i)))
		add('duplicate', `section "${id}" is written twice`)
	for (const { id, title } of guide.sections ?? []) {
		if (id !== sectionIdOf(title.en))
			add(
				'guide',
				`section "${id}" must be "${sectionIdOf(title.en)}": the server names a section after its English title`
			)
	}
	checkTexts(guide, contract, add)
	guide.steps.forEach((step, index) => checkStep(step, index, guide, contract, validator, add))
}

const NAME = '[a-z]+(?:-[a-z]+)*'
const WRITTEN = new RegExp(`\\b${GUIDES_DOC_ID}/${NAME}\\b`, 'g')
const LISTED = new RegExp(`${GUIDES_DOC_ID}/<name>\\): (${NAME}(?:, ${NAME})*)\\.`, 'g')

/**
 * The recipes that a text sends to, by the id that doc_get takes: written whole (`mcp/guides/import`), or as the
 * instructions list them to stay short, `(doc_get mcp/guides/<name>): import, versions.`
 */
export function citedGuides(text: string): string[] {
	const listed = [...text.matchAll(LISTED)].flatMap(([, names]) =>
		names!.split(', ').map(docIdOf)
	)
	return [...new Set([...(text.match(WRITTEN) ?? []), ...listed])]
}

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

const TITLE = /^#{1,6} /m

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
		// The server cuts a page at each title: one inside a text would shift the names of the sections.
		if (TITLE.test(en) || TITLE.test(fr))
			add('guide', `${where}: no title inside a text: it would be a section of its own`)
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
			`${where}: ${call.tool} acts for good, spends or decides for the user: the step must say needs_yes, after a step that asks the user`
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

/**
 * With `confirm`, a tool acts. Without it, a tool in two steps only says what it would do. A tool in one step acts at
 * once: by its scope, or by an argument that decides for the user.
 */
/** Whether an agent must have a clear yes of the user before this call. The command `gripforge call` asks for it. */
export function needsYes(
	tool: Pick<Tool, 'name' | 'access' | 'input' | 'annotations'>,
	given: Record<string, unknown>
): boolean {
	const { name, access, input, annotations } = tool
	const twoSteps = isObject(input.properties) && 'confirm' in input.properties
	if ('confirm' in given) return true
	if (ARGUMENTS_WITH_YES.some((one) => one in given && given[one] !== false)) return true
	if (Object.hasOwn(CALLS_WITH_YES, name) && CALLS_WITH_YES[name]!(given)) return true
	// Reading changes nothing, whatever the scope that it takes: the list of a team is read with the scope `team`.
	return !twoSteps && !annotations.readOnlyHint && SCOPES_WITH_YES.includes(access.scope)
}

function stringsOf(value: unknown): string[] {
	if (typeof value === 'string') return [value]
	if (Array.isArray(value)) return value.flatMap(stringsOf)
	return isObject(value) ? Object.values(value).flatMap(stringsOf) : []
}
