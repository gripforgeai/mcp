import assert from 'node:assert/strict'
import test from 'node:test'
import { fillPlaceholders, inputOf, matchInput } from '#support/fake-backend/examples.mjs'

const string = { type: 'string' }

test('an example matches the same arguments, and only them', () => {
	const input = { name: 'a', tags: ['x'], size: { w: 1 } }
	assert.ok(matchInput(input, structuredClone(input)))
	for (const other of [
		{},
		{ ...input, name: 'b' },
		{ ...input, more: 1 },
		{ ...input, tags: ['x', 'y'] },
		{ ...input, tags: { 0: 'x' } },
		{ ...input, size: null }
	])
		assert.equal(matchInput(input, other), undefined, JSON.stringify(other))
})

test('a fixture takes the value received, the same one everywhere', () => {
	const input = { from: '$fixture.asset', to: '$fixture.asset' }
	assert.equal(matchInput(input, { from: 'a', to: 'b' }), undefined)
	const fixtures = matchInput(input, { from: 'a', to: 'a' })
	const schema = { type: 'object', properties: { asset_id: string } }
	assert.deepEqual(fillPlaceholders({ asset_id: '$fixture.asset' }, schema, fixtures), {
		asset_id: 'a'
	})
})

test('a fixture that was not received keeps one value', () => {
	const schema = { type: 'array', items: string }
	const [first, second] = fillPlaceholders(['$fixture.a', '$fixture.a'], schema)
	assert.equal(first, second)
	assert.ok(!first.startsWith('$'))
})

test('$any becomes a value of its schema', () => {
	const required = { type: 'object', required: ['n'], properties: { n: { type: 'integer' } } }
	for (const [schema, expected] of [
		[string, 'example'],
		[{ type: ['number', 'null'], minimum: 2 }, 2],
		[{ type: 'boolean' }, true],
		[{ type: 'string', enum: ['a', 'b'] }, 'a'],
		[{ type: 'array', items: string }, []],
		[{ type: 'array', items: string, minItems: 1 }, ['example']],
		[{ anyOf: [{ type: 'null' }, required] }, { n: 0 }]
	])
		assert.deepEqual(fillPlaceholders('$any', schema), expected)
})

test('the identifier of a job follows its kind', () => {
	const id = { type: 'string', pattern: '^(?:gen|imp|stu)_.+$' }
	const job = { type: 'object', properties: { id, kind: string } }
	const nullable = { anyOf: [{ type: 'null' }, job] }
	assert.deepEqual(fillPlaceholders({ id: '$any', kind: 'studio' }, nullable), {
		id: 'stu_example',
		kind: 'studio'
	})
})

test('an input that comes back in the output suits both schemas', () => {
	const id = { type: 'string', pattern: '^(?:gen|imp|stu)_.+$' }
	const tool = {
		input: { type: 'object', properties: { job_id: string } },
		output: { type: 'object', properties: { id } }
	}
	const example = { input: { job_id: '$fixture.job' }, output: { id: '$fixture.job' } }
	assert.deepEqual(inputOf(tool, example), { job_id: 'gen_example-job' })
})
