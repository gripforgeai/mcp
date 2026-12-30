import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { inputOf } from '#support/fake-backend/examples.mjs'
import { readManifest, startFakeBackend } from '#support/fake-backend/index.mjs'
import { emptyFolder, gripforge, NO_TERMINAL, terminal } from '#support/gripforge.mjs'

const KEY = ['gf', 'test', 'only'].join('_')
const SCOPES = ['read', 'write', 'spend', 'publish', 'delete', 'team']

/** A server that notes the calls of the tools in `answers`. */
async function server(t, answers = {}, options = {}) {
	const calls = []
	const noted = Object.fromEntries(
		Object.entries(answers).map(([name, answer]) => [
			name,
			(input) => {
				calls.push(input)
				return answer(input)
			}
		])
	)
	const backend = await startFakeBackend({ keys: { [KEY]: SCOPES }, answers: noted, ...options })
	t.after(() => backend.close())
	return { calls, env: { GRIPFORGE_API_URL: backend.url, GRIPFORGE_API_KEY: KEY } }
}

const preview = ({ project_id, confirm }) => ({
	deleted: confirm !== undefined,
	project: { project_id, name: 'Castle', theme_asset_id: null },
	released: [],
	released_total: 0,
	blocked_packs: [],
	confirm: confirm === undefined ? 'yes-please' : null,
	warnings: []
})
const PROJECT = '{"project_id":"0b8f2c1e-5a5d-4a57-9a52-7a3b1c9d2e4f"}'

test('tools lists, filters and describes, with or without a key', async (t) => {
	const { code, out } = await gripforge(t, ['tools', '--json'])
	assert.equal(code, 0)
	const names = JSON.parse(out).tools.map(({ name }) => name)
	assert.ok(names.includes('account_get') && names.includes('sdk_run'))
	const { env } = await server(t)
	const filtered = await gripforge(t, ['tools', 'SDK_'], { env })
	assert.deepEqual(filtered.out.match(/^sdk_\w+/gm), ['sdk_download', 'sdk_list', 'sdk_run'])
	const one = JSON.parse((await gripforge(t, ['tools', 'asset_search', '--json'], { env })).out)
	assert.equal(one.name, 'asset_search')
	assert.equal(one.inputSchema.type, 'object')
	assert.equal((await gripforge(t, ['tools', 'nothing-like-it'])).code, 2)
})

test('call gives the answer of the tool, whole', async (t) => {
	const { env } = await server(t)
	const { code, out } = await gripforge(t, ['call', 'account_get', '--json'], { env })
	assert.equal(code, 0)
	const { output } = readManifest().tools.find(({ name }) => name === 'account_get')
	for (const name of output.required) assert.ok(name in JSON.parse(out), name)
	assert.doesNotMatch(out, new RegExp(KEY))
})

test('the arguments come from the command, a file or the standard input', async (t) => {
	const { env, calls } = await server(t, { project_delete: preview })
	const file = join(emptyFolder(t), 'input.json')
	writeFileSync(file, `\uFEFF${PROJECT}`)
	await gripforge(t, ['call', 'project_delete', PROJECT], { env })
	await gripforge(t, ['call', 'project_delete', '--input', file], { env })
	await gripforge(t, ['call', 'project_delete', '-'], { env, input: PROJECT })
	assert.deepEqual(calls, [JSON.parse(PROJECT), JSON.parse(PROJECT), JSON.parse(PROJECT)])
})

test('what is badly written sends nothing', async (t) => {
	const { env, calls } = await server(t, { project_delete: preview })
	for (const args of [
		[],
		['project_delete', '{'],
		['project_delete', '[]'],
		['project_delete', '{}', '{}'],
		['project_delete', '--input'],
		['project_delete', '--input', 'absent.json'],
		['project_delete', PROJECT, '--force'],
		['not_a_tool']
	]) {
		const { code, out } = await gripforge(t, ['call', ...args], { env })
		assert.equal(code, 2, args.join(' '))
		assert.equal(out, '')
	}
	assert.deepEqual(calls, [])
})

test('without a key, or refused, the reason is given and the exit code says it', async (t) => {
	const without = await gripforge(t, ['call', 'account_get', '--json'])
	assert.equal(without.code, 4)
	assert.equal(JSON.parse(without.out).error.code, 'auth.missing')
	const { env } = await server(t, {}, { keys: { [KEY]: ['read'] } })
	const refused = await gripforge(t, ['call', 'project_delete', PROJECT, '--json'], { env })
	assert.equal(refused.code, 4)
	assert.equal(JSON.parse(refused.out).error.code, 'auth.scope')
	const wrong = await gripforge(t, ['call', 'asset_search', '{"nothing_like_it":1}'], { env })
	assert.equal(wrong.code, 1)
	assert.match(wrong.err, /nothing_like_it/)
	// The fake server has no such example, and answers with an error of the protocol.
	const broken = await gripforge(t, ['call', 'asset_get', '{}', '--json'], { env })
	assert.equal(broken.code, 1)
	assert.equal(JSON.parse(broken.out).error.code, 'service.no_answer')
})

