import assert from 'node:assert/strict'
import test from 'node:test'
import { checkPairs, hiddenBy, LIMITS, toolLists } from '@gripforgeai/mcp-contract'
import { findingsOf, listWith, parameter, readTool, rulesOf } from '#support/contract.mjs'

const letters = (index) => `x${String.fromCharCode(97 + Math.floor(index / 26), 97 + (index % 26))}`

/** `count` tools on `count` objects of the same category. */
function many(count, changes = {}) {
	const objects = Array.from({ length: count }, (_, index) => letters(index))
	return {
		tools: objects.map((object) => readTool({ name: `${object}_get`, ...changes })),
		files: {
			...listWith('categories.json', ({ categories }) => (categories[0].objects = objects))
		}
	}
}
const messages = (options, state) => findingsOf(options, state).map(({ message }) => message)

test('budget: 31 hosted tools pass, 32 do not', () => {
	assert.deepEqual(messages(many(LIMITS.hosted)), [])
	assert.deepEqual(messages(many(LIMITS.hosted + 1)), ['32 hosted tools, 31 at most'])
})

test('budget: 4 local tools pass, 5 do not', () => {
	assert.deepEqual(messages(many(LIMITS.local, { runs: 'local' })), [])
	assert.deepEqual(messages(many(LIMITS.local + 1, { runs: 'local' })), [
		'5 local tools, 4 at most'
	])
})

test('budget: 34 tools at most, planned ones included', () => {
	const options = many(LIMITS.tools + 1, { availability: 'planned' })
	assert.ok(messages(options).includes('35 tools, 34 at most'))
})

test('budget: 3 tools always loaded pass, 4 do not', () => {
	assert.deepEqual(messages(many(LIMITS.alwaysLoad, { always_load: true })), [])
	assert.deepEqual(messages(many(LIMITS.alwaysLoad + 1, { always_load: true })), [
		'4 tools always loaded, 3 at most'
	])
})

test('budget: tool descriptions stay under 12 KB together, counted in bytes', () => {
	const description = (en) => ({ description: { en, fr: 'Lire.' } })
	assert.deepEqual(messages(many(30, description('e'.repeat(400)))), [])
	assert.deepEqual(messages(many(20, description('é'.repeat(400)))), [
		'16000 bytes of tool descriptions, 12288 at most'
	])
})

/** A tool with `count` more arguments, each as long as it may be. */
const input = (keyword, count = 40) => {
	const { properties, ...rest } = readTool().input
	const base = { ...properties.asset_id, 'x-fr': 'é'.repeat(160) }
	const extra = Array.from({ length: count }, (_, i) => [`p${i}`, { ...base, ...keyword }])
	return { input: { ...rest, properties: { ...properties, ...Object.fromEntries(extra) } } }
}

test('budget: the whole tools/list stays under 100 KB, French texts not counted', () => {
	assert.deepEqual(messages(many(15, input({}))), [])
	assert.match(
		messages(many(15, input({ description: 'e'.repeat(160) })))[0],
		/^\d+ bytes in tools\/list, 102400 at most$/
	)
})

test('budget: the ceiling bears on the longest list that one client receives, not on every tool together', () => {
	const options = many(16, input({ description: 'e'.repeat(160) }, 30))
	const hosted = options.tools.slice(0, 14)
	const local = options.tools.slice(14)
	for (const tool of local) tool.runs = 'local'
	// The 14 hosted tools pass alone. With two tools of its own, the local package lists 16 of them: too long.
	assert.deepEqual(messages({ ...options, tools: hosted }), [])
	assert.match(messages(options)[0], /^\d+ bytes in tools\/list, 102400 at most$/)
	// Each one replaces a hosted tool: no client receives more than 14 tools.
	local.forEach((tool, index) => (tool.hides = [hosted[index].name]))
	assert.deepEqual(messages(options), [])
	assert.deepEqual(
		toolLists(options.tools).local.map(({ name }) => name),
		[...hosted.slice(2), ...local].map(({ name }) => name)
	)
	assert.deepEqual(toolLists(options.tools).hosted, hosted)
})

test('lists: one rule says what the local package hides, for the ceiling and for the program', () => {
	const own = [
		{ name: 'asset_upload', hides: ['upload_start', 'upload_finish'] },
		{ name: 'asset_download' }
	]
	assert.deepEqual([...hiddenBy(own)].sort(), [
		'asset_download',
		'asset_upload',
		'upload_finish',
		'upload_start'
	])
	assert.deepEqual([...hiddenBy([])], [])
})

test('names: two names made of the same words in another order are refused', () => {
	assert.deepEqual(checkPairs(['asset_get', 'asset_search', 'job_get']), [])
	assert.deepEqual(
		checkPairs(['game_audit', 'asset_get', 'audit_game']).map(({ message }) => message),
		['"audit_game" and "game_audit" say the same thing']
	)
	const files = {
		...listWith('categories.json', ({ categories }) => categories[0].objects.push('get')),
		...listWith('verbs.json', ({ verbs }) => verbs.push({ ...verbs[0], id: 'asset' }))
	}
	assert.deepEqual(rulesOf({ tools: [readTool(), readTool({ name: 'get_asset' })], files }), [
		'name'
	])
})

