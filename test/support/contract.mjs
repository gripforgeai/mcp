// A small contract for the tests: the real schemas and shapes, with lists and tools of its own, so
// that a change in the real lists never breaks a test about a rule.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
	checkContract,
	createManifest,
	loadContract,
	readContractFiles
} from '@gripforgeai/mcp-contract'

export const CONTRACT = dirname(fileURLToPath(import.meta.resolve('#contract/verbs.json')))
const real = readContractFiles(CONTRACT)

/** Path written in a tool file to reach another file of the contract. */
const fromTool = (file) => posix.relative('tools/assets', file)
export const shapeRef = (file, name) => ({
	$ref: `${fromTool(`shapes/${file}.schema.json`)}#/$defs/${name}`
})
/** One of the lists read in the file of the addresses: `tab`, `settingName` or `generator`. */
export const siteList = (name) => ({ $ref: `${fromTool('studio-urls.json')}#/$defs/${name}` })

const texts = (en) => ({ en, fr: `${en} (fr)` })
const verb = (id, readOnlyHint, destructiveHint = false) => ({
	id,
	meaning: texts(id),
	readOnlyHint,
	destructiveHint
})

const lists = {
	'categories.json': {
		schema: 'gripforge.mcp-categories/1',
		categories: [
			{ id: 'assets', objects: ['asset'], title: texts('Assets') },
			{ id: 'jobs', objects: ['job'], title: texts('Jobs') },
			{ id: 'create', objects: ['generation'], title: texts('Create') },
			{ id: 'studios', objects: ['studio'], title: texts('Studios') }
		]
	},
	'verbs.json': {
		schema: 'gripforge.mcp-verbs/1',
		verbs: [
			verb('get', true),
			verb('start', false),
			verb('open', false),
			verb('delete', false, true)
		]
	},
	'studios.json': {
		schema: 'gripforge.mcp-pages/1',
		pages: [
			{ id: 'assets', path: '/assets/', title: texts('Assets') },
			{ id: 'studio-3d', path: '/studios/3d/[id]/[tab]/', title: texts('3D studio') },
			{ id: 'studio-embed', path: '/embed/[id]/', title: texts('Studio on its own') },
			{ id: 'create', path: '/create/', title: texts('Create a model') }
		]
	},
	'studio-urls.json': {
		schema: 'gripforge.studio-urls/1',
		maxLength: 2000,
		languages: { default: 'en', prefixed: ['fr'] },
		pages: [
			{
				id: 'studio-3d',
				route: '/studios/3d/[id]/[tab]/',
				tabs: [
					{ id: 'mesh', segment: 'mesh' },
					{ id: 'face', segment: 'visage', only: 'character' }
				],
				embed: { route: '/embed/[id]/', tabs: ['mesh'], params: [] },
				params: [
					{
						name: 'version',
						type: 'number',
						min: 1,
						prepares: false,
						effect: texts('Version.')
					},
					{
						name: 'light',
						tabs: ['mesh'],
						type: 'choice',
						values: ['sky', 'studio'],
						prepares: false,
						effect: texts('Light of the `scene`.')
					}
				]
			},
			{
				id: 'create',
				route: '/create/',
				generators: [{ tag: 'model.make', with: { source: 'image' } }],
				params: [
					{
						name: 'source',
						type: 'choice',
						values: ['image'],
						prepares: true,
						effect: texts('Source.')
					},
					{
						name: 'quality',
						catalog: 'profile',
						catalogOf: ['model.make'],
						type: 'name',
						prepares: true,
						effect: texts('Quality of the model.')
					},
					{
						name: 'look',
						catalog: 'look',
						catalogOf: ['model.make'],
						requires: { source: ['text'] },
						type: 'name',
						prepares: true,
						effect: texts('Look of the drawing.')
					},
					{
						name: 'concept',
						type: 'name',
						prepares: true,
						effect: texts('Image to start from.')
					},
					{
						name: 'generation',
						requires: { source: ['text'] },
						type: 'name',
						prepares: true,
						effect: texts('Drawing already started.')
					},
					{
						name: 'design',
						type: 'choice',
						values: ['free'],
						prepares: true,
						effect: texts('Style of the drawing.')
					}
				]
			}
		]
	},
	'needs.json': {
		schema: 'gripforge.mcp-needs/1',
		needs: [{ id: 'lib', title: texts('Find an asset.') }]
	},
	'guides.json': {
		schema: 'gripforge.mcp-guides/1',
		title: texts('Recipes'),
		skill: { name: 'gripforge', description: 'What to use for what.' },
		intro: texts('One recipe per task.'),
		limits: [texts('No sound.')]
	},
	'errors.json': {
		schema: 'gripforge.mcp-errors/1',
		errors: [{ code: 'rate.limited', how_to_fix: texts('Wait {delay}.') }]
	},
	'released.json': { schema: 'gripforge.mcp-released/1', version: null, tools: [] }
}