test('what is announced is not done without its confirm, even with --yes', async (t) => {
	const { env, calls } = await server(t, { project_delete: preview })
	for (const more of [[], ['--yes'], ['--json']]) {
		const { code, out } = await gripforge(t, ['call', 'project_delete', PROJECT, ...more], {
			env
		})
		assert.equal(code, 3)
		assert.equal(JSON.parse(out).deleted, false)
	}
	assert.ok(calls.every(({ confirm }) => confirm === undefined))
	const accepted = JSON.stringify({ ...JSON.parse(PROJECT), confirm: 'yes-please' })
	const { code, out } = await gripforge(t, ['call', 'project_delete', accepted], { env })
	assert.equal(code, 0)
	assert.equal(JSON.parse(out).deleted, true)
})

test('a yes that is no longer worth anything does not pass for done', async (t) => {
	const { env, calls } = await server(t, {
		project_delete: ({ project_id }) => preview({ project_id })
	})
	const late = JSON.stringify({ ...JSON.parse(PROJECT), confirm: 'too-old' })
	const { code, out } = await gripforge(t, ['call', 'project_delete', late, '--json'], { env })
	assert.equal(code, 3)
	assert.equal(JSON.parse(out).deleted, false)
	assert.equal(calls.length, 1)
})

test('the yes that the contract asks of an agent is asked, and no other', async (t) => {
	const error = () => ({ error: { code: 'asset.not_found' } })
	const { env, calls } = await server(t, {
		account_update: error,
		asset_update: error,
		project_save: error
	})
	const id = '0b8f2c1e-5a5d-4a57-9a52-7a3b1c9d2e4f'
	for (const [name, input, exit] of [
		['account_update', { spend_first: 'credits' }, 3],
		['asset_update', { asset_id: id, current_version: 2 }, 3],
		['asset_update', { asset_id: id, licenses: ['cc0'] }, 3],
		['asset_update', { asset_id: id, media: [{ media_id: id, remove: true }] }, 3],
		['project_save', { project_id: 'none', asset_ids: [id] }, 3],
		['asset_update', { asset_id: id, notes: 'Sword' }, 1],
		['project_save', { name: 'Castle' }, 1]
	]) {
		const { code } = await gripforge(t, ['call', name, JSON.stringify(input)], { env })
		assert.equal(code, exit, JSON.stringify(input))
	}
	assert.equal(calls.length, 2)
})

test('a cost is announced, and nothing starts', async (t) => {
	const { env, calls } = await server(t, {
		generation_start: () => ({
			job: null,
			confirmation: {
				pays: 'credits',
				credits: 10,
				units: null,
				out_of_pack: [],
				confirm: 'the-cost'
			},
			warnings: []
		})
	})
	const input = '{"generator":"model3d.generate","params":{},"idempotency_key":"test-cost-1"}'
	const { code, out } = await gripforge(t, ['call', 'generation_start', input, '--yes'], { env })
	assert.equal(code, 3)
	assert.equal(JSON.parse(out).confirmation.credits, 10)
	assert.equal(calls.length, 1)
})

test('publishing asks before anything is sent; --yes answers', async (t) => {
	const { env, calls } = await server(t, {
		asset_publish: () => ({ error: { code: 'asset.not_found' } })
	})
	const tool = readManifest().tools.find(({ name }) => name === 'asset_publish')
	const input = JSON.stringify(inputOf(tool, tool.examples[0]))
	const asked = await gripforge(t, ['call', 'asset_publish', input, '--json'], { env })
	assert.equal(asked.code, 3)
	assert.equal(JSON.parse(asked.out).error.code, 'confirm.needed')
	assert.deepEqual(calls, [])
	const { code } = await gripforge(t, ['call', 'asset_publish', input, '--yes'], { env })
	assert.equal(code, 1)
	assert.equal(calls.length, 1)
})

for (const [reply, sent, exit] of [
	['y', 2, 0],
	['n', 1, 3]
])
	test(
		`in a terminal, the answer "${reply}" is the one that counts`,
		{ skip: NO_TERMINAL },
		async (t) => {
			const { env, calls } = await server(t, { project_delete: preview })
			const { code, out } = await terminal(t, ['call', 'project_delete', PROJECT], {
				env,
				replies: [[/\[y\/N\]/, `${reply}\n`]]
			})
			assert.equal(code, exit, out)
			assert.equal(calls.length, sent)
			if (sent === 2) assert.equal(calls[1].confirm, 'yes-please')
		}
	)
