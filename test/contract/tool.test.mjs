import assert from 'node:assert/strict'
import test from 'node:test'
import {
	example,
	findingsOf,
	parameter,
	readTool,
	shapeRef,
	spendingTool
} from '#support/contract.mjs'

const input = (properties, required = []) => ({
	type: 'object',
	additionalProperties: false,
	required,
	properties
})
const withInput = (properties) =>
	readTool({ input: input(properties), examples: [example({ input: {} })] })
const output = (properties) => ({ type: 'object', additionalProperties: false, properties })
const withOutput = (properties, value = {}) =>
	readTool({ output: output(properties), examples: [example({ output: value })] })
const annotations = (changes) => ({ ...readTool().annotations, ...changes })
const localTool = (changes) =>
	readTool({ name: 'job_get', category: 'jobs', runs: 'local', ...changes })

const planned = (field = {}) => ({ type: 'integer', 'x-planned': true, ...field })
const showsPlanned = (value) => example({ id: 'coming', planned: true, output: value })
/** A served field, `size`, and one that is coming, `weight`. */
const withPlanned = ({ properties, examples, ...changes } = {}) =>
	readTool({
		output: {
			...output({ size: { type: 'integer' }, weight: planned(), ...properties }),
			required: ['size', 'weight']
		},
		examples: examples ?? [example(), showsPlanned({ size: 3, weight: 5 })],
		...changes
	})

const accepted = {
	'a tool that reads': [readTool()],
	'a tool that spends and returns a job': [spendingTool()],
	'a planned tool and a preview': [
		readTool(),
		spendingTool({ availability: 'planned' }),
		localTool({ availability: 'preview' })
	],
	'a result with a field that is coming': [withPlanned()],
	'a tool proved by a listed need': [readTool({ reflects: [{ need: 'lib' }] })],
	'a local tool that hides a hosted one and relays a command': [
		readTool(),
		localTool({ hides: ['asset_get'], relay: 'check' })
	],
	'a deprecated tool with a replacement': [
		readTool(),
		localTool({ deprecated: { since: '1.0.0', replaced_by: 'asset_get' } })
	],
	'a description of exactly 400 characters, accents counted once': [
		readTool({ description: { en: 'e'.repeat(400), fr: 'é'.repeat(400) } })
	],
	'a parameter taken from a shared shape': [withInput({ cursor: shapeRef('page', 'cursor') })],
	'a shared parameter described again in both languages': [
		withInput({
			cursor: { ...shapeRef('page', 'cursor'), description: 'Page.', 'x-fr': 'Page.' }
		})
	],
	'an item of a list described in both languages, 160 characters each': [
		withInput({
			list: parameter({
				type: 'array',
				items: { type: 'string', description: 'e'.repeat(160), 'x-fr': 'é'.repeat(160) }
			})
		})
	],
	'a free object as a parameter': [withInput({ params: parameter({ type: 'object' }) })],
	'a result with a field named description': [
		withOutput({ description: { type: 'string' } }, { description: 'text' })
	],
	'placeholders in place of a number, a list or a nested value': [
		withOutput(
			{
				count: { type: 'integer' },
				list: { type: 'array', items: { type: 'string' } },
				one: { anyOf: [output({ version: { type: 'integer' } }), { type: 'null' }] }
			},
			{ count: '$any', list: '$any', one: { version: '$any' } }
		)
	]
}

for (const [name, tools] of Object.entries(accepted)) {
	test(`accepted: ${name}`, () => assert.deepEqual(findingsOf({ tools }), []))
}

