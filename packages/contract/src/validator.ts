import { Ajv2020, type ErrorObject, type ValidateFunction } from 'ajv/dist/2020.js'
import { PLACEHOLDER_KEYWORD, SHORT_KEYWORD } from './json-schema.js'
import type { JsonSchema } from './types.js'

/** `$any`: any value. `$fixture.name`: a value of the test data. Nothing else starts with `$`. */
export const PLACEHOLDER = /^\$(?:any|fixture\.[a-z][A-Za-z0-9]*)$/

export type Validator = Ajv2020

/**
 * A JSON Schema validator (2020-12). An unknown keyword or format is refused when a schema is
 * compiled, so a typing mistake never turns a rule off.
 */
export function createValidator(schemas: Record<string, JsonSchema> = {}): Validator {
	const ajv = new Ajv2020({
		allErrors: true,
		strict: true,
		strictTypes: false,
		strictRequired: false,
		strictTuples: false,
		logger: false
	})
	ajv.addVocabulary(['x-fr'])
	ajv.addKeyword({
		keyword: SHORT_KEYWORD,
		metaSchema: {
			type: 'object',
			additionalProperties: false,
			required: ['whole_in', 'schema'],
			properties: {
				whole_in: { type: 'string', minLength: 1 },
				schema: { type: 'object', required: ['description', 'x-fr'] }
			}
		}
	})
	ajv.addKeyword({
		keyword: PLACEHOLDER_KEYWORD,
		validate: (_expected: unknown, value: unknown) =>
			typeof value === 'string' && PLACEHOLDER.test(value)
	})
	for (const [name, schema] of Object.entries(schemas)) ajv.addSchema(schema, name)
	return ajv
}

/** One readable line per problem; empty when the value is valid. */
export function problemsOf(validate: ValidateFunction, value: unknown): string[] {
	if (validate(value)) return []
	const errors: ErrorObject[] = validate.errors ?? []
	// These only say that a problem listed next to them exists.
	const useful = errors.filter(
		({ keyword }) => ![PLACEHOLDER_KEYWORD, 'anyOf', 'if'].includes(keyword)
	)
	return [...new Set((useful.length > 0 ? useful : errors).map(describe))]
}

/** The same problems, by path of the faulty value: the `fields` of an error. */
export function problemsByPath(problems: string[]): Record<string, string[]> {
	const fields: Record<string, string[]> = {}
	for (const problem of problems) {
		const path = problem.split(' ', 1)[0]!
		;(fields[path] ??= []).push(problem.slice(path.length + 1))
	}
	return fields
}

function describe({ instancePath, message, params, propertyName }: ErrorObject): string {
	const detail =
		params.additionalProperty ?? params.allowedValues?.join(', ') ?? params.allowedValue
	return [
		instancePath || '/',
		propertyName && `(name "${propertyName}")`,
		message,
		detail !== undefined && `(${String(detail)})`
	]
		.filter(Boolean)
		.join(' ')
}
