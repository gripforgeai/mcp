// What the addresses of the site accept (studio-urls.json), and the tools that open a page with them.
// The file is written by the site: here it is read, never changed.
import { isObject } from './json-schema.js'
import type {
	Contract,
	Finding,
	PageGenerator,
	StudioUrls,
	Tool,
	UrlPage,
	UrlParam
} from './types.js'

const FILE = 'studio-urls.json'
/** The page that shows a studio alone, for a user who is not signed in. */
const EMBED_PAGE = 'studio-embed'
/** The server writes these itself, from the arguments of the tool: they are not settings. */
const OWN_ARGUMENTS = [
	'tab',
	'version',
	'source',
	'kind',
	'concept',
	'variant',
	'generation'
] as const

/** Tabs of a studio: segments of its address, or values of its parameter `tab`. */
export const tabsOf = ({ tabs, params }: UrlPage): string[] =>
	tabs?.map(({ id }) => id) ??
	params.filter(({ name }) => name === 'tab').flatMap(({ values }) => values ?? [])

export const isSetting = ({ name }: { name: string }): boolean =>
	!(OWN_ARGUMENTS as readonly string[]).includes(name)

/** A page opened for this generator reads this parameter: nothing it needs is contradicted. */
export const isReadFor = ({ requires = {} }: UrlParam, { with: opened }: PageGenerator): boolean =>
	Object.entries(requires).every(([name, values]) => {
		const value = opened[name]
		return value === undefined || values.length === 0 || values.includes(value)
	})

/**
 * What `generation_open` can start from, for a generator of a creation page. The file of the site only says these
 * two limits in words: a starting image opens the page on the image, never on the text, and the page
 * that creates a model shows again a drawing, not a model.
 */
export function startsOf(page: UrlPage, generator: PageGenerator) {
	const { source } = generator.with
	const reads = (searched: string) =>
		page.params.some((param) => param.name === searched && isReadFor(param, generator))
	return {
		image: reads('concept') && source !== 'text',
		settingsOf: reads('variant'),
		job: reads('generation') && (page.id !== 'create' || source === 'text')
	}
}

/** Tabs of a studio that always open the latest version. */
export function latestOnlyTabs(page: UrlPage): string[] {
	const version = page.params.find(({ name }) => name === 'version')
	if (version && !version.tabs) return []
	return tabsOf(page).filter((tab) => !version?.tabs?.includes(tab))
}

/** The closed lists that the arguments of `studio_open` and `generation_open` take from the site. */
export function openableNames({ pages }: StudioUrls) {
	const studios = pages.filter(({ generators }) => !generators)
	const unique = (names: string[]) => [...new Set(names)]
	return {
		tabs: unique(studios.flatMap(tabsOf)),
		settings: unique(
			studios.flatMap(({ params }) => params.filter(isSetting).map(({ name }) => name))
		),
		generators: unique(
			pages.flatMap(({ generators }) => generators?.map(({ tag }) => tag) ?? [])
		)
	}
}

/** The same page has the same path everywhere, and the tools name exactly what the site knows. */
export function checkStudioUrls({ pages, studioUrls, tools }: Contract): Finding[] {
	const finding = (file: string, message: string) => ({ file, rule: 'studio-urls', message })
	const paths = new Map(pages.map(({ id, path }) => [id, path]))
	const routes = studioUrls.pages.flatMap(({ id, route, embed }) => [
		[id, route] as const,
		...(embed ? [[EMBED_PAGE, embed.route] as const] : [])
	])
	const names = openableNames(studioUrls)
	const expected: [tool: string, argument: string, names: string[]][] = [
		['generation_open', 'generator', names.generators],
		['studio_open', 'tab', names.tabs],
		['studio_open', 'settings', names.settings]
	]
	return [
		...routes
			.filter(([id, route]) => paths.get(id) !== route)
			.map(([id, route]) =>
				finding(FILE, `"${id}": ${route} is not its path in studios.json`)
			),
		...expected.flatMap(([name, argument, list]) => {
			const tool = tools.find((item) => item.name === name)
			if (!tool || closedList(tool, argument).join() === list.join()) return []
			const quoted = list.map((item) => `"${item}"`).join(', ')
			return [finding(tool.file, `${argument}: must list exactly ${quoted}`)]
		})
	]
}

/** The values of an argument, or the names it takes when it is an object. */
function closedList({ input }: Tool, argument: string): unknown[] {
	const schema = isObject(input.properties) ? input.properties[argument] : undefined
	if (!isObject(schema)) return []
	const names = isObject(schema.propertyNames) ? schema.propertyNames.enum : schema.enum
	return Array.isArray(names) ? names : []
}
