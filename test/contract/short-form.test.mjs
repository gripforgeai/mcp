// The short form of a schema (`x-short`): sent in tools/list everywhere but in the tool that keeps the whole form.
import assert from 'node:assert/strict'
import test from 'node:test'
import {
	createValidator,
	LIMITS,
	loadContract,
	measureContract,
	toolLists,
	problemsOf,
	toolListEntry
} from '@gripforgeai/mcp-contract'
import {
	contractOf,
	CONTRACT,
	example,
	findingsOf,
	readTool,
	shapeRef
} from '#support/contract.mjs'
import { fillPlaceholders } from '#support/fake-backend/examples.mjs'

const { tools, shapes, instructions } = loadContract(CONTRACT)
const toolNamed = (name) => tools.find((tool) => tool.name === name)
const outputOf = (name) => toolListEntry(toolNamed(name)).outputSchema

/** The value without some keywords, at any depth: no property of a result is called like them. */
const without = (keywords, value) =>
	JSON.parse(JSON.stringify(value, (key, item) => (keywords.includes(key) ? undefined : item)))
/** The value where no object is closed, at any depth. */
const open = (value) =>
	JSON.parse(
		JSON.stringify(value, (key, item) =>
			key === 'additionalProperties' && item === false ? undefined : item
		)
	)
/** What `tools/list` would send without any short form. */
const wholeEntry = (tool) => ({
	...toolListEntry(tool),
	outputSchema: open(without(['x-fr', 'x-short'], tool.output))
})
const bytes = (entries) => Buffer.byteLength(JSON.stringify({ tools: entries }))

/** Where each tool that repeats a job holds it. */
const JOBS = {
	game_plan: ({ job }) => job.anyOf[0],
	game_publish: ({ job }) => job.anyOf[0],
	generation_start: ({ job }) => job.anyOf[0],
	upload_finish: ({ job }) => job,
	asset_upload: ({ job }) => job,
	studio_open: ({ job }) => job.anyOf[0],
	job_list: ({ jobs }) => jobs.items
}

test('tools/list: the short forms free 8 KB, under the ceiling of the longest list', () => {
	const before = bytes(tools.map(wholeEntry))
	const after = bytes(tools.map(toolListEntry))
	const measured = measureContract(loadContract(CONTRACT)).find(
		({ what }) => what === 'bytes in tools/list'
	)
	// The ceiling bears on the longest list that one client receives: see whole.test.mjs.
	const lists = Object.values(toolLists(tools)).map((list) => bytes(list.map(toolListEntry)))
	assert.deepEqual([measured.value, measured.limit], [Math.max(...lists), 100 * 1024])
	assert.ok(measured.value < after)
	assert.equal(LIMITS.toolListBytes, 100 * 1024)
	assert.ok(before - after >= 8 * 1024, `${before} bytes before, ${after} after`)
	for (const name of Object.keys(JOBS)) {
		const saved = bytes([wholeEntry(toolNamed(name))]) - bytes([toolListEntry(toolNamed(name))])
		assert.ok(saved >= 1000, `${name}: ${saved} bytes`)
	}
})

test('tools/list: job_get sends a job and its warnings whole', () => {
	assert.deepEqual(toolListEntry(toolNamed('job_get')), wholeEntry(toolNamed('job_get')))
	const { job, warnings } = outputOf('job_get').properties
	assert.ok(job.properties.result.anyOf[0].properties.assets.items.properties.asset_id)
	assert.ok(job.properties.error.anyOf[0].properties.how_to_fix)
	assert.deepEqual(warnings.items.required, ['code', 'message', 'how_to_fix'])
})

test('tools/list: a short job still says how to follow it, and sends to job_get for the rest', () => {
	const whole = outputOf('job_get').properties.job
	for (const [name, jobOf] of Object.entries(JOBS)) {
		const { type, description, ...rest } = jobOf(outputOf(name).properties)
		assert.deepEqual([type, rest], ['object', {}], name)
		assert.match(description, /^id: the job_id\. poll_after_s: seconds before job_get\./)
		for (const field of [
			...whole.required,
			'cost',
			'charged',
			'result',
			'error',
			'next'
		].filter((field) => field !== 'kind'))
			assert.match(description, new RegExp(`\\b${field}\\b`), `${name}, ${field}`)
	}
})

