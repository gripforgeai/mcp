import { posix } from 'node:path'
import type { JsonSchema } from './types.js'

const MAPS = ['properties', 'patternProperties', '$defs', 'dependentSchemas']
const LISTS = ['anyOf', 'oneOf', 'allOf', 'prefixItems']
const SINGLES = ['items', 'additionalProperties', 'contains', 'then', 'else']
/** Their verdict is used the other way round, or bears on a name: an example value never sits there. */
const CONDITIONS = ['if', 'not', 'propertyNames']

export const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value)

/** Copies a schema with every schema directly inside it replaced by `change(it)`. */
export function mapSchemas(
	schema: JsonSchema,
	change: (child: JsonSchema) => JsonSchema,
	keywords = [...SINGLES, ...CONDITIONS]
): JsonSchema {
	const apply = (value: unknown) => (isObject(value) ? change(value) : value)
	return Object.fromEntries(
		Object.entries(schema).map(([keyword, value]) => {
			if (MAPS.includes(keyword) && isObject(value))
				return [
					keyword,
					Object.fromEntries(Object.entries(value).map(([k, v]) => [k, apply(v)]))
				]
			if (LISTS.includes(keyword) && Array.isArray(value)) return [keyword, value.map(apply)]
			return [keyword, keywords.includes(keyword) ? apply(value) : value]
		})
	)
}

/** Calls `visit` on the schema and on every schema inside it. */
export function visitSchemas(schema: JsonSchema, visit: (node: JsonSchema) => void): void {
	visit(schema)
	mapSchemas(schema, (child) => {
		visitSchemas(child, visit)
		return child
	})
}

/** The same schema without one keyword, at any depth. A property that has the same name stays. */
export function withoutKeyword(schema: JsonSchema, keyword: string): JsonSchema {
	const rest = Object.fromEntries(Object.entries(schema).filter(([key]) => key !== keyword))
	return mapSchemas(rest, (child) => withoutKeyword(child, keyword))
}

/**
 * The same schema without `additionalProperties: false`: an object accepts a field that it does not name. A list of free
 * keys (`additionalProperties: { … }`) stays, and so does a condition (`if`, `not`): opened, its verdict would change.
 */
export function withoutClosing(schema: JsonSchema): JsonSchema {
	const { additionalProperties, ...rest } = schema
	return mapSchemas(additionalProperties === false ? rest : schema, withoutClosing, SINGLES)
}

/**
 * Keyword that gives the short form of a schema: `{ whole_in, schema }`. A form that several tools repeat is
 * then sent whole by the tool `whole_in` only. Its value is defined in validator.ts.
 */
export const SHORT_KEYWORD = 'x-short'
export interface ShortForm {
	whole_in: string
	schema: JsonSchema
}
export const shortFormOf = (schema: JsonSchema) => schema[SHORT_KEYWORD] as ShortForm | undefined

/** The schema as the tool `name` sends it: each short form replaces its schema, except in the tool it names. */
export function withShortForms(schema: JsonSchema, name: string): JsonSchema {
	const { [SHORT_KEYWORD]: short, ...whole } = schema as { [SHORT_KEYWORD]?: ShortForm }
	if (short && short.whole_in !== name) return short.schema
	return mapSchemas(whole, (child) => withShortForms(child, name))
}

/**
 * Replaces every `$ref` by the shape it points to: clients of MCP do not all follow references.
 * A reference leads to a `$defs` entry of one of `files` (a shape, or a list of the site), and may only add a
 * description, in both languages: with one of them, the other would still say what the shape says.
 * @throws when a reference leads nowhere, elsewhere, or back to itself
 */
export function resolveRefs(
	schema: JsonSchema,
	file: string,
	files: ReadonlyMap<string, JsonSchema>,
	parents: readonly string[] = []
): JsonSchema {
	const { $ref, ...siblings } = schema
	if ($ref === undefined)
		return mapSchemas(schema, (child) => resolveRefs(child, file, files, parents))

	const extra = Object.keys(siblings).filter((key) => key !== 'description' && key !== 'x-fr')
	if (extra.length > 0) throw new Error(`$ref cannot be combined with ${extra.join(', ')}`)
	if (Object.keys(siblings).length === 1)
		throw new Error('$ref can only be described again in both languages: description and x-fr')
	const [path = '', pointer = ''] = String($ref).split('#')
	const target = path ? posix.join(posix.dirname(file), path) : file
	const name = /^\/\$defs\/([\w-]+)$/.exec(pointer)?.[1]
	const definitions = files.get(target)?.$defs
	const definition =
		name && isObject(definitions) && Object.hasOwn(definitions, name)
			? definitions[name]
			: undefined
	if (!isObject(definition)) throw new Error(`$ref leads to no shape: ${String($ref)}`)
	if (Object.keys(siblings).length > 0 && shortFormOf(definition))
		throw new Error(`a shape with ${SHORT_KEYWORD} cannot be described again: ${String($ref)}`)
	const key = `${target}#${name}`
	if (parents.includes(key)) throw new Error(`$ref leads back to itself: ${String($ref)}`)
	return { ...resolveRefs(definition, target, files, [...parents, key]), ...siblings }
}

/** Keyword added by {@link acceptPlaceholders}, defined in validator.ts. */
export const PLACEHOLDER_KEYWORD = 'gf-placeholder'

/** The same schema, where a placeholder is also accepted in place of any value. */
export function acceptPlaceholders(schema: JsonSchema): JsonSchema {
	return {
		anyOf: [{ [PLACEHOLDER_KEYWORD]: true }, mapSchemas(schema, acceptPlaceholders, SINGLES)]
	}
}
