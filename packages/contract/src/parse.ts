import { createValidator, problemsOf, type Validator } from './validator.js'
import { isObject, resolveRefs, SHORT_KEYWORD, shortFormOf, visitSchemas } from './json-schema.js'
import { openableSchemas, repeatedIds } from './studio-urls.js'
import { checkGuide, checkGuideIndex } from './guide-rules.js'
import { checkTool } from './tool-rules.js'
import type {
	Contract,
	Finding,
	Guide,
	GuideDeclaration,
	JsonSchema,
	StudioUrls,
	Tool,
	ToolDeclaration,
	UrlPage
} from './types.js'

const TOOL_SCHEMA = 'schema/tool.schema.json'
const LISTS_SCHEMA = 'schema/lists.schema.json'
const GUIDE_SCHEMA = 'schema/guide.schema.json'
const INSTRUCTIONS = 'instructions.en.md'
const STUDIO_URLS = 'studio-urls.json'
/**
 * Pages that the site does not write yet, in the form it will give them. The file of the site is copied as it is, so
 * a page that a tool must already offer waits here. The file may be absent: nothing is awaited then.
 */
const AWAITED_URLS = 'studio-urls-awaited.json'
/** File of each list → name of its definition in lists.schema.json. */
const LISTS = {
	'categories.json': 'categories',
	'verbs.json': 'verbs',
	'studios.json': 'studios',
	[STUDIO_URLS]: 'studioUrls',
	'needs.json': 'needs',
	'guides.json': 'guides',
	'errors.json': 'errors',
	'released.json': 'released'
}
const REQUIRED = [TOOL_SCHEMA, LISTS_SCHEMA, GUIDE_SCHEMA, INSTRUCTIONS, ...Object.keys(LISTS)]
const KNOWN = [...REQUIRED, AWAITED_URLS]
const SHAPE_FILE = /^shapes\/([a-z]+)\.schema\.json$/
const TOOL_FILE = /^tools\/[^/]+\/[^/]+\.tool\.json$/
const GUIDE_FILE = /^guides\/[^/]+\.guide\.json$/
/** Longest description inside an input or a result, as for a parameter in tool.schema.json. */
const FIELD_DESCRIPTION = 160

type Add = (file: string, rule: string, message: string) => void

/** Text of the files by path, relative to the folder of the contract. */
export type ContractFiles = ReadonlyMap<string, string>

/** Reads a contract and applies every rule about its content. `contract` is null when one fails. */
export function parseContract(files: ContractFiles): {
	contract: Contract | null
	findings: Finding[]
} {
	const findings: Finding[] = []
	const add: Add = (file, rule, message) => findings.push({ file, rule, message })
	const json = readJson(files, add)
	if (findings.length > 0) return { contract: null, findings }

	const lists = readLists(json, add)
	if (!lists) return { contract: null, findings }
	const shapeFiles = new Map(
		[...json].filter(([file]) => SHAPE_FILE.test(file)) as [string, JsonSchema][]
	)
	const validator = createValidator()
	const contract: Contract = {
		...lists,
		instructions: files.get(INSTRUCTIONS)!.trim(),
		shapes: readShapes(shapeFiles, validator, add),
		tools: [],
		guides: []
	}

	// The lists of the site are read where they are: a tool file never copies them.
	const targets = new Map([
		...shapeFiles,
		[STUDIO_URLS, { $defs: openableSchemas(lists.studioUrls) }] as const
	])
	const validateTool = validator.compile(json.get(TOOL_SCHEMA) as JsonSchema)
	for (const [file, value] of json) {
		if (!TOOL_FILE.test(file)) continue
		const declaration = value as ToolDeclaration
		const tool: Tool = { ...declaration, file }
		for (const part of ['input', 'output'] as const) {
			try {
				tool[part] = resolveRefs(declaration[part] ?? {}, file, targets)
			} catch (error) {
				add(file, 'json-schema', `${part}: ${(error as Error).message}`)
			}
		}
		// The input is checked with its references followed: a shared parameter obeys the same rules.
		const problems = problemsOf(validateTool, {
			...declaration,
			...(declaration.input ? { input: tool.input } : {})
		})
		for (const problem of problems) add(file, 'schema', problem)
		if (!findings.some((finding) => finding.file === file)) contract.tools.push(tool)
	}
	for (const tool of contract.tools) {
		for (const part of [tool.input, tool.output])
			checkFields(part, (message) => add(tool.file, 'languages', message))
		visitSchemas(tool.input, (schema) => {
			if (shortFormOf(schema))
				add(
					tool.file,
					'short-form',
					`no ${SHORT_KEYWORD} in the arguments: a call needs them all`
				)
		})
		checkShortForms(tool.output, (message) => add(tool.file, 'short-form', message))
		checkTool(tool, contract, validator, (rule, message) => add(tool.file, rule, message))
	}
	readGuides(json, contract, validator, add)
	return { contract: findings.length > 0 ? null : contract, findings }
}

