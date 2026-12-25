// docs/reference/<language>/: an index, a page per category that has a tool, a page per tool,
// and a page per studio or creation page of the site, written by settings.mjs.
import { fieldsOf } from './fields.mjs'
import { link, plain, table } from './markdown.mjs'
import { settingsList, settingsPages } from './settings.mjs'
import { LANGUAGES, TEXTS } from './texts.mjs'

/**
 * @param {import('@gripforgeai/mcp-contract').Manifest} manifest
 * @returns {[path: string, text: string][]}
 */
export function referencePages(manifest) {
	return LANGUAGES.flatMap((language) =>
		pagesIn(language, manifest).map(([name, blocks]) => [
			`docs/reference/${language}/${name}.md`,
			`${blocks.filter(Boolean).join('\n\n')}\n`
		])
	)
}

function pagesIn(language, manifest) {
	const context = { language, t: TEXTS[language], manifest }
	const categories = manifest.categories
		.map((category) => ({
			...category,
			tools: manifest.tools.filter((tool) => tool.category === category.id)
		}))
		.filter(({ tools }) => tools.length > 0)
	return [
		['README', indexPage(categories, context)],
		...categories.map((category) => [category.id, categoryPage(category, context)]),
		...manifest.tools.map((tool) => [tool.name, toolPage(tool, context)]),
		...settingsPages(context)
	]
}

function indexPage(categories, context) {
	const { language, t, manifest } = context
	const other = LANGUAGES.find((item) => item !== language)
	return [
		`# ${t.reference}`,
		`[${t.otherLanguage}](../${other}/README.md)`,
		t.generated,
		t.version(manifest.version),
		...categories.flatMap(({ id, title, tools }) => [
			`## [${plain(title[language])}](${id}.md)`,
			toolTable(tools, { language, t })
		]),
		`## ${t.settings.pages}`,
		settingsList(context)
	]
}

function categoryPage({ title, tools }, { language, t }) {
	return [
		`# ${plain(title[language])}`,
		`[${t.reference}](README.md)`,
		toolTable(tools, { language, t })
	]
}

const toolTable = (tools, { language, t }) =>
	table(
		[t.tool, t.use, t.state],
		tools.map(({ name, title, availability }) => [
			link(name),
			plain(title[language]),
			t.states[availability]
		])
	)

function toolPage(tool, context) {
	const { language, t, manifest } = context
	const { name, title, description, availability, deprecated, input, output, errors, planned } =
		tool
	const category = manifest.categories.find(({ id }) => id === tool.category)
	const howToFix = (code) => manifest.errors.find((error) => error.code === code).how_to_fix
	return [
		`# ${name}`,
		`[${t.reference}](README.md) / [${plain(category.title[language])}](${category.id}.md)`,
		`**${plain(title[language])}**`,
		t.notice[availability] && `> ${t.notice[availability]}`,
		deprecated &&
			`> ${t.deprecated({ since: deprecated.since, link: link(deprecated.replaced_by) })}`,
		plain(description[language]),
		factTable(tool, context),
		`## ${t.arguments}`,
		fieldTable(fieldsOf(input, language), t) ?? t.noArgument,
		...settingsOf(name, context),
		`## ${t.result}`,
		planned && t.plannedFields,
		fieldTable(fieldsOf(planned?.output ?? output, language), t),
		`## ${t.errors}`,
		errors.length > 0
			? table(
					[t.code, t.howToFix],
					errors.map((code) => [`\`${code}\``, plain(howToFix(code)[language])])
				)
			: t.noError,
		`## ${t.examples}`,
		...tool.examples.flatMap((example) => exampleBlocks(tool, example, context)),
		...(planned
			? [
					`## ${t.plannedExamples}`,
					t.plannedFields,
					...planned.examples.flatMap((example) => exampleBlocks(tool, example, context))
				]
			: [])
	]
}

/** The pages that say which settings a tool can put in place. */
function settingsOf(name, context) {
	const list = settingsList(context, name)
	return ['studio_open', 'generation_open'].includes(name) && list
		? [`### ${context.t.settings.pages}`, list]
		: []
}

function factTable(tool, { language, t, manifest }) {
	const { annotations, hides, relay } = tool
	const effect = annotations.readOnlyHint
		? 'read'
		: annotations.destructiveHint
			? 'destroy'
			: 'write'
	const titlesOf = (key, list) => [
		...new Set(
			tool.reflects
				.filter((item) => item[key])
				.map((item) => plain(list.find(({ id }) => id === item[key]).title[language]))
		)
	]
	const pages = titlesOf('page', manifest.pages)
	const needs = titlesOf('need', manifest.needs)
	return table(
		['', ''],
		[
			[t.runs, t.runsOn[tool.runs]],
			[t.scope, `\`${tool.access.scope}\``],
			[t.cost, t.costs[tool.cost]],
			[t.answer, t.answers[tool.long]],
			[t.effect, t.effects[effect]],
			!annotations.readOnlyHint && [t.repeat, t.repeats[annotations.idempotentHint]],
			[t.since, tool.since],
			hides && [t.hides, hides.map(link).join(', ')],
			relay && [t.relay, `\`${relay.replaceAll('|', '\\|')}\``],
			pages.length > 0 && [t.mirrors, pages.join(', ')],
			needs.length > 0 && [t.needs, needs.join(' ')]
		].filter(Boolean)
	)
}

function fieldTable(fields, t) {
	if (fields.length === 0) return undefined
	return table(
		[t.name, t.type, t.required, t.description],
		fields.map(({ name, type, required, description, planned }) => [
			`\`${name}\``,
			`\`${type.replaceAll('|', '\\|')}\``,
			required ? t.yes : t.no,
			[planned && t.plannedField, plain(description)].filter(Boolean).join(' ')
		])
	)
}

function exampleBlocks({ name }, { title, input, output }, { language, t }) {
	const texts = JSON.stringify([input, output])
	return [
		`### ${plain(title[language])}`,
		t.call,
		fence({ name, arguments: input }),
		t.returns,
		fence(output),
		[
			texts.includes('"$fixture.') && t.placeholders.fixture,
			texts.includes('"$any"') && t.placeholders.any
		]
			.filter(Boolean)
			.join(' ')
	]
}

const fence = (value) => `\`\`\`json\n${JSON.stringify(value, null, 2)}\n\`\`\``