const instructions = (text, changes = {}, state = {}) =>
	messages({ tools: [readTool(changes)], files: { 'instructions.en.md': text } }, state)

test('instructions: a stable tool may be named, and words that are not tools are ignored', () => {
	assert.deepEqual(instructions('Call asset_get, then read poll_after_s and how_to_fix.'), [])
})

test('instructions: the name of an argument or of a field of a result is not a tool', () => {
	const input = {
		...readTool().input,
		properties: { ...readTool().input.properties, job_kind: parameter() }
	}
	assert.deepEqual(
		instructions('Pass asset_id and job_kind, then give studio_url.', { input }),
		[]
	)
	assert.deepEqual(instructions('Pass job_colour.', { input }), [
		'"job_colour" is not a stable tool'
	])
})

test('instructions: a planned, preview, unknown or misspelt tool is refused', () => {
	for (const availability of ['planned', 'preview'])
		assert.deepEqual(instructions('Call asset_get.', { availability }), [
			'"asset_get" is not a stable tool'
		])
	assert.deepEqual(instructions('Call job_get, asset_find.'), [
		'"job_get" is not a stable tool',
		'"asset_find" is not a stable tool'
	])
})

test('instructions: an awaited tool is accepted until it is stable or no longer named', () => {
	const awaited = ['asset_get']
	assert.deepEqual(instructions('Call asset_get.', { availability: 'planned' }, { awaited }), [])
	const stale = ['"asset_get" is no longer awaited: remove it from the list']
	assert.deepEqual(instructions('Call asset_get.', {}, { awaited }), stale)
	assert.deepEqual(instructions('Hello.', { availability: 'planned' }, { awaited }), stale)
})

test('instructions: 2,000 characters, and a first paragraph of 500', () => {
	const paragraphs = (length) => `Hello.\n\n${'e'.repeat(length - 8)}`
	assert.deepEqual(instructions(paragraphs(2000)), [])
	assert.deepEqual(instructions(paragraphs(2001)), ['2001 characters, 2000 at most'])
	assert.deepEqual(instructions('e'.repeat(500)), [])
	assert.deepEqual(instructions('e'.repeat(501)), [
		'501 characters in the first paragraph, 500 at most'
	])
})

const released = (version, ...tools) => ({
	'released.json': { schema: 'gripforge.mcp-released/1', version, tools }
})
const compatibility = (files, version, tools = [readTool()]) =>
	findingsOf({ tools, files }, { version }).map(({ rule }) => rule)

test('compatibility: a published tool that stays stable passes', () => {
	assert.deepEqual(compatibility(released('1.0.0', { name: 'asset_get' }), '1.1.0-dev.0'), [])
})

test('compatibility: a published tool cannot disappear, nor stop being stable', () => {
	const files = released('1.0.0', { name: 'asset_get' }, { name: 'job_get' })
	assert.deepEqual(compatibility(files, '2.0.0'), ['compatibility'])
	const planned = readTool({ name: 'job_get', category: 'jobs', availability: 'planned' })
	assert.deepEqual(compatibility(files, '2.0.0', [readTool(), planned]), ['compatibility'])
})

test('compatibility: a tool published as deprecated leaves one minor version later', () => {
	const files = released(
		'1.2.0',
		{ name: 'asset_get' },
		{ name: 'job_get', deprecated_since: '1.2.0' }
	)
	assert.deepEqual(compatibility(files, '1.2.1'), ['compatibility'])
	for (const version of ['1.3.0-dev.0', '1.10.0', '2.0.0'])
		assert.deepEqual(compatibility(files, version), [])
})

test('compatibility: a deprecation starts with the version being prepared, and keeps its date', () => {
	const tools = (since) => [
		readTool(),
		readTool({
			name: 'job_get',
			category: 'jobs',
			deprecated: { since, replaced_by: 'asset_get' }
		})
	]
	const before = released('1.1.0', { name: 'asset_get' }, { name: 'job_get' })
	assert.deepEqual(compatibility(before, '1.2.0-dev.0', tools('1.2.0')), [])
	for (const since of ['0.0.1', '1.1.0', '1.3.0'])
		assert.deepEqual(compatibility(before, '1.2.0-dev.0', tools(since)), ['compatibility'])

	const after = released(
		'1.2.0',
		{ name: 'asset_get' },
		{ name: 'job_get', deprecated_since: '1.2.0' }
	)
	assert.deepEqual(compatibility(after, '1.3.0-dev.0', tools('1.2.0')), [])
	assert.deepEqual(compatibility(after, '1.3.0-dev.0', tools('1.0.0')), ['compatibility'])
})

test('compatibility: a version being released records exactly its stable tools', () => {
	const since = '1.1.0'
	const old = readTool({
		name: 'job_get',
		category: 'jobs',
		deprecated: { since, replaced_by: 'asset_get' }
	})
	const tools = [readTool(), old]
	const record = [{ name: 'asset_get' }, { name: 'job_get', deprecated_since: since }]
	assert.deepEqual(compatibility(released(since, ...record), since, tools), [])
	assert.deepEqual(compatibility(released(since, record[0]), since, tools), ['compatibility'])
	assert.deepEqual(compatibility(released(since, record[0], { name: 'job_get' }), since, tools), [
		'compatibility'
	])
})
