// What the addresses of the site accept (studio-urls.json), and the tools that open a page with them.
// The file is written by the site: here it is read, never changed.
import { isObject } from './json-schema.js'
import type {
	Contract,
	Finding,
	JsonSchema,
	PageGenerator,
	StudioUrls,
	Tool,
	UrlPage,
	UrlParam
} from './types.js'

const FILE = 'studio-urls.json'
/**
 * Parameters of an address that an argument of a tool already gives, by argument. The site does not say it: this is the
 * only list kept by hand. The other parameters that the server fills are read in `with`, see {@link ownParamsOf}.
 */
const GIVEN_BY = {
	tab: ['tab'],
	version: ['version'],
	asset_id: ['concept', 'variant'],
	job_id: ['generation', 'g']
} as const
const GIVEN: readonly string[] = Object.values(GIVEN_BY).flat()

/** Tabs of a studio: segments of its address, or values of its parameter `tab`. */
export const tabsOf = ({ tabs, params }: UrlPage): string[] =>
	tabs?.map(({ id }) => id) ??
	params.filter(({ name }) => name === 'tab').flatMap(({ values }) => values ?? [])

/**
 * Whether this tab opens alone, for a user who is not signed in. The page shown alone lists its tabs; without a list, its
 * parameter `tab` says which values it does not read.
 */
export const isAlone = ({ embed, params }: UrlPage, tab: string): boolean =>
	Boolean(embed) &&
	(embed!.tabs?.includes(tab) ??
		!params.some(
			({ name, values, embed: read }) =>
				name === 'tab' && read === false && values?.includes(tab)
		))

const unique = (names: string[]) => [...new Set(names)]

/**
 * The parameters of a page that the server fills by itself: those that an argument gives, and those that open a
 * creation page on a generator. The same name may be a setting on another page, such as `source`.
 */
export function ownParamsOf({ params, generators = [] }: UrlPage): string[] {
	const own = [...GIVEN, ...generators.flatMap((generator) => Object.keys(generator.with))]
	return unique(params.map(({ name }) => name).filter((name) => own.includes(name)))
}

/** The other ones: what a tool offers to choose on this page. */
export function settingsOf(page: UrlPage): UrlParam[] {
	const own = ownParamsOf(page)
	return page.params.filter(({ name }) => !own.includes(name))
}

/** What is listed twice: a page, or a tab of a page. The name of a parameter may come back, in another tab. */
export function repeatedIds({ pages }: StudioUrls): string[] {
	const repeated = (items: { id: string }[]) =>
		unique(items.map(({ id }) => id).filter((id, i, ids) => ids.indexOf(id) !== i))
	return [
		...repeated(pages),
		...pages.flatMap(({ id, tabs = [] }) => repeated(tabs).map((tab) => `${id}/${tab}`))
	]
}

/** A page opened for this generator reads this parameter: nothing it needs is contradicted. */
export const isReadFor = ({ requires = {} }: UrlParam, { with: opened }: PageGenerator): boolean =>
	Object.entries(requires).every(([name, values]) => {
		const value = opened[name]
		return value === undefined || values.length === 0 || values.includes(value)
	})

/**
 * What `generation_open` can start from, for a generator of a creation page. A job shown again is `generation` in
 * the address, or `g` for a 3D model: the page that creates models also shows drawings.
 */
export function startsOf(page: UrlPage, generator: PageGenerator) {
	const reads = (searched: string) =>
		page.params.some((param) => param.name === searched && isReadFor(param, generator))
	return {
		image: reads('concept'),
		settingsOf: reads('variant'),
		job: GIVEN_BY.job_id.some(reads)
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
	return {
		tabs: unique(studios.flatMap(tabsOf)),
		settings: unique(studios.flatMap(settingsOf).map(({ name }) => name)),
		generators: unique(
			pages.flatMap(({ generators }) => generators?.map(({ tag }) => tag) ?? [])
		)
	}
}

/**
 * The same lists as schemas. A tool file points to them as to a shape, `studio-urls.json#/$defs/tab`, so that no list
 * is written twice.
 */
export function openableSchemas(studioUrls: StudioUrls): Record<string, JsonSchema> {
	const { tabs, settings, generators } = openableNames(studioUrls)
	return {
		tab: { type: 'string', enum: tabs },
		settingName: { enum: settings },
		generator: { type: 'string', enum: generators }
	}
}

/** The same page has the same path everywhere, and the tools name exactly what the site knows. */
export function checkStudioUrls({ pages, studioUrls, tools }: Contract): Finding[] {
	const finding = (file: string, message: string) => ({ file, rule: 'studio-urls', message })
	const paths = new Map(pages.map(({ id, path }) => [id, path]))
	/**
	 * The page that shows this one alone, for a user who is not signed in: the page of studios.json at that path.
	 * Several studios share one, and a page that only exists alone is its own.
	 */
	const aloneOf = ({ embed }: UrlPage) =>
		embed && pages.find(({ path }) => path === embed.route)?.id
	const names = openableNames(studioUrls)
	const expected: [tool: string, argument: string, names: string[]][] = [
		['generation_open', 'generator', names.generators],
		['studio_open', 'tab', names.tabs],
		['studio_open', 'settings', names.settings]
	]
	const idsOf = (isOpened: (page: UrlPage) => boolean) => {
		const opened = studioUrls.pages.filter(isOpened)
		return unique([
			...opened.map(({ id }) => id),
			...opened.flatMap((page) => aloneOf(page) ?? [])
		])
	}
	const opened: [tool: string, pages: string[]][] = [
		['generation_open', idsOf(({ generators }) => Boolean(generators))],
		['studio_open', idsOf(({ generators }) => !generators)]
	]
	return [
		...studioUrls.pages
			.filter(({ id, route }) => paths.get(id) !== route)
			.map(({ id, route }) =>
				finding(FILE, `"${id}": ${route} is not its path in studios.json`)
			),
		...studioUrls.pages
			.filter((page) => page.embed && !aloneOf(page))
			.map(({ id, embed }) =>
				finding(
					FILE,
					`"${id}": ${embed!.route}, its page alone, is not a path of studios.json`
				)
			),
		...expected.flatMap(([name, argument, list]) => {
			const tool = tools.find((item) => item.name === name)
			if (!tool || closedList(tool, argument).join() === list.join()) return []
			const quoted = list.map((item) => `"${item}"`).join(', ')
			return [finding(tool.file, `${argument}: must list exactly ${quoted}`)]
		}),
		...opened.flatMap(([name, ids]) => {
			const tool = tools.find((item) => item.name === name)
			if (!tool) return []
			const reflected = tool.reflects.map((item) => ('page' in item ? item.page : undefined))
			return ids
				.filter((id) => !reflected.includes(id))
				.map((id) => finding(tool.file, `reflects: "${id}" is missing: this tool opens it`))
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
