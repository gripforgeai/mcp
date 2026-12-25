// The fields of a schema as a flat list, for people: `job.result.assets[].name`.
import { isObject } from '@gripforgeai/mcp-contract'

/** @typedef {{ name: string, type: string, required: boolean, description: string, planned?: true }} Field */

/**
 * @param {object} schema
 * @param {'en' | 'fr'} language
 * @returns {Field[]}
 */
export function fieldsOf(schema, language, prefix = '', inside = false) {
	const { properties, required } = membersOf(schema)
	return [...properties].flatMap(([key, places]) => {
		const name = `${prefix}${key}`
		const planned = inside || places.some((place) => place['x-planned'])
		const described = places.find(({ description }) => description)
		return [
			{
				name,
				type: join(places.map(typeLabel)),
				required: required.has(key),
				description: described?.[language === 'fr' ? 'x-fr' : 'description'] ?? '',
				...(planned && { planned })
			},
			...unique(places.flatMap((place) => fieldsInside(place, language, name, planned)))
		]
	})
}

/** The fields of a value, and those of the items when it is a list. */
function fieldsInside(schema, language, name, planned) {
	const items = partsOf(schema).flatMap((part) => (isObject(part.items) ? [part.items] : []))
	return [
		...fieldsOf(schema, language, `${name}.`, planned),
		...items.flatMap((item) => fieldsInside(item, language, `${name}[]`, planned))
	]
}

const partsOf = (schema) => [
	schema,
	...['allOf', 'anyOf', 'oneOf'].flatMap((keyword) =>
		(schema[keyword] ?? []).filter(isObject).flatMap(partsOf)
	)
]

/**
 * Properties by name, with every place that describes each one. A property is required when it is in
 * every alternative that is an object.
 */
function membersOf(schema) {
	const properties = new Map()
	const required = new Set(schema.required)
	const add = (key, places) => properties.set(key, [...(properties.get(key) ?? []), ...places])
	for (const [key, value] of Object.entries(schema.properties ?? {}))
		add(key, [isObject(value) ? value : {}])
	// Any other name: a dictionary.
	if (isObject(schema.additionalProperties)) add('*', [schema.additionalProperties])
	for (const keyword of ['allOf', 'anyOf', 'oneOf']) {
		const groups = (schema[keyword] ?? [])
			.filter((part) => isObject(part) && part.type !== 'null')
			.map(membersOf)
		for (const group of groups) for (const [key, places] of group.properties) add(key, places)
		for (const key of groups.flatMap((group) => [...group.required])) {
			if (keyword === 'allOf' || groups.every((group) => group.required.has(key)))
				required.add(key)
		}
	}
	return { properties, required }
}

function typeLabel(schema) {
	if ('const' in schema) return JSON.stringify(schema.const)
	if (schema.enum) return join(schema.enum.map((value) => JSON.stringify(value)))
	if (schema.type !== undefined)
		return join(
			[schema.type].flat().map((type) => (type === 'array' ? listLabel(schema.items) : type))
		)
	const alternatives = schema.anyOf ?? schema.oneOf ?? schema.allOf?.slice(0, 1)
	return alternatives
		? join(alternatives.map((part) => (isObject(part) ? typeLabel(part) : 'any')))
		: 'any'
}

function listLabel(items) {
	const label = isObject(items) ? typeLabel(items) : 'any'
	return label.includes(' | ') ? `(${label})[]` : `${label}[]`
}

const join = (labels) => [...new Set(labels)].join(' | ')
const unique = (fields) =>
	[...new Map(fields.toReversed().map((f) => [f.name, f])).values()].reverse()