/** A valid read-only tool, with the changes given. A change to `undefined` removes the key. */
export function readTool(changes = {}) {
	return {
		$schema: fromTool('schema/tool.schema.json'),
		schema: 'gripforge.mcp-tool/1',
		name: 'asset_get',
		category: 'assets',
		since: '1.0.0',
		availability: 'stable',
		runs: 'hosted',
		reflects: [{ page: 'assets', action: 'open' }],
		access: { scope: 'read' },
		cost: 'free',
		long: 'none',
		always_load: false,
		annotations: {
			readOnlyHint: true,
			destructiveHint: false,
			idempotentHint: true,
			openWorldHint: false
		},
		title: texts('Read an asset'),
		description: texts('Read an asset.'),
		input: {
			type: 'object',
			additionalProperties: false,
			required: ['asset_id'],
			properties: { asset_id: parameter() }
		},
		output: {
			type: 'object',
			additionalProperties: false,
			required: ['size'],
			properties: { size: { type: 'integer' } }
		},
		errors: ['rate.limited'],
		examples: [example()],
		...changes
	}
}

/** A valid tool that may spend: it returns a job, or a cost to confirm first. */
export function spendingTool(changes = {}) {
	return readTool({
		name: 'job_start',
		category: 'jobs',
		access: { scope: 'spend' },
		cost: 'confirmed',
		long: 'job',
		annotations: {
			readOnlyHint: false,
			destructiveHint: false,
			idempotentHint: true,
			openWorldHint: false
		},
		input: {
			type: 'object',
			additionalProperties: false,
			required: ['size'],
			properties: {
				size: parameter({ type: 'number', minimum: 0 }),
				confirm: parameter()
			}
		},
		output: shapeRef('spend', 'spendResult'),
		examples: [
			example({
				input: { size: 10 },
				output: { job: STARTED_JOB, confirmation: null, warnings: [] }
			})
		],
		...changes
	})
}

const STARTED_JOB = { id: '$any', kind: 'generation', status: 'queued', progress: 0, cost: 10 }

/** A valid `job_get`: the short forms of the real shapes send to it for the whole ones. */
export const jobTool = (changes = {}) =>
	readTool({
		name: 'job_get',
		category: 'jobs',
		output: shapeRef('job', 'jobResult'),
		examples: [example({ output: { job: STARTED_JOB, warnings: [] } })],
		...changes
	})

/** A valid `generation_start`: the short form of a cost to confirm sends to it for the whole one. */
export const startTool = () => spendingTool({ name: 'generation_start', category: 'create' })

export const parameter = (changes = {}) => ({
	type: 'string',
	description: 'The asset.',
	'x-fr': "L'asset.",
	...changes
})

export const example = (changes = {}) => ({
	id: 'one',
	given: 'minimal',
	title: texts('One asset'),
	input: { asset_id: '$fixture.asset' },
	output: { size: 3 },
	...changes
})

/** A valid recipe of two steps, with the changes given. It calls the tool of `readTool`. */
export function guide(changes = {}) {
	return {
		schema: 'gripforge.mcp-guide/1',
		id: 'read',
		title: texts('Read an asset'),
		summary: texts('Read an asset, then tell what it is.'),
		skill: { name: 'gripforge-read', description: 'Read an asset. Use when the user asks.' },
		intro: texts('Two steps.'),
		steps: [
			{
				text: texts('Read it with `asset_get`.'),
				call: { tool: 'asset_get', arguments: { asset_id: '$fixture.asset' } }
			},
			{ text: texts('Tell the user what it is.') }
		],
		...changes
	}
}

/** The instructions that name these recipes: one that nothing names is refused. */
export const naming = (...guides) => ({
	'instructions.en.md': `Recipes: ${guides.map(({ id }) => `mcp/guides/${id}`).join(', ')}.\nWarnings never block.`
})

/**
 * Files of the small contract.
 * @param {object} [options]
 * @param {object[]} [options.tools]
 * @param {object[]} [options.guides] recipes, each written in the file of its id
 * @param {Record<string, any>} [options.files] added or replaced; an object is written as JSON, null removes
 */
export function contractFiles({ tools = [readTool()], guides = [], files = {} } = {}) {
	const result = new Map([...real].filter(([path]) => /^(?:schema|shapes)\//.test(path)))
	const put = (path, value) =>
		value === null
			? result.delete(path)
			: result.set(path, typeof value === 'string' ? value : JSON.stringify(value))
	for (const [path, value] of Object.entries(lists)) put(path, value)
	put('instructions.en.md', 'Hello. Warnings never block.')
	for (const tool of tools) put(`tools/${tool.category}/${tool.name}.tool.json`, tool)
	for (const recipe of guides) put(`guides/${recipe.id}.guide.json`, recipe)
	for (const [path, value] of Object.entries(files)) put(path, value)
	return result
}

/** The small contract, loaded as a real one: every `$ref` is replaced. */
export function contractOf(options) {
	const folder = mkdtempSync(join(tmpdir(), 'mcp-contract-'))
	try {
		for (const [path, text] of contractFiles(options)) {
			mkdirSync(dirname(join(folder, path)), { recursive: true })
			writeFileSync(join(folder, path), text)
		}
		return loadContract(folder)
	} finally {
		rmSync(folder, { recursive: true })
	}
}

/** The manifest of these tools, with the real error codes: a server may give any of them. */
export const manifestOf = (tools) =>
	createManifest(
		contractOf({ tools, files: { 'errors.json': real.get('errors.json') } }),
		'1.0.0'
	)

/** A list of the small contract, changed by `change`. */
export function listWith(file, change) {
	const list = structuredClone(lists[file])
	change(list)
	return { [file]: list }
}

export const findingsOf = (options, state = {}) =>
	checkContract(contractFiles(options), { version: '1.0.0', awaited: [], ...state })

/** Rules broken, each one once. */
export const rulesOf = (options, state) => [
	...new Set(findingsOf(options, state).map(({ rule }) => rule))
]
