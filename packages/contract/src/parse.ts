import { createValidator, problemsOf, type Validator } from './validator.js'
import {
	hasKeyword,
	PLANNED_KEYWORD,
	resolveRefs,
	visitSchemas,
	withoutKeyword,
	withoutPlanned
} from './json-schema.js'
import { checkTool } from './tool-rules.js'
import type { Contract, Finding, JsonSchema, Tool, ToolDeclaration, ToolExample } from './types.js'

const TOOL_SCHEMA = 'schema/tool.schema.json'
const LISTS_SCHEMA = 'schema/lists.schema.json'
const INSTRUCTIONS = 'instructions.en.md'
/** File of each list → name of its definition in lists.schema.json. */
const LISTS = {
	'categories.json': 'categories',
	'verbs.json': 'verbs',
	'studios.json': 'studios',
	'studio-urls.json': 'studioUrls',
	'needs.json': 'needs',
	'errors.json': 'errors',
	'released.json': 'released'
}
const REQUIRED = [TOOL_SCHEMA, LISTS_SCHEMA, INSTRUCTIONS, ...Object.keys(LISTS)]
const SHAPE_FILE = /^shapes\/([a-z]+)\.schema\.json$/
const TOOL_FILE = /^tools\/[^/]+\/[^/]+\.tool\.json$/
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
		tools: []
	}

	const validateTool = validator.compile(json.get(TOOL_SCHEMA) as JsonSchema)
	for (const [file, value] of json) {
		if (!TOOL_FILE.test(file)) continue
		const declaration = value as ToolDeclaration
		const tool: Tool = { ...declaration, file }
		for (const part of ['input', 'output'] as const) {
			try {
				tool[part] = resolveRefs(declaration[part] ?? {}, file, shapeFiles)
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
		splitPlanned(tool, (rule, message) => add(tool.file, rule, message))
		for (const part of [tool.input, tool.planned?.output ?? tool.output])
			checkFields(part, (message) => add(tool.file, 'languages', message))
		checkTool(tool, contract, validator, (rule, message) => add(tool.file, rule, message))
	}
	return { contract: findings.length > 0 ? null : contract, findings }
}

function readJson(files: ContractFiles, add: Add): Map<string, unknown> {
	const json = new Map<string, unknown>()
	for (const file of REQUIRED) if (!files.has(file)) add(file, 'file', 'missing')
	for (const [file, text] of [...files].sort(([a], [b]) => (a < b ? -1 : 1))) {
		if (/(?:^|\/)README\.md$/.test(file) || file === INSTRUCTIONS) continue
		if (!REQUIRED.includes(file) && !SHAPE_FILE.test(file) && !TOOL_FILE.test(file)) {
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
	for (const [file, name] of Object.entries(LISTS)) {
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
		studioUrls: json.get('studio-urls.json') as Contract['studioUrls'],
		needs: read<'needs', Contract['needs'][number]>('needs.json', 'needs'),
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
	for (const { code, how_to_fix, message } of lists.errors) {
		for (const texts of [how_to_fix, message]) {
			if (texts && placeholdersOf(texts.en) !== placeholdersOf(texts.fr))
				add('errors.json', 'languages', `${code}: en and fr do not use the same {values}`)
		}
	}
	return lists
}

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
				const shape = withoutPlanned(resolveRefs(definition, file, files))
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
 * Takes what is planned out of the result and of the examples: a server that reads the contract then serves what it
 * did before, and nothing more.
 */
function splitPlanned(tool: Tool, add: (rule: string, message: string) => void) {
	const { output, examples } = tool
	const served = withoutPlanned(output)
	if (hasKeyword(tool.input, PLANNED_KEYWORD) || hasKeyword(served, PLANNED_KEYWORD)) {
		add('planned', `${PLANNED_KEYWORD} is only for a field of a result, and its value is true`)
		// Said once: the validator does not know this keyword.
		tool.input = withoutKeyword(tool.input, PLANNED_KEYWORD)
	}
	const coming = examples.filter(({ planned }) => planned)
	const isPlanned = hasKeyword(output, PLANNED_KEYWORD)
	if (isPlanned !== coming.length > 0)
		add(
			'planned',
			isPlanned
				? 'a planned field needs an example marked as planned'
				: 'an example is marked as planned, and no field of the result is'
		)
	if (!isPlanned) return
	tool.output = withoutKeyword(served, PLANNED_KEYWORD)
	tool.examples = examples.filter(({ planned }) => !planned)
	tool.planned = { output, examples: coming.map(withoutMark) }
	if (tool.examples.length === 0) add('planned', 'an example must show what is served')
}

const withoutMark = ({ id, given, title, input, output }: ToolExample): ToolExample => ({
	id,
	given,
	title,
	input,
	output
})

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