test('tools/list: a short asset names its fields, and sends to job_get for the rest', () => {
	const whole =
		outputOf('job_get').properties.job.properties.result.anyOf[0].properties.assets.items
	for (const name of ['asset_get', 'asset_add', 'asset_publish', 'asset_update', 'pack_save']) {
		const { asset, pack } = outputOf(name).properties
		const { type, description, ...rest } = asset ?? pack
		assert.deepEqual([type, rest], ['object', {}], name)
		for (const word of [...Object.keys(whole.properties), 'job_get'])
			assert.ok(description.includes(word), `${name}: ${word}`)
	}
})

test('tools/list: generation_start describes a cost to confirm whole, the plan of a game in short', () => {
	const costOf = (name) => outputOf(name).properties.confirmation.anyOf[0]
	const whole = costOf('generation_start')
	// Only there for a game: what it will not have as asked, and the price of each target.
	assert.deepEqual(
		Object.keys(whole.properties).sort(),
		[...whole.required, 'notes', 'parts'].sort()
	)
	const { type, description, ...rest } = costOf('game_plan')
	assert.deepEqual([type, rest], ['object', {}])
	for (const word of [
		...whole.required,
		'parts',
		'notes',
		'generation_start',
		'never charged above'
	])
		assert.ok(description.includes(word))
})

test('tools/list: a tool that may spend says what cost, charged and next hold', () => {
	for (const name of ['generation_start', 'game_plan', 'game_publish']) {
		const { description } = outputOf(name).properties.job
		assert.match(
			description,
			/cost, charged: in credits, null if the subscription pays; a failure is not charged/
		)
		assert.match(description, /next: the next call, tool and args/)
	}
})

test('tools/list: the instructions say once that warnings never block, and only job_get describes them', () => {
	assert.match(instructions, /Warnings never block\./)
	assert.match(outputOf('job_get').properties.warnings.description, /Never blocks/)
	for (const { name } of tools.filter((tool) => tool.name !== 'job_get')) {
		const { warnings } = outputOf(name).properties
		assert.deepEqual(warnings, { type: 'array', items: { type: 'object' } }, name)
	}
})

