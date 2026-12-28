// docs/reference/<language>/settings-<page>.md: what studio_open and generation_open can put in place
// on each page of the site. Everything comes from the file of the addresses, which the site writes.
import {
	isAlone,
	isReadFor,
	latestOnlyTabs,
	settingsOf,
	startsOf,
	tabsOf
} from '@gripforgeai/mcp-contract'
import { code, link, plain, table, withCode } from './markdown.mjs'

/** @typedef {import('@gripforgeai/mcp-contract').UrlPage} UrlPage */
/** @typedef {import('@gripforgeai/mcp-contract').UrlParam} UrlParam */
/** @typedef {{ language: 'en' | 'fr', t: any, manifest: any }} Context */

const nameOf = ({ id }) => `settings-${id}`
const isStudio = ({ generators }) => !generators

/** @returns {[name: string, blocks: (string | undefined)[]][]} */
export function settingsPages(context) {
	return context.manifest.studioUrls.pages.map((page) => [
		nameOf(page),
		isStudio(page) ? studioPage(page, context) : creationPage(page, context)
	])
}

/** The list of these pages: for the index, or only those of one tool. */
export function settingsList({ language, t, manifest }, tool) {
	const pages = manifest.studioUrls.pages.filter(
		(page) => !tool || (isStudio(page) ? 'studio_open' : 'generation_open') === tool
	)
	if (pages.length === 0) return undefined
	const line = (page) =>
		`- [${plain(titleOf(page, { language, t, manifest }))}](${nameOf(page)}.md)${
			isAwaited(page, manifest) || isPlanned(page, manifest)
				? ` (${t.settings.comingMark})`
				: ''
		}`
	return pages.map(line).join('\n')
}

const siteTitle = ({ id }, { language, manifest }) =>
	manifest.pages.find((page) => page.id === id).title[language]
const titleOf = (page, context) => context.t.settings.title(siteTitle(page, context))

/** The site does not write this page yet: studio-urls-awaited.json gives it. */
const isAwaited = ({ id }, { awaitedPages }) => awaitedPages.includes(id)

/** The site has this page, and no server opens it yet: studios.json says so. */
const isPlanned = ({ id }, { pages }) =>
	pages.find((page) => page.id === id).availability === 'planned'

const head = (page, context, tool) => [
	`# ${plain(titleOf(page, context))}`,
	`[${context.t.reference}](README.md) / ${link(tool)}`,
	isAwaited(page, context.manifest)
		? context.t.settings.coming
		: isPlanned(page, context.manifest) && context.t.settings.notOpened
]

/** @param {UrlPage} page @param {Context} context */
function studioPage(page, context) {
	const t = context.t.settings
	const tabs = tabsOf(page)
	const only = (id) => page.tabs?.find((tab) => tab.id === id)?.only
	const settings = settingsOf(page)
	const section = (title, params) =>
		params.length > 0 && [`## ${title}`, paramTable(params, page, context)]
	const tabsTable = table(
		[t.tab, t.opens],
		tabs.map((tab) => [
			[code(tab), only(tab) && t.only(t.onlyFor[only(tab)] ?? only(tab))]
				.filter(Boolean)
				.join(', '),
			isAlone(page, tab) ? t.embedded : t.normal
		])
	)
	return [
		...head(page, context, 'studio_open'),
		t.studio,
		...(tabs.length > 0
			? [`## ${t.tabs}`, tabsTable]
			: [page.embed ? t.embedded : `${t.normal}.`]),
		versionNote(page, t),
		...[
			section(
				t.everyTab,
				settings.filter((param) => !param.tabs)
			),
			...tabs.map((tab) =>
				section(
					`${t.tab} ${code(tab)}`,
					settings.filter((param) => param.tabs?.includes(tab))
				)
			)
		]
			.filter(Boolean)
			.flat(),
		settings.length === 0 && t.noSetting
	]
}