/** The recipes are read last: they call the tools, and are checked against them. */
function readGuides(
	json: Map<string, unknown>,
	contract: Contract,
	validator: Validator,
	add: Add
) {
	const validate = validator.compile(json.get(GUIDE_SCHEMA) as JsonSchema)
	for (const [file, value] of json) {
		if (!GUIDE_FILE.test(file)) continue
		const problems = problemsOf(validate, value)
		for (const problem of problems) add(file, 'schema', problem)
		if (problems.length === 0) contract.guides.push({ ...(value as GuideDeclaration), file })
	}
	const repeated = (values: string[]) =>
		new Set(values.filter((value, i) => values.indexOf(value) !== i))
	const names: [string, (guide: Guide) => string][] = [
		['id', ({ id }) => id],
		['skill', ({ skill }) => skill.name]
	]
	for (const [what, read] of names)
		for (const value of repeated(contract.guides.map(read)))
			add('guides', 'duplicate', `${what} "${value}" is written twice`)
	checkGuideIndex(contract, (rule, message) => add('guides.json', rule, message))
	for (const guide of contract.guides)
		checkGuide(guide, contract, validator, (rule, message) => add(guide.file, rule, message))
}

function readJson(files: ContractFiles, add: Add): Map<string, unknown> {
	const json = new Map<string, unknown>()
	for (const file of REQUIRED) if (!files.has(file)) add(file, 'file', 'missing')
	for (const [file, text] of [...files].sort(([a], [b]) => (a < b ? -1 : 1))) {
		if (/(?:^|\/)README\.md$/.test(file) || file === INSTRUCTIONS) continue
		if (
			!KNOWN.includes(file) &&
			!SHAPE_FILE.test(file) &&
			!TOOL_FILE.test(file) &&
			!GUIDE_FILE.test(file)
		) {
			add(file, 'file', 'this file has no place in the contract')
			continue
		}
		try {
			const value: unknown = JSON.parse(text)
			if (typeof value !== 'object' || value === null) throw new Error('not an object')
			json.set(file, value)
		} catch (error) {
			add(file, 'json', (error as Error).message)
		}
	}
	return json
}

function readLists(json: Map<string, unknown>, add: Add) {
	const schemas = { 'tool.schema.json': TOOL_SCHEMA, 'lists.schema.json': LISTS_SCHEMA }
	const validator = createValidator(
		Object.fromEntries(
			Object.entries(schemas).map(([name, file]) => [name, json.get(file) as JsonSchema])
		)
	)
	let valid = true
	const awaited = json.has(AWAITED_URLS) ? { [AWAITED_URLS]: 'studioUrlsAwaited' } : {}
	for (const [file, name] of Object.entries({ ...LISTS, ...awaited })) {
		const validate = validator.compile({ $ref: `lists.schema.json#/$defs/${name}` })
		for (const problem of problemsOf(validate, json.get(file))) {
			add(file, 'schema', problem)
			valid = false
		}
	}
	if (!valid) return null

	const read = <Key extends string, Item>(file: string, key: Key) =>
		(json.get(file) as Record<Key, Item[]>)[key]
	const lists = {
		categories: read<'categories', Contract['categories'][number]>(
			'categories.json',
			'categories'
		),
		verbs: read<'verbs', Contract['verbs'][number]>('verbs.json', 'verbs'),
		pages: read<'pages', Contract['pages'][number]>('studios.json', 'pages'),
		...withAwaitedPages(
			json.get(STUDIO_URLS) as StudioUrls,
			(json.get(AWAITED_URLS) as { pages: UrlPage[] } | undefined)?.pages ?? [],
			add
		),
		needs: read<'needs', Contract['needs'][number]>('needs.json', 'needs'),
		guideIndex: guideIndexOf(json.get('guides.json') as Contract['guideIndex']),
		errors: read<'errors', Contract['errors'][number]>('errors.json', 'errors'),
		released: json.get('released.json') as Contract['released']
	}
	const identifiers: [string, string[]][] = [
		['categories.json', lists.categories.map(({ id }) => id)],
		// An object belongs to one category: the name of a tool says where it is.
		['categories.json', lists.categories.flatMap(({ objects }) => objects)],
		['verbs.json', lists.verbs.map(({ id }) => id)],
		['studios.json', lists.pages.map(({ id }) => id)],
		['needs.json', lists.needs.map(({ id }) => id)],
		['errors.json', lists.errors.map(({ code }) => code)]
	]
	for (const [file, values] of identifiers) {
		for (const value of new Set(values.filter((item, i) => values.indexOf(item) !== i)))
			add(file, 'duplicate', `"${value}" is listed twice`)
	}
	for (const id of repeatedIds(lists.studioUrls))
		add(STUDIO_URLS, 'duplicate', `"${id}" is listed twice`)
	for (const { code, how_to_fix, message } of lists.errors) {
		for (const texts of [how_to_fix, message]) {
			if (texts && placeholdersOf(texts.en) !== placeholdersOf(texts.fr))
				add('errors.json', 'languages', `${code}: en and fr do not use the same {values}`)
		}
	}
	return lists
}