test('tools/list: no keyword of the contract goes out', () => {
	assert.doesNotMatch(JSON.stringify(tools.map(toolListEntry)), /"x-|whole_in/)
})

const LISTED = tools.map((tool) => [tool, toolListEntry(tool)])
/** Every schema directly or deeply inside a value, with its path. */
function* nodes(value, path = '') {
	if (typeof value !== 'object' || value === null) return
	yield [path, value]
	for (const [key, child] of Object.entries(value)) yield* nodes(child, `${path}/${key}`)
}

test('tools/list: a result accepts a field that it does not name, an argument that nobody knows is refused', () => {
	const validator = createValidator()
	for (const [{ name, input, output, examples }, entry] of LISTED) {
		assert.deepEqual(entry.inputSchema, without(['x-fr'], input), name)
		assert.equal(entry.inputSchema.additionalProperties, false, name)
		for (const [path, node] of nodes(entry.outputSchema))
			assert.notEqual(node.additionalProperties, false, `${name}${path}`)
		// The contract itself stays closed: the server checks its answers against it.
		assert.equal(output.additionalProperties, false, name)
		const [closed, listed] = [output, entry.outputSchema].map((it) => validator.compile(it))
		for (const { output: answer } of examples) {
			const filled = fillPlaceholders(answer, output)
			assert.deepEqual(problemsOf(listed, filled), [], name)
			const later = { ...filled, added_later: true }
			assert.deepEqual(problemsOf(listed, later), [], name)
			assert.notDeepEqual(problemsOf(closed, later), [], name)
		}
	}
})

test('tools/list: opening a result never makes two alternatives of a oneOf true at once, nor changes a condition', () => {
	for (const [{ name }, { outputSchema }] of LISTED)
		for (const [path, { oneOf, not, if: condition }] of nodes(outputSchema)) {
			// One type each, all different: only then is the choice the same without the closing.
			if (Array.isArray(oneOf)) {
				const types = oneOf.map(({ type }) => type)
				assert.ok(
					types.every((type) => typeof type === 'string'),
					`${name}${path}`
				)
				assert.equal(new Set(types).size, types.length, `${name}${path}`)
			}
			for (const it of [not, condition])
				assert.doesNotMatch(
					JSON.stringify(it ?? {}),
					/additionalProperties/,
					`${name}${path}`
				)
		}
})

test('tools/list: only the closing goes, free keys and conditions stay as written', () => {
	const closed = { type: 'object', additionalProperties: false }
	const free = { type: 'object', additionalProperties: { ...closed, properties: {} } }
	const output = { ...closed, properties: { free, list: { items: closed } }, if: closed }
	assert.deepEqual(toolListEntry({ ...toolNamed('job_get'), output }).outputSchema, {
		type: 'object',
		properties: {
			free: { type: 'object', additionalProperties: { type: 'object', properties: {} } },
			list: { items: { type: 'object' } }
		},
		if: closed
	})
})

test('a complete answer passes the short form', () => {
	const validator = createValidator()
	const error = { code: 'job.failed', message: 'Failed.', how_to_fix: 'Tell the user.' }
	const asset = { asset_id: 'a', version: 2, name: 'Well', category: '3d', studio_url: null }
	const job = {
		id: 'gen_1',
		kind: 'generation',
		status: 'succeeded',
		progress: 100,
		title: 'Well',
		cost: 1,
		charged: 1,
		poll_after_s: null,
		result: { assets: [asset], values: { summary: 'Done.' } },
		error: { ...error, url: null, fields: { '/params': ['wrong'] }, retry_after_s: null },
		studio_url: null,
		next: { tool: 'job_get', args: { job_id: 'gen_1' } }
	}
	const answer = { job, warnings: [error] }
	for (const name of ['job_get', 'upload_finish', 'asset_upload'])
		assert.deepEqual(problemsOf(validator.compile(outputOf(name)), answer), [], name)
	const started = validator.compile(outputOf('generation_start'))
	assert.deepEqual(problemsOf(started, { ...answer, confirmation: null }), [])
	const confirmation = {
		pays: 'included',
		credits: null,
		units: { kind: 'models', count: 1, left: 4, total: 5 },
		out_of_pack: [],
		confirm: 'c1'
	}
	assert.deepEqual(problemsOf(started, { job: null, confirmation, warnings: [error] }), [])
	const listed = validator.compile(outputOf('job_list'))
	assert.deepEqual(problemsOf(listed, { jobs: [job], next_cursor: null, warnings: [error] }), [])

	for (const tool of tools) {
		const validate = validator.compile(outputOf(tool.name))
		for (const { id, output } of tool.examples)
			assert.deepEqual(
				problemsOf(validate, fillPlaceholders(output, tool.output)),
				[],
				`${tool.name}, ${id}`
			)
	}
})

test('the shapes and the tools of the contract keep the whole form', () => {
	const { result, error, next } = shapes['job/job'].properties
	assert.ok(result.anyOf[0].properties.assets && error.anyOf[0].properties.code && next.anyOf)
	for (const [name, jobOf] of Object.entries(JOBS)) {
		assert.deepEqual(jobOf(toolNamed(name).output.properties), shapes['job/job'], name)
		assert.deepEqual(
			toolNamed(name).output.properties.warnings,
			shapes['warning/warnings'],
			name
		)
	}
})

const short = (changes = {}) => ({
	whole_in: 'job_get',
	schema: {
		type: 'object',
		description: 'Sizes, as in job_get.',
		'x-fr': 'Tailles, comme dans job_get.'
	},
	...changes
})
const sizes = (form, value = { width: 3 }) => ({
	output: {
		type: 'object',
		additionalProperties: false,
		properties: {
			sizes: {
				type: 'object',
				additionalProperties: false,
				properties: { width: { type: 'integer' } },
				'x-short': form
			}
		}
	},
	examples: [example({ output: { sizes: value } })]
})

test('x-short: accepted in a result, and only the tool it names sends the whole form', () => {
	const names = [{}, { name: 'job_get', category: 'jobs' }]
	const contract = contractOf({
		tools: names.map((changes) => readTool({ ...changes, ...sizes(short()) }))
	})
	const [asset, job] = ['asset_get', 'job_get'].map(
		(name) =>
			toolListEntry(contract.tools.find((tool) => tool.name === name)).outputSchema.properties
				.sizes
	)
	assert.deepEqual(asset, { type: 'object', description: 'Sizes, as in job_get.' })
	assert.deepEqual(job, {
		type: 'object',
		properties: { width: { type: 'integer' } }
	})
})

const { schema } = short()
const refused = {
	'a form that is not complete': [/x-short/, readTool(sizes({ schema }))],
	'a form with an unknown key': [/x-short/, readTool(sizes(short({ note: 'No.' })))],
	'a text that does not send to the tool that has the whole form': [
		/job_get/,
		readTool(sizes(short({ schema: { ...schema, description: 'Sizes.' } })))
	],
	'a form described in one language': [
		/x-fr/,
		readTool(sizes(short({ schema: { ...schema, 'x-fr': undefined } })))
	],
	'a form with a reference': [
		/\$ref/,
		readTool(
			sizes(
				short({
					schema: {
						...schema,
						properties: {
							width: shapeRef('page', 'cursor')
						}
					}
				})
			)
		)
	],
	'a form that refuses what the whole form accepts': [
		/short form/,
		readTool(sizes(short({ schema: { ...schema, required: ['height'] } })))
	],
	'a form in the arguments: a call needs all of them': [
		/arguments/,
		readTool({
			input: {
				...readTool().input,
				properties: {
					asset_id: { ...readTool().input.properties.asset_id, 'x-short': short() }
				}
			}
		})
	],
	'a shape with a short form described again: the list would not send that text': [
		/described again/,
		readTool({
			output: {
				type: 'object',
				additionalProperties: false,
				properties: {
					warnings: {
						...shapeRef('warning', 'warnings'),
						description: 'Other.',
						'x-fr': 'Autre.'
					}
				}
			},
			examples: [example({ output: { warnings: [] } })]
		})
	]
}

test('x-short, refused: a tool that does not exist, or does not have the same whole form', () => {
	const other = { name: 'job_get', category: 'jobs' }
	const findings = (...tools) =>
		findingsOf({ tools: [readTool(sizes(short())), ...tools] }).map(
			({ file, rule, message }) => [file, rule, /job_get/.test(message)]
		)
	const refusal = [['tools/assets/asset_get.tool.json', 'short-form', true]]
	assert.deepEqual(findings(), refusal)
	assert.deepEqual(findings(readTool(other)), refusal)
	const changed = sizes(short())
	changed.output.properties.sizes.properties.width.type = 'number'
	assert.deepEqual(findings(readTool({ ...other, ...changed })), [...refusal])
	assert.deepEqual(findings(readTool({ ...other, ...sizes(short()) })), [])
})

test('x-short without a description: only for a field that the instructions name', () => {
	const silent = sizes(short({ schema: { type: 'object' } }))
	const tools = [readTool(silent), readTool({ name: 'job_get', category: 'jobs', ...silent })]
	const findings = (text) =>
		findingsOf({ tools, files: { 'instructions.en.md': text } })
			.filter(({ rule }) => rule === 'short-form')
			.map(({ file, message }) => [file, /"sizes"/.test(message)])
	assert.deepEqual(findings('Sizes are in meters.'), [])
	assert.deepEqual(findings('Resizes a model.'), [
		['tools/assets/asset_get.tool.json', true],
		['tools/jobs/job_get.tool.json', true]
	])
})

for (const [name, [message, tool]] of Object.entries(refused)) {
	test(`x-short, refused: ${name}`, () => {
		const findings = findingsOf({ tools: [tool] })
		assert.ok(findings.length > 0)
		assert.match(findings.map((finding) => finding.message).join('\n'), message)
	})
}