/** @param {UrlPage} page @param {Context} context */
function creationPage(page, context) {
	const t = context.t.settings
	const { language } = context
	const more = settingsOf(page).filter(({ catalog }) => !catalog)
	return [
		...head(page, context, 'generation_open'),
		t.creation,
		...page.generators.flatMap((generator) => {
			const { tag } = generator
			const params = page.params.filter(
				(param) => param.catalogOf?.includes(tag) && isReadFor(param, generator)
			)
			return [
				`## ${code(tag)}`,
				startsList(startsOf(page, generator), t),
				params.length > 0
					? table(
							[t.name, t.effect],
							params.map(({ catalog, effect }) => [
								code(catalog),
								withCode(inTool(effect[language]))
							])
						)
					: t.noParam
			]
		}),
		...(more.length > 0 ? [`## ${t.more}`, t.moreText, paramTable(more, page, context)] : [])
	]
}

/** The site names a starting image `concept` in its addresses: the tool takes it as `asset_id`. */
const inTool = (text) => text.replaceAll('`concept`', '`asset_id`')

/** What `asset_id` and `job_id` are for this generator, or that they are refused. */
const startsList = ({ image, settingsOf, job }, t) =>
	[
		`- ${t.argument(code('asset_id'), image ? t.image : settingsOf ? t.settingsOf : t.refused)}`,
		`- ${t.argument(code('job_id'), job ? t.job : t.refused)}`
	].join('\n')

/** The tabs where the argument `version` is not read. */
function versionNote(page, t) {
	const tabs = latestOnlyTabs(page)
	return tabs.length > 0 && t.latestOnly(tabs.map(code).join(', '))
}

/** @param {UrlParam[]} params @param {UrlPage} page */
function paramTable(params, page, { language, t: { settings: t } }) {
	return table(
		[t.name, t.value, t.needs, t.effect],
		params.map((param) => [
			code(param.name),
			valueOf(param, t),
			needsOf(param, page, t),
			[
				withCode(param.effect[language]),
				param.prepares && t.prepares,
				param.type === 'text' && !isCarried(param, page)
					? t.notCarried
					: param.embed === false && t.notEmbedded
			]
				.filter(Boolean)
				.join(' ')
		])
	)
}

/**
 * A free text is never in an address: only the page shown alone can receive it, by its session. So it needs a tab that
 * opens alone, on a page that reads it there.
 */
function isCarried({ embed, tabs }, page) {
	if (embed === false || !page.embed) return false
	return tabs ? tabs.some((tab) => isAlone(page, tab)) : true
}

function needsOf({ requires = {}, only }, page, t) {
	// In an address a yes or no is 1 or 0: the tool takes a boolean.
	const isFlag = (name) =>
		page.params.some((other) => other.name === name && other.type === 'flag')
	const given = (name, value) => (isFlag(name) ? value === '1' : value)
	const needs = Object.entries(requires).map(([name, values]) =>
		[code(name), values.map((value) => code(given(name, value))).join(` ${t.or} `)]
			.filter(Boolean)
			.join(' = ')
	)
	return [only && t.only(t.onlyFor[only] ?? only), ...needs].filter(Boolean).join(', ')
}

const range = ({ min, max }, t) => (min === undefined ? '' : ` ${t.from(min, max)}`)

/** How the value is given to the tool. The server turns it into what the address holds. */
function valueOf(param, t) {
	const { type, values, counts, max, sliders } = param
	switch (type) {
		case 'choice':
			return values.map(code).join(', ')
		case 'number':
			return `${t.number}${range(param, t)}`
		case 'numbers':
			return `${t.numbers(counts.join(` ${t.or} `))}${range(param, t)}`
		case 'flag':
			return `${code('true')}, ${code('false')}`
		case 'color':
			return code('#rrggbb')
		case 'names':
			return t.names(max)
		case 'record':
			return `${t.record}${range(param, t)}`
		case 'sliders':
			return `${t.object}${Object.entries(sliders)
				.map(([name, slider]) => `${code(name)}${range(slider, t)}`)
				.join(', ')}`
		case 'pairs':
			return t.pairs
		case 'name':
			return t.text
		case 'text':
			// Words of the user, such as a request: the session of the embedded page carries them, not the address.
			return t.freeText(max)
		default:
			// The site may add a type: better no page than a page that says nothing about it.
			throw new Error(`studio-urls.json: unknown type "${type}" of "${param.name}"`)
	}
}
