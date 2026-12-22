import assert from 'node:assert/strict'
import test from 'node:test'
import { fieldsOf } from '#tools/gen/fields.mjs'

const lines = (schema, language = 'en') =>
	fieldsOf(schema, language).map(
		({ name, type, required, description }) =>
			`${name}${required ? '*' : ''} ${type}${description && `: ${description}`}`
	)

test('fields are listed at any depth, in both languages', () => {
	const schema = {
		type: 'object',
		required: ['list'],
		properties: {
			list: {
				type: 'array',
				description: 'All.',
				'x-fr': 'Tout.',
				items: { type: 'object', required: ['a'], properties: { a: { type: 'integer' } } }
			},
			map: { type: ['object', 'null'], additionalProperties: { type: 'string' } }
		}
	}
	assert.deepEqual(lines(schema), [
		'list* object[]: All.',
		'list[].a* integer',
		'map object | null',
		'map.* string'
	])
	assert.equal(lines(schema, 'fr')[0], 'list* object[]: Tout.')
})

test('the values of a list are shown', () => {
	const kind = { type: 'string', enum: ['a', 'b'] }
	const schema = {
		properties: { kind, kinds: { type: 'array', items: kind }, one: { const: 1 } }
	}
	assert.deepEqual(lines(schema), ['kind "a" | "b"', 'kinds ("a" | "b")[]', 'one 1'])
})

test('alternatives are merged: a field is required when every one of them requires it', () => {
	const one = (kind, required, more) => ({
		type: 'object',
		required,
		properties: { kind: { const: kind }, ...more }
	})
	const schema = {
		properties: {
			result: {
				anyOf: [
					one('a', ['kind', 'x'], { x: { type: 'number' } }),
					one('b', ['kind']),
					{ type: 'null' }
				]
			}
		}
	}
	assert.deepEqual(lines(schema), [
		'result object | null',
		'result.kind* "a" | "b"',
		'result.x number'
	])
})

test('one argument or the other: none of them is always required', () => {
	const schema = {
		required: ['c'],
		properties: { a: { type: 'string' }, b: { type: 'string' }, c: { type: 'string' } },
		oneOf: [{ required: ['a'] }, { required: ['b'] }]
	}
	assert.deepEqual(lines(schema), ['a string', 'b string', 'c* string'])
})