/** name → [rule, part of the message, tools] */
const refused = {
	'a planned field without a planned example': [
		'planned',
		/needs an example/,
		[withPlanned({ examples: [example()] })]
	],
	'a planned example without a planned field': [
		'planned',
		/no field/,
		[readTool({ examples: [example(), showsPlanned({ size: 3 })] })]
	],
	'a planned field and no example of what is served': [
		'planned',
		/what is served/,
		[withPlanned({ examples: [showsPlanned({ size: 3, weight: 5 })] })]
	],
	'a planned example that does not show the field': [
		'examples',
		/weight/,
		[withPlanned({ examples: [example(), showsPlanned({ size: 3 })] })]
	],
	'an example of what is served that shows a planned field': [
		'examples',
		/weight/,
		[
			withPlanned({
				examples: [
					example({ output: { size: 3, weight: 5 } }),
					showsPlanned({ size: 3, weight: 5 })
				]
			})
		]
	],
	'a planned argument': [
		'planned',
		/field of a result/,
		[withInput({ name: parameter({ 'x-planned': true }) })]
	],
	'a planned mark elsewhere than on a field': [
		'planned',
		/field of a result/,
		[withPlanned({ properties: { list: { type: 'array', items: planned() } } })]
	],
	'a planned mark that is not true': [
		'planned',
		/value is true/,
		[withPlanned({ properties: { other: planned({ 'x-planned': false }) } })]
	],
	'an unknown key': ['schema', /surprise/, [readTool({ surprise: true })]],
	'a missing key': ['schema', /reflects/, [readTool({ reflects: undefined })]],
	'an unknown format of declaration': ['schema', /schema/, [readTool({ schema: 'other/1' })]],
	'an availability that does not exist': [
		'schema',
		/availability/,
		[readTool({ availability: 'soon' })]
	],
	'a place that does not exist': ['schema', /runs/, [readTool({ runs: 'both' })]],
	'a scope that does not exist': ['schema', /scope/, [readTool({ access: { scope: 'all' } })]],
	'a name with a prefix': ['schema', /name/, [readTool({ name: 'gripforge_asset_get' })]],
	'a name over 32 characters': ['schema', /name/, [readTool({ name: `${'a'.repeat(30)}_get` })]],
	'a verb outside the list': ['name', /"read"/, [readTool({ name: 'asset_read' })]],
	'an object of another category': ['name', /"job"/, [readTool({ name: 'job_get' })]],
	'a category outside the list': ['category', /"other"/, [readTool({ category: 'other' })]],
	'annotations that contradict the verb: reading': [
		'annotations',
		/readOnlyHint/,
		[readTool({ annotations: annotations({ readOnlyHint: false }) })]
	],
	'annotations that contradict the verb: destroying': [
		'annotations',
		/destructiveHint/,
		[
			readTool({
				name: 'asset_delete',
				annotations: annotations({ readOnlyHint: false })
			})
		]
	],
	'a missing annotation': [
		'schema',
		/openWorldHint/,
		[readTool({ annotations: annotations({ openWorldHint: undefined }) })]
	],
	'nothing that proves the need': ['schema', /reflects/, [readTool({ reflects: [] })]],
	'a page that does not exist': [
		'reflects',
		/studios\.json/,
		[readTool({ reflects: [{ page: 'none' }] })]
	],
	'a need that does not exist': [
		'reflects',
		/needs\.json/,
		[readTool({ reflects: [{ need: 'none' }] })]
	],
	'a paid tool without the scope to spend': [
		'schema',
		/scope/,
		[spendingTool({ access: { scope: 'write' } })]
	],
	'a paid tool without max_cost': [
		'schema',
		/max_cost/,
		[
			spendingTool({
				input: input({}),
				examples: [{ ...spendingTool().examples[0], input: {} }]
			})
		]
	],
	'a paid tool where max_cost is optional': [
		'schema',
		/required/,
		[spendingTool({ input: input(spendingTool().input.properties) })]
	],
	'a long tool that does not return a job': ['schema', /output/, [readTool({ long: 'job' })]],
	'a hosted tool that hides another': ['schema', /runs/, [readTool({ hides: ['asset_get'] })]],
	'a hosted tool that relays a command': ['schema', /runs/, [readTool({ relay: 'check' })]],
	'a local tool that hides nothing real': [
		'hides',
		/asset_get/,
		[localTool({ hides: ['asset_get'] })]
	],
	'a deprecated tool that was never stable': [
		'schema',
		/availability/,
		[
			readTool(),
			localTool({
				availability: 'planned',
				deprecated: { since: '1.0.0', replaced_by: 'asset_get' }
			})
		]
	],
	'a deprecated tool without a replacement': [
		'deprecated',
		/asset_start/,
		[readTool({ deprecated: { since: '1.0.0', replaced_by: 'asset_start' } })]
	],
	'a deprecated tool replaced by itself': [
		'deprecated',
		/asset_get/,
		[readTool({ deprecated: { since: '1.0.0', replaced_by: 'asset_get' } })]
	],
	'a title in one language': ['schema', /title/, [readTool({ title: { en: 'Read' } })]],
	'an empty French description': [
		'schema',
		/description\/fr/,
		[readTool({ description: { en: 'Read.', fr: ' ' } })]
	],
	'a description of 401 characters': [
		'schema',
		/description\/en/,
		[readTool({ description: { en: 'e'.repeat(401), fr: 'Lire.' } })]
	],
	'a parameter without French': [
		'schema',
		/x-fr/,
		[withInput({ name: parameter({ 'x-fr': undefined }) })]
	],
	'a parameter described in 161 characters': [
		'schema',
		/description/,
		[withInput({ name: parameter({ description: 'e'.repeat(161) }) })]
	],
	'an item of a list described in one language': [
		'languages',
		/x-fr/,
		[
			withInput({
				list: parameter({
					type: 'array',
					items: { type: 'string', description: 'A name.' }
				})
			})
		]
	],
	'an item of a list described in 161 characters': [
		'languages',
		/160/,
		[
			withInput({
				list: parameter({
					type: 'array',
					items: { type: 'string', description: 'e'.repeat(161), 'x-fr': 'Un nom.' }
				})
			})
		]
	],
	'an alternative of a parameter described in one language': [
		'languages',
		/x-fr/,
		[withInput({ one: parameter({ anyOf: [{ type: 'string', description: 'A name.' }] }) })]
	],
	'an input described in 161 characters': [
		'languages',
		/160/,
		[
			readTool({
				input: { ...readTool().input, description: 'e'.repeat(161), 'x-fr': 'Tout.' }
			})
		]
	],
	'a shared parameter described again in English only': [
		'json-schema',
		/both languages/,
		[withInput({ cursor: { ...shapeRef('page', 'cursor'), description: 'Something else.' } })]
	],
	'a shared result described again in French only': [
		'json-schema',
		/both languages/,
		[withOutput({ next: { ...shapeRef('page', 'nextCursor'), 'x-fr': 'Autre chose.' } })]
	],
	'a parameter named id': ['schema', /"id"/, [withInput({ id: parameter() })]],
	'a parameter named action': ['schema', /"action"/, [withInput({ action: parameter() })]],
	'a parameter with the old prefix': [
		'schema',
		/gripforge_id/,
		[withInput({ gripforge_id: parameter() })]
	],
	'a parameter named id inside a list': [
		'schema',
		/"id"/,
		[
			withInput({
				list: parameter({
					type: 'array',
					items: { type: 'object', properties: { id: parameter() } }
				})
			})
		]
	],
	'a parameter named id inside an alternative': [
		'schema',
		/"id"/,
		[
			withInput({
				one: {
					description: 'One.',
					'x-fr': 'Un.',
					anyOf: [{ type: 'object', properties: { id: parameter() } }]
				}
			})
		]
	],
	'a parameter named id behind a condition': [
		'schema',
		/"id"/,
		[
			withInput({
				one: parameter({
					type: 'object',
					if: { required: ['kind'] },
					then: { properties: { id: parameter() } }
				})
			})
		]
	],
	'a parameter named id that depends on another': [
		'schema',
		/"id"/,
		[
			withInput({
				one: parameter({
					type: 'object',
					dependentSchemas: { kind: { properties: { id: parameter() } } }
				})
			})
		]
	],
	'a parameter named id in what a list contains': [
		'schema',
		/"id"/,
		[
			withInput({
				list: parameter({
					type: 'array',
					contains: { type: 'object', properties: { id: parameter() } }
				})
			})
		]
	],
	'a parameter named id in an alternative of the whole input': [
		'schema',
		/"id"/,
		[
			readTool({
				input: { ...readTool().input, anyOf: [{ properties: { id: parameter() } }] }
			})
		]
	],
	'an input that accepts unknown arguments': [
		'schema',
		/additionalProperties/,
		[readTool({ input: { ...readTool().input, additionalProperties: true } })]
	],
	'a result field described in one language': [
		'languages',
		/x-fr/,
		[withOutput({ size: { type: 'integer', description: 'Size.' } })]
	],
	'a result field described in 161 characters': [
		'languages',
		/160/,
		[withOutput({ size: { type: 'integer', description: 'e'.repeat(161), 'x-fr': 'Taille.' } })]
	],
	'a result that is not an object': [
		'json-schema',
		/type object/,
		[readTool({ output: shapeRef('warning', 'warnings') })]
	],
	'a keyword of JSON Schema with a typing mistake': [
		'json-schema',
		/minimun/,
		[withOutput({ size: { type: 'integer', minimun: 0 } })]
	],
	'a reference to a shape that does not exist': [
		'json-schema',
		/no shape/,
		[readTool({ output: shapeRef('job', 'none') })]
	],
	'a reference that leaves the shapes': [
		'json-schema',
		/no shape/,
		[readTool({ output: { $ref: `${readTool().$schema}#/$defs/texts` } })]
	],
	'a reference with another keyword': [
		'json-schema',
		/combined/,
		[
			withInput({
				cursor: { ...shapeRef('page', 'cursor'), maxLength: 3 }
			})
		]
	],
	'an error code outside the list': [
		'errors',
		/none\.at_all/,
		[readTool({ errors: ['none.at_all'] })]
	],
	'no example': ['schema', /examples/, [readTool({ examples: [] })]],
	'two examples with the same id': [
		'examples',
		/same id/,
		[readTool({ examples: [example(), example()] })]
	],
	'an example whose input does not follow the schema': [
		'examples',
		/input: .*asset_id/,
		[readTool({ examples: [example({ input: {} })] })]
	],
	'an example whose output does not follow the schema': [
		'examples',
		/output: \/size must be integer/,
		[readTool({ examples: [example({ output: { size: 'big' } })] })]
	],
	'$any in what is sent': [
		'examples',
		/\$any/,
		[readTool({ examples: [example({ input: { asset_id: '$any' } })] })]
	],
	'a placeholder that does not exist': [
		'examples',
		/\$some/,
		[withOutput({ name: { type: 'string' } }, { name: '$some' })]
	],
	'an example answer over 20,000 characters': [
		'budget',
		/20000/,
		[withOutput({ name: { type: 'string' } }, { name: 'x'.repeat(20_000) })]
	]
}

for (const [name, [rule, message, tools]] of Object.entries(refused)) {
	test(`refused: ${name}`, () => {
		const findings = findingsOf({ tools })
		assert.ok(
			findings.some((finding) => finding.rule === rule && message.test(finding.message)),
			`expected [${rule}] ${message}, got ${JSON.stringify(findings, null, 2)}`
		)
		assert.deepEqual([...new Set(findings.map((finding) => finding.rule))], [rule])
	})
}

test('a tool in the folder of another category is refused', () => {
	const files = { 'tools/jobs/asset_get.tool.json': readTool() }
	assert.deepEqual(
		findingsOf({ files }).map(({ file, rule }) => [file, rule]),
		[['tools/jobs/asset_get.tool.json', 'file']]
	)
})
