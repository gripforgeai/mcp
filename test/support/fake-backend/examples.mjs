// Turns the examples of the contract into real values. In an example, "$any" stands for any value, and
// "$fixture.name" for a value of the test data, the same one everywhere in the example.
import { isDeepStrictEqual } from 'node:util'
import { isObject } from '@gripforgeai/mcp-contract'

const FIXTURE = '$fixture.'
const isFixture = (value) => typeof value === 'string' && value.startsWith(FIXTURE)

/**
 * Compares the arguments of a call with the input of an example.
 * @returns {Map<string, unknown> | undefined} the value received for each fixture; undefined when they differ
 */
export function matchInput(expected, actual, fixtures = new Map()) {
	if (isFixture(expected)) {
		if (fixtures.has(expected))
			return isDeepStrictEqual(fixtures.get(expected), actual) ? fixtures : undefined
		return actual === undefined ? undefined : fixtures.set(expected, actual)
	}
	const pairs = childrenOf(expected)
	if (!pairs) return isDeepStrictEqual(expected, actual) ? fixtures : undefined
	if (Array.isArray(expected) !== Array.isArray(actual)) return undefined
	if (childrenOf(actual)?.length !== pairs.length) return undefined
	return pairs.every(
		([key, child]) => Object.hasOwn(actual, key) && matchInput(child, actual[key], fixtures)
	)
		? fixtures
		: undefined
}

const childrenOf = (value) =>
	isObject(value) || Array.isArray(value) ? Object.entries(value) : undefined

/**
 * Replaces the placeholders of an example by values that its schema accepts.
 * @param {unknown} value
 * @param {Record<string, any>} schema
 * @param {Map<string, unknown>} [fixtures] values already known; the others are added to it
 */
export function fillPlaceholders(value, schema, fixtures = new Map(), siblings = {}) {
	if (value === '$any') return anyValue(schema, 'example', siblings)
	if (isFixture(value)) {
		if (!fixtures.has(value))
			fixtures.set(
				value,
				anyValue(schema, `example-${value.slice(FIXTURE.length)}`, siblings)
			)
		return fixtures.get(value)
	}
	const shape = branchesOf(schema).find((branch) => accepts(branch, value)) ?? {}
	if (Array.isArray(value))
		return value.map((item) => fillPlaceholders(item, shape.items ?? {}, fixtures))
	if (!isObject(value)) return value
	return Object.fromEntries(
		Object.entries(value).map(([key, child]) => [
			key,
			fillPlaceholders(child, shape.properties?.[key] ?? {}, fixtures, value)
		])
	)
}

/** The input of an example, ready to be sent. */
export function inputOf(tool, example) {
	// The output goes first: a value that comes back in it, such as a job, must suit its schema there.
	const fixtures = new Map()
	fillPlaceholders(example.output, tool.output, fixtures)
	return fillPlaceholders(example.input, tool.input, fixtures)
}

const branchesOf = (schema) => schema.anyOf ?? schema.oneOf ?? [schema]
const typeOf = (value) => (value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value)
const accepts = ({ type }, value) => type === undefined || [type].flat().includes(typeOf(value))

/** The smallest value of a schema. A null is given only when nothing else is accepted. */
function anyValue(schema, text, siblings) {
	const branch = branchesOf(schema).find(({ type }) => type !== 'null') ?? { type: 'null' }
	if (branch !== schema) return anyValue(branch, text, siblings)
	if (schema.const !== undefined) return schema.const
	if (schema.enum) return schema.enum[0]
	switch ([schema.type].flat().find((type) => type !== 'null')) {
		case 'object':
			return Object.fromEntries(
				(schema.required ?? []).map((key) => [
					key,
					anyValue(schema.properties?.[key] ?? {}, 'example', {})
				])
			)
		case 'array':
			return Array.from({ length: schema.minItems ?? 0 }, () =>
				anyValue(schema.items ?? {}, 'example', {})
			)
		case 'number':
		case 'integer':
			return schema.minimum ?? 0
		case 'boolean':
			return true
		default:
			return schema.pattern ? jobId(text, siblings) : text.padEnd(schema.minLength ?? 0, '-')
	}
}

// The only pattern of the contract: the prefix of a job says where it comes from.
const JOB_PREFIXES = { generation: 'gen', import: 'imp', studio: 'stu' }
const jobId = (text, { kind }) => `${JOB_PREFIXES[kind] ?? 'gen'}_${text}`
