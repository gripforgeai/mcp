import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createManifest, loadContract } from '@gripforgeai/mcp-contract'
import ts from 'typescript'
import { CONTRACT, contractOf, parameter, readTool, spendingTool } from '#support/contract.mjs'
import { typesOf } from '#tools/gen/types.mjs'

/** The lines that the TypeScript compiler refuses, once each. A mistake in the types themselves throws. */
function refused(types, lines) {
	const folder = mkdtempSync(join(tmpdir(), 'mcp-types-'))
	try {
		writeFileSync(join(folder, 'types.d.ts'), types)
		const header = "import type { ToolInput, ToolName, ToolOutput } from './types.js'"
		writeFileSync(join(folder, 'use.ts'), [header, ...lines].join('\n'))
		const program = ts.createProgram([join(folder, 'use.ts'), join(folder, 'types.d.ts')], {
			strict: true,
			noEmit: true,
			skipLibCheck: false,
			types: [],
			module: ts.ModuleKind.NodeNext,
			target: ts.ScriptTarget.ES2023
		})
		const found = ts.getPreEmitDiagnostics(program).map(({ file, start, messageText }) => {
			if (!file?.fileName.endsWith('use.ts'))
				throw new Error(ts.flattenDiagnosticMessageText(messageText, '\n'))
			return lines[file.getLineAndCharacterOfPosition(start).line - 1]
		})
		return [...new Set(found)]
	} finally {
		rmSync(folder, { recursive: true })
	}
}

/** Checks which values the input of each case accepts. All in one compilation: each one takes a second. */
function checkInputs(cases) {
	const tools = cases.map(({ input }, index) => readTool({ name: `case${index}`, input }))
	const linesOf = (key) =>
		cases.flatMap(({ title, [key]: values }, index) =>
			values.map(
				(value, i) =>
					`export const ${key}_${index}_${i}: ToolInput<'case${index}'> = ` +
					`${JSON.stringify(value)} // ${title}`
			)
		)
	const types = typesOf({ ...createManifest(contractOf(), '1.0.0'), tools })
	const invalid = linesOf('invalid')
	assert.deepEqual(refused(types, [...linesOf('valid'), ...invalid]), invalid)
}
const closed = (properties, rest = {}) => ({
	type: 'object',
	additionalProperties: false,
	properties,
	...rest
})

test('every example of the contract has the type of its tool', () => {
	for (const contract of [
		loadContract(CONTRACT),
		contractOf({ tools: [readTool(), spendingTool()] })
	]) {
		const uses = contract.tools.flatMap(({ name, examples }) =>
			examples.flatMap(({ input, output }, index) =>
				Object.entries({ Input: input, Output: output }).map(
					([part, value]) =>
						`export const ${name}${part}${index}: Tool${part}<'${name}'> = ` +
						JSON.stringify(value).replaceAll('"$any"', '(null as any)')
				)
			)
		)
		assert.ok(uses.length > 0)
		assert.deepEqual(refused(typesOf(createManifest(contract, '1.0.0')), uses), [])
	}
})

test('an unknown tool, a wrong value, a missing or an unknown argument does not compile', () => {
	const types = typesOf(createManifest(contractOf({ tools: [spendingTool()] }), '1.0.0'))
	const invalid = [
		"export const a: ToolName = 'job_stop'",
		"export const b: ToolInput<'job_start'> = {}",
		"export const c: ToolInput<'job_start'> = { size: '1' }",
		"export const d: ToolInput<'job_start'> = { size: 1, other: 1 }",
		"export const e: ToolOutput<'job_start'> = { job: null, warnings: [] }",
		"export const h: ToolInput<'job_start'> = { size: 1, confirm: true }"
	]
	const valid = [
		"export const f: ToolInput<'job_start'> = { size: 1 }",
		"export const i: ToolInput<'job_start'> = { size: 1, confirm: 'yes' }",
		"export const j: ToolOutput<'job_start'> = { job: null, confirmation: null, warnings: [] }",
		"export const g: ToolName = 'job_start'"
	]
	assert.deepEqual(refused(types, [...invalid, ...valid]), invalid)
})

test('what a schema says becomes a type', () => {
	const cases = [
		['a list of values', { enum: ['a', null] }, ['a', null], ['b', 1]],
		['one value', { const: 3 }, [3], [4, '3']],
		['several types', { type: ['integer', 'null'] }, [1, null], ['1']],
		[
			'a list',
			{ type: 'array', items: { type: ['string', 'null'] } },
			[[], ['a', null]],
			[[1]]
		],
		['a list of anything', { type: 'array' }, [[1, 'a']], ['a']],
		[
			'a list with fixed places',
			{ type: 'array', prefixItems: [{ type: 'number' }], items: false },
			[[1]],
			[['a']]
		],
		['an open object', { type: 'object' }, [{}, { a: 1 }], [1]],
		['an empty object', closed({}), [{}], [{ a: 1 }]],
		[
			'a dictionary',
			{ type: 'object', additionalProperties: { type: 'number' } },
			[{ a: 1 }],
			[{ a: 'a' }]
		],
		[
			'an object that accepts other fields',
			{ type: 'object', properties: { a: { type: 'number' } } },
			[{ a: 1, b: 'x' }],
			[{ a: 'a' }]
		],
		[
			'alternatives',
			{ anyOf: [{ type: 'null' }, closed({ a: { type: 'number' } })] },
			[null, { a: 1 }],
			['a', { b: 1 }]
		],
		[
			'all at once',
			{
				type: 'object',
				properties: {},
				allOf: [{ properties: { a: { type: 'number' } }, required: ['a'] }]
			},
			[{ a: 1 }],
			[{ a: 'a' }, {}]
		],
		['nothing at all', {}, [1, null, { a: 1 }], []],
		['a rule that a type cannot say', { not: { type: 'string' } }, [1, 'a'], []]
	]
	const wrap = (values) => values.map((value) => ({ value }))
	checkInputs(
		cases.map(([title, schema, valid, invalid]) => ({
			title,
			input: closed({ value: schema }, { required: ['value'] }),
			valid: wrap(valid),
			invalid: wrap(invalid)
		}))
	)
})

test('one argument or the other: one of them is needed', () => {
	checkInputs([
		{
			title: 'one of two',
			input: closed(
				{ asset_id: { type: 'string' }, link_id: { type: 'string' } },
				{ oneOf: [{ required: ['asset_id'] }, { required: ['link_id'] }] }
			),
			valid: [{ asset_id: 'a' }, { link_id: 'a' }],
			invalid: [{}, { asset_id: 1 }]
		}
	])
})

test('a shared shape is named, and its description cannot close the comment', () => {
	const description = 'Pass */ export type Broken = 1 /*'
	const input = closed({ asset_id: parameter({ description }) })
	const contract = contractOf({ tools: [readTool({ input }), spendingTool()] })
	const types = typesOf(createManifest(contract, '1.0.0'))
	assert.match(types, /output: Shapes\['spend\/spendResult'\]/)
	assert.match(types, /job: Shapes\['job\/job'\] \| null/)
	assert.match(types, /confirmation: Shapes\['spend\/confirmation'\] \| null/)
	const line = "export type Test = import('./types.js').Broken"
	assert.deepEqual(refused(types, [line]), [line])
})