/**
 * The pages of the site, followed by those it does not write yet. A page that the site writes is refused here: the copy
 * of its file is the only source from then on.
 */
function withAwaitedPages(site: StudioUrls, awaited: UrlPage[], add: Add) {
	const ids = awaited.map(({ id }) => id)
	const pages = awaited.filter(({ id }, i) => ids.indexOf(id) === i)
	for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i)))
		add(AWAITED_URLS, 'duplicate', `"${id}" is listed twice`)
	const written = (id: string) => site.pages.some((page) => page.id === id)
	for (const { id } of pages.filter(({ id }) => written(id)))
		add(
			AWAITED_URLS,
			'studio-urls',
			`"${id}": the site writes this page now: take it out of this file`
		)
	const added = pages.filter(({ id }) => !written(id))
	return {
		studioUrls: { ...site, pages: [...site.pages, ...added] },
		awaitedPages: added.map(({ id }) => id)
	}
}

/** Keys are read one by one: `schema` is not part of what is served. */
const guideIndexOf = ({ title, skill, intro, limits }: Contract['guideIndex']) => ({
	title,
	skill,
	intro,
	limits
})

const placeholdersOf = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join()

function readShapes(
	files: ReadonlyMap<string, JsonSchema>,
	validator: Validator,
	add: Add
): Contract['shapes'] {
	const shapes: Contract['shapes'] = {}
	for (const [file, { $defs }] of files) {
		const definitions = Object.entries(($defs ?? {}) as Record<string, JsonSchema>)
		if (definitions.length === 0) add(file, 'json-schema', 'no $defs: nothing can use it')
		for (const [name, definition] of definitions) {
			try {
				const shape = resolveRefs(definition, file, files)
				validator.compile(shape)
				shapes[`${SHAPE_FILE.exec(file)![1]}/${name}`] = shape
				checkFields(definition, (message) => add(file, 'languages', `${name}: ${message}`))
			} catch (error) {
				add(file, 'json-schema', `${name}: ${(error as Error).message}`)
			}
		}
	}
	return shapes
}

/**
 * Only a parameter must have a description, which tool.schema.json says. Anywhere else (a field of a
 * result, an item of a list, an alternative) it may be left out, but not written in one language.
 */
function checkFields(schema: JsonSchema, add: (message: string) => void) {
	visitSchemas(schema, ({ description, 'x-fr': french }) => {
		if (description === undefined && french === undefined) return
		for (const [key, text] of Object.entries({ description, 'x-fr': french })) {
			if (typeof text !== 'string' || !text.trim())
				add(`a description needs both languages: ${key} is missing or empty`)
			else if ([...text].length > FIELD_DESCRIPTION)
				add(`${key} is over ${FIELD_DESCRIPTION} characters: "${text.slice(0, 30)}…"`)
		}
	})
}

/** An agent that reads a short form must know which tool gives the whole one. */
function checkShortForms(output: JsonSchema, add: (message: string) => void) {
	visitSchemas(output, (node) => {
		const short = shortFormOf(node)
		// Its form is checked where the schema is compiled.
		if (!short || !isObject(short.schema)) return
		const { whole_in, schema } = short
		checkFields(schema, add)
		// Without a text, the instructions say how to read the field: see contract/schema/README.md.
		if (schema.description !== undefined && !String(schema.description).includes(whole_in))
			add(`the description of ${SHORT_KEYWORD} must name ${whole_in}`)
		visitSchemas(schema, ({ $ref }) => {
			if ($ref !== undefined) add(`no $ref in ${SHORT_KEYWORD}: ${String($ref)}`)
		})
	})
}
