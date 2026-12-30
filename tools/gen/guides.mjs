// docs/guides/<language>/: the list of the recipes, and a page per recipe. The same pages are what doc_get serves: the
// server names each one after its file, takes its first paragraph as what doc_search shows, and cuts it at each title.
// Three blocks are for a reader of the repository and are left out by the server: the link to the other language, and
// the line that says where the page comes from.
import { GUIDES_DOC_ID } from '@gripforgeai/mcp-contract'
import { table } from './markdown.mjs'
import { LANGUAGES, TEXTS } from './texts.mjs'

/**
 * @param {import('@gripforgeai/mcp-contract').Manifest} manifest
 * @returns {[path: string, text: string][]}
 */
export function guidePages(manifest) {
	return LANGUAGES.flatMap((language) => {
		const context = { language, t: TEXTS[language], manifest }
		return [
			['README', indexPage(context)],
			...manifest.guides.map((guide) => [guide.id, guidePage(guide, context)])
		].map(([name, blocks]) => [
			`docs/guides/${language}/${name}.md`,
			`${blocks.filter(Boolean).join('\n\n')}\n`
		])
	})
}

const otherOf = (language) => LANGUAGES.find((item) => item !== language)

function indexPage({ language, t, manifest }) {
	const { title, intro, limits } = manifest.guideIndex
	return [
		`# ${title[language]}`,
		`[${t.otherLanguage}](../${otherOf(language)}/README.md)`,
		`${t.guides.generated} ${t.guides.readWith(GUIDES_DOC_ID)}`,
		intro[language],
		table(
			[t.guides.recipe, '`doc_id`', t.use],
			manifest.guides.map(({ id, doc_id, title, summary }) => [
				`[${title[language]}](${id}.md)`,
				`\`${doc_id}\``,
				summary[language]
			])
		),
		`## ${t.guides.limits}`,
		limits.map((limit) => `- ${limit[language]}`).join('\n')
	]
}

function guidePage(guide, context) {
	const { language, t } = context
	return [
		`# ${guide.title[language]}`,
		`[${t.guides.all}](README.md)`,
		`[${t.otherLanguage}](../${otherOf(language)}/${guide.id}.md)`,
		`${t.guides.generated} ${t.guides.readWith(guide.doc_id)}`,
		...guideBody(guide, context)
	]
}

/**
 * What a recipe says, without the links of its page: also the body of its skill.
 * @returns {string[]} blocks of Markdown
 */
export function guideBody(guide, { language, t, manifest }) {
	const isIn = (availability) => (name) =>
		manifest.tools.find((tool) => tool.name === name).availability === availability
	const names = (list) => list.map((name) => `\`${name}\``).join(', ')
	const planned = guide.tools.filter(isIn('planned'))
	const named = guide.named.filter(isIn('planned'))
	const previews = [...guide.tools, ...guide.named].filter(isIn('preview')).sort()
	const calls = guide.steps.flatMap(({ call }) => (call ? [JSON.stringify(call)] : []))
	return [
		// First, the line that doc_search shows.
		guide.summary[language],
		planned.length > 0 && `> ${t.guides.planned(names(planned))}`,
		named.length > 0 && `> ${t.guides.plannedNamed(names(named))}`,
		previews.length > 0 && `> ${t.guides.preview(names(previews))}`,
		guide.intro[language],
		`## ${t.guides.steps}`,
		guide.steps.map((step, index) => stepBlock(step, index, { language, t })).join('\n\n'),
		calls.some((text) => text.includes('$fixture.')) && t.guides.fixture,
		...(guide.sections ?? []).flatMap(({ title, text }) => [
			`## ${title[language]}`,
			text[language]
		])
	].filter(Boolean)
}

function stepBlock({ text, needs_yes, call }, index, { language, t }) {
	const mark = `${index + 1}. `
	const indent = (block) => block.replaceAll('\n', `\n${' '.repeat(mark.length)}`)
	const sentence = `${needs_yes ? `${t.guides.needsYes} ` : ''}${text[language]}`
	const blocks = [
		sentence,
		call && `\`\`\`json\n${JSON.stringify(call, null, 2)}\n\`\`\``
	].filter(Boolean)
	return mark + blocks.map(indent).join(`\n\n${' '.repeat(mark.length)}`)
}
