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

/** On a field of a result: documented as coming, not served. */
export const PLANNED_KEYWORD = 'x-planned'

export const hasKeyword = (schema: JsonSchema, keyword: string): boolean => {
	let found = false
	visitSchemas(schema, (node) => (found ||= Object.hasOwn(node, keyword)))
	return found
}

/** The same schema without the fields marked as planned, at any depth. */
export function withoutPlanned(schema: JsonSchema): JsonSchema {
	const { properties, required } = schema
	const isServed = (name: string) => {
		const field = isObject(properties) && Object.hasOwn(properties, name) && properties[name]
		return !(isObject(field) && field[PLANNED_KEYWORD] === true)
	}
	const served = {
		...schema,
		...(isObject(properties) && {
			properties: Object.fromEntries(
				Object.entries(properties).filter(([name]) => isServed(name))
			)
		}),
		...(Array.isArray(required) && { required: required.filter(isServed) })
	}
	return mapSchemas(served, withoutPlanned)
}

/**
 * Replaces every `$ref` by the shape it points to: clients of MCP do not all follow references.
 * A reference leads to a `$defs` entry of a file of `shapes/`, and may only add a description, in both
 * languages: with one of them, the other would still say what the shape says.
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
