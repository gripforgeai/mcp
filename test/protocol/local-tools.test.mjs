// The tools of the computer: the published program, a real client, the fake backend, and a storage that really
// receives the parts and really gives the files.
import assert from 'node:assert/strict'
import {
	chmodSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	symlinkSync,
	utimesSync,
	writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { createValidator, problemsOf, toolListEntry } from '@gripforgeai/mcp-contract'
import { createLocalTools } from '#mcp/local/index.js'
import { readManifest, startFakeBackend } from '#support/fake-backend/index.mjs'
import { sha256, startFakeStorage } from '#support/fake-storage.mjs'
import { connectProgram, leaveDuringCall, REVISIONS } from '#support/mcp-client.mjs'

const KEY = ['gf', 'test', 'only'].join('_')
const manifest = readManifest()
const REAL = manifest
/** media_upload is planned, so the program leaves it out: here it is served, to try what is written. */
const WITH_MEDIA = {
	...manifest,
	tools: manifest.tools.map((tool) =>
		tool.name === 'media_upload' ? { ...tool, availability: 'stable' } : tool
	)
}
const entry = (name) => toolListEntry(manifest.tools.find((tool) => tool.name === name))
const checkError = createValidator().compile(manifest.shapes['error/errorResult'])
const env = (url) => ({ GRIPFORGE_API_URL: url, GRIPFORGE_API_KEY: KEY })
const NEW_ASSET = { category: '3d', name: 'Stone well' }
const CONTENT = 'twenty-one bytes long'

function folderFor(t) {
	const folder = mkdtempSync(join(tmpdir(), 'mcp-local-'))
	t.after(() => rmSync(folder, { recursive: true, force: true }))
	return folder
}

function fileIn(folder, name = 'well.glb', content = CONTENT) {
	writeFileSync(join(folder, name), content)
	return join(folder, name)
}

/** The program between a client and the two servers. */
async function setUp(t, { storage: options, manifest = REAL, ...backendOptions } = {}) {
	const storage = await startFakeStorage(t, options)
	const backend = await startFakeBackend({
		manifest,
		keys: { [KEY]: ['read', 'write'] },
		...backendOptions,
		answers: { ...storage.answers, ...backendOptions.answers }
	})
	t.after(() => backend.close())
	const { client, journal } = await connectProgram(t, { env: env(backend.url), manifest })
	// With the list in hand, the client checks each result against the outputSchema, and connectProgram against the
	// whole form.
	await client.listTools()
	const call = (name, input) => client.callTool({ name, arguments: input })
	return { storage, backend, client, journal, folder: folderFor(t), call }
}

const errorOf = ({ isError, structuredContent }) => {
	assert.equal(isError, true, JSON.stringify(structuredContent))
	assert.deepEqual(problemsOf(checkError, structuredContent), [])
	return structuredContent.error
}
const outputOf = ({ isError, content, structuredContent }) => {
	assert.ok(!isError, content[0].text)
	assert.deepEqual(JSON.parse(content[0].text), structuredContent)
	return structuredContent
}

for (const revision of Object.keys(REVISIONS)) {
	test(`${revision}: the tools of the computer are listed, and hide what they replace`, async (t) => {
		const backend = await startFakeBackend({ manifest, keys: { [KEY]: ['read'] } })
		t.after(() => backend.close())
		const expected = manifest.tools
			.filter(({ name, runs }) => runs === 'hosted' && !name.startsWith('upload_'))
			// A planned tool is declared, and not listed: nothing serves it yet.
			.filter(({ availability }) => availability !== 'planned')
			.map(({ name }) => name)
		for (const variables of [env(backend.url), {}]) {
			const { client } = await connectProgram(t, { env: variables, manifest, revision })
			const { tools } = await client.listTools()
			assert.deepEqual(
				tools.map(({ name }) => name),
				[...expected, 'asset_download', 'asset_upload']
			)
			for (const name of ['asset_download', 'asset_upload'])
				assert.deepEqual(
					tools.find((tool) => tool.name === name),
					entry(name)
				)
		}
	})
}

test('every tool of the computer of the contract is in the program', () => {
	const names = [...createLocalTools({ manifest }).keys()]
	assert.deepEqual(names, ['asset_download', 'asset_upload'])
	const planned = manifest.tools.map((tool) => ({ ...tool, availability: 'planned' }))
	const none = createLocalTools({ manifest: { ...manifest, tools: planned } })
	assert.deepEqual([...none.keys()], [])
	const unknown = manifest.tools.map((tool) => ({ ...tool, runs: 'local' }))
	assert.throws(
		() => createLocalTools({ manifest: { ...manifest, tools: unknown } }),
		/not a tool/
	)
})

test('media_upload waits for its turn: planned, it is not in the program; served, it is', () => {
	assert.ok(!createLocalTools({ manifest }).has('media_upload'))
	assert.deepEqual(
		[...createLocalTools({ manifest: WITH_MEDIA }).keys()],
		['asset_download', 'asset_upload', 'media_upload']
	)
})

/** The page of an asset, as asset_update gives it once the image is on it. */
function pageOf(storage, calls) {
	const media = [
		{
			media_id: 'm1',
			kind: 'image',
			url: 'https://media.gripforge.ai/1',
			caption: null,
			cover: false
		}
	]
	return {
		upload_start(input) {
			calls.push(['upload_start', input])
			return storage.answers.upload_start(input)
		},
		asset_update(input) {
			calls.push(['asset_update', input])
			const [{ upload_id, caption = null, cover = false }] = input.media
			media.push({
				media_id: `m-${upload_id}`,
				kind: 'image',
				url: 'https://media.gripforge.ai/2',
				caption,
				cover
			})
			return {
				asset: {
					asset_id: input.asset_id,
					version: 1,
					name: 'Stone well',
					category: '3d',
					studio_url: null,
					proposal: false
				},
				description: null,
				tags: [],
				media,
				warnings: []
			}
		}
	}
}

test('media_upload sends the image as an image of a page, then adds it to the page: no import', async (t) => {
	const calls = []
	const context = await setUp(t, {
		manifest: WITH_MEDIA,
		storage: { partSize: 1000 },
		answers: {
			upload_start: (input) => answers.upload_start(input),
			asset_update: (input) => answers.asset_update(input)
		}
	})
	const { storage, folder, call } = context
	const answers = pageOf(storage, calls)
	const input = {
		file_path: fileIn(folder, 'well.png'),
		asset_id: 'a',
		caption: 'At dusk',
		cover: true
	}
	const output = outputOf(await call('media_upload', input))
	assert.equal(output.asset_id, 'a')
	assert.deepEqual(
		output.media.map(({ media_id, caption, cover }) => [media_id, caption, cover]),
		[
			['m1', null, false],
			['m-1', 'At dusk', true]
		]
	)
	assert.deepEqual(calls, [
		[
			'upload_start',
			{
				file_name: 'well.png',
				content_type: 'image/png',
				size_bytes: CONTENT.length,
				use: 'media'
			}
		],
		[
			'asset_update',
			{ asset_id: 'a', media: [{ upload_id: '1', caption: 'At dusk', cover: true }] }
		]
	])
	// The bytes are on the storage, and nothing was imported: the upload is not finished as an asset.
	const [{ body, headers }, ...others] = storage.requests
	assert.deepEqual([body.toString(), headers['content-type']], [CONTENT, 'image/png'])
	assert.equal(others.length, 0)
	assert.equal(storage.uploads.get('1').finished, null)
})

test('media_upload without caption nor cover sends neither, and a file that is no image sends nothing', async (t) => {
	const calls = []
	const context = await setUp(t, {
		manifest: WITH_MEDIA,
		storage: { partSize: 1000 },
		answers: {
			upload_start: (input) => answers.upload_start(input),
			asset_update: (input) => answers.asset_update(input)
		}
	})
	const { storage, folder, call } = context
	const answers = pageOf(storage, calls)
	const refused = await call('media_upload', { file_path: fileIn(folder), asset_id: 'a' })
	assert.equal(errorOf(refused).code, 'upload.type_refused')
	assert.deepEqual([calls.length, storage.requests.length], [0, 0])
	outputOf(await call('media_upload', { file_path: fileIn(folder, 'well.webp'), asset_id: 'a' }))
	assert.deepEqual(calls.at(-1), ['asset_update', { asset_id: 'a', media: [{ upload_id: '1' }] }])
})

test('media_upload gives the refusal of the page as it is: a page that is full gets no image', async (t) => {
	const { storage, folder, call } = await setUp(t, {
		manifest: WITH_MEDIA,
		storage: { partSize: 1000 },
		failures: { asset_update: { code: 'asset.media_limit' } }
	})
	const refused = await call('media_upload', {
		file_path: fileIn(folder, 'well.png'),
		asset_id: 'a'
	})
	assert.equal(errorOf(refused).code, 'asset.media_limit')
	assert.match(errorOf(refused).how_to_fix, /30 images and videos at most/)
	assert.equal(storage.requests.length, 1)
})

test('without a key, nothing is read nor sent', async (t) => {
	const { client } = await connectProgram(t, { manifest })
	const call = { name: 'asset_upload', arguments: { file_path: '/nothing.glb' } }
	assert.equal(errorOf(await client.callTool(call)).code, 'auth.missing')
})

test('asset_upload sends every part, then gives the job of the import', async (t) => {
	const { storage, folder, call } = await setUp(t)
	const target = { asset_id: 'a', notes: 'Lighter roof' }
	const result = await call('asset_upload', { file_path: fileIn(folder), ...target })
	assert.equal(outputOf(result).job.kind, 'import')
	const { finished } = storage.uploads.get('1')
	assert.equal(finished.content.toString(), CONTENT)
	assert.deepEqual(finished.target, target)
	assert.deepEqual(
		storage.requests.map(({ body, headers }) => [body.length, headers['content-type']]),
		[
			[8, undefined],
			[8, undefined],
			[5, undefined]
		]
	)
})

test('a file in one part is sent whole, with its type and the warnings of both steps', async (t) => {
	const warning = (code) => ({ code, message: code, how_to_fix: 'Nothing.' })
	const { storage, folder, call } = await setUp(t, {
		storage: { partSize: 1000 },
		answers: {
			upload_start: (input) => ({
				...storage.answers.upload_start(input),
				warnings: [warning('disk.low'), warning('both')]
			}),
			upload_finish: (input) => ({
				...storage.answers.upload_finish(input),
				warnings: [warning('both')]
			})
		}
	})
	const result = await call('asset_upload', { file_path: fileIn(folder, 'A.PNG'), ...NEW_ASSET })
	assert.deepEqual(
		outputOf(result).warnings.map(({ code }) => code),
		['disk.low', 'both']
	)
	const [{ body, headers }, ...others] = storage.requests
	assert.deepEqual([body.toString(), headers['content-type']], [CONTENT, 'image/png'])
	assert.equal(others.length, 0)
})

test('a part that fails is sent again, and only this one', async (t) => {
	const disturb = ({ path, attempt }, response) => {
		if (path !== '/uploads/1/2' || attempt > 2) return false
		if (attempt === 1) response.writeHead(503).end()
		else response.destroy()
		return true
	}
	const { storage, folder, call } = await setUp(t, { storage: { disturb } })
	outputOf(await call('asset_upload', { file_path: fileIn(folder), ...NEW_ASSET }))
	assert.equal(storage.uploads.get('1').finished.content.toString(), CONTENT)
	assert.deepEqual(storage.journal(), [
		'PUT /uploads/1/1',
		'PUT /uploads/1/2',
		'PUT /uploads/1/2',
		'PUT /uploads/1/2',
		'PUT /uploads/1/3'
	])
})

test('after a part that never goes through, a new call only sends what is missing', async (t) => {
	let down = true
	const disturb = ({ path }, response) =>
		down && path === '/uploads/1/2' && (response.writeHead(500).end(), true)
	const { storage, folder, call } = await setUp(t, { storage: { disturb } })
	const upload = { file_path: fileIn(folder), ...NEW_ASSET }
	const error = errorOf(await call('asset_upload', upload))
	assert.equal(error.code, 'transfer.failed')
	assert.match(error.message, /\(well\.glb, part 2 of 3: HTTP 500\)$/)
	assert.equal(storage.requests.length, 4)
	down = false
	outputOf(await call('asset_upload', upload))
	assert.deepEqual(storage.journal().slice(4), ['PUT /uploads/1/2', 'PUT /uploads/1/3'])
	assert.equal(storage.uploads.get('1').finished.content.toString(), CONTENT)
	// Finished: the same file makes another upload.
	outputOf(await call('asset_upload', upload))
	assert.equal(storage.uploads.size, 2)
})

test('an address that the storage refuses is asked for again once, and the upload goes on', async (t) => {
	let refusals = 1
	const disturb = ({ path }, response) =>
		path === '/uploads/1/2' && refusals-- > 0 && (response.writeHead(403).end(), true)
	const { storage, folder, call } = await setUp(t, { storage: { disturb } })
	outputOf(await call('asset_upload', { file_path: fileIn(folder), ...NEW_ASSET }))
	// The server says what it misses: the first part is not sent again.
	assert.deepEqual(storage.journal(), [
		'PUT /uploads/1/1',
		'PUT /uploads/1/2',
		'PUT /uploads/1/2',
		'PUT /uploads/1/3'
	])
	assert.equal(storage.uploads.get('1').resumed, 1)
	assert.equal(storage.uploads.get('1').finished.content.toString(), CONTENT)
})

test('an address that stays refused is not tried a third time, and the next call starts over', async (t) => {
	const disturb = ({ path }, response) =>
		path === '/uploads/1/2' && (response.writeHead(403).end(), true)
	const { storage, folder, call } = await setUp(t, { storage: { disturb } })
	const upload = { file_path: fileIn(folder), ...NEW_ASSET }
	assert.match(errorOf(await call('asset_upload', upload)).message, /part 2 of 3: HTTP 403/)
	assert.equal(storage.requests.length, 3)
	assert.equal(storage.uploads.get('1').resumed, 1)
	outputOf(await call('asset_upload', upload))
	assert.ok(storage.uploads.get('2').finished)
})

/** A second part that does not go through while `down()`, so that an upload is left half done. */
const secondPartDown = (down) => ({
	disturb: ({ path }, response) =>
		down() && path.endsWith('/2') && (response.writeHead(500).end(), true)
})

test('a file that has changed starts over', async (t) => {
	let down = true
	const { storage, folder, call } = await setUp(t, { storage: secondPartDown(() => down) })
	const upload = { file_path: fileIn(folder), ...NEW_ASSET }
	errorOf(await call('asset_upload', upload))
	utimesSync(upload.file_path, 1, 1)
	down = false
	outputOf(await call('asset_upload', upload))
	assert.equal(storage.uploads.get('1').finished, null)
	assert.equal(storage.uploads.get('2').finished.content.toString(), CONTENT)
})

test('addresses that have expired are asked for again, and only what is missing is sent', async (t) => {
	let down = true
	const { storage, folder, call } = await setUp(t, {
		storage: { ...secondPartDown(() => down), lifetime: -1 }
	})
	const upload = { file_path: fileIn(folder), ...NEW_ASSET }
	errorOf(await call('asset_upload', upload))
	down = false
	outputOf(await call('asset_upload', upload))
	assert.deepEqual(storage.journal().slice(4), ['PUT /uploads/1/2', 'PUT /uploads/1/3'])
	assert.equal(storage.uploads.size, 1)
	assert.equal(storage.uploads.get('1').resumed, 1)
	assert.equal(storage.uploads.get('1').finished.content.toString(), CONTENT)
})

test('addresses that have expired for an upload that the server no longer has start over', async (t) => {
	let down = true
	const { storage, folder, call } = await setUp(t, {
		storage: { ...secondPartDown(() => down), lifetime: -1 },
		answers: {
			upload_start: (input) =>
				'upload_id' in input
					? { error: { code: 'upload.not_found' } }
					: storage.answers.upload_start(input)
		}
	})
	const upload = { file_path: fileIn(folder), ...NEW_ASSET }
	errorOf(await call('asset_upload', upload))
	down = false
	outputOf(await call('asset_upload', upload))
	assert.equal(storage.uploads.get('1').finished, null)
	assert.equal(storage.uploads.get('2').finished.content.toString(), CONTENT)
})

/** A texture in three files of the folder, and what says so to asset_upload. */
function texture(folder) {
	const [color, normal, roughness] = ['color', 'normal', 'roughness'].map((map) =>
		fileIn(folder, `bricks_${map}.png`, `${map} of the bricks`)
	)
	return {
		file_path: color,
		files: [
			{ file_path: normal, as: 'normal' },
			{ file_path: roughness, as: 'roughness' }
		],
		normal_format: 'opengl'
	}
}
const TEXTURE = { category: 'texture', name: 'Old bricks' }

test('asset_upload sends several files, then imports them as one asset', async (t) => {
	const { storage, folder, call } = await setUp(t, { storage: { partSize: 1000 } })
	const origin = { license: 'CC-BY-4.0', ai_made: 'no', ai_tool: 'A paint program' }
	const said = { ...TEXTURE, origin, licenses: ['cc-by-4.0'] }
	const result = await call('asset_upload', { ...texture(folder), ...said })
	assert.equal(outputOf(result).job.kind, 'import')
	// One upload per file, each with its type, and one import: the first file is the main one.
	assert.deepEqual(storage.journal(), [
		'PUT /uploads/1/1',
		'PUT /uploads/2/1',
		'PUT /uploads/3/1'
	])
	assert.deepEqual(
		[...storage.uploads.values()].map(({ finished }) => finished.content.toString()),
		['color of the bricks', 'normal of the bricks', 'roughness of the bricks']
	)
	assert.deepEqual(storage.uploads.get('1').finished.target, {
		files: [
			{ upload_id: '2', as: 'normal' },
			{ upload_id: '3', as: 'roughness' }
		],
		normal_format: 'opengl',
		...said
	})
})

test('the images of a ZIP of maps are named, not sent: only the ZIP goes', async (t) => {
	const { storage, folder, call } = await setUp(t)
	const files = [
		{ path: 'bricks_color.png', as: 'color' },
		{ path: 'maps/bricks_orm.png', as: 'orm' }
	]
	outputOf(
		await call('asset_upload', { file_path: fileIn(folder, 'bricks.zip'), files, ...TEXTURE })
	)
	assert.equal(storage.uploads.size, 1)
	assert.deepEqual(storage.uploads.get('1').finished.target, { files, ...TEXTURE })
})

test('an analysis makes no asset, and the import that follows sends nothing again', async (t) => {
	const { storage, folder, call } = await setUp(t, { storage: { partSize: 1000 } })
	const upload = texture(folder)
	// Neither a category nor a name, nor what each file is: the analysis is what suggests them.
	const looked = {
		file_path: upload.file_path,
		files: upload.files.map(({ file_path }) => ({ file_path }))
	}
	outputOf(await call('asset_upload', { ...looked, analyze: true }))
	assert.equal(storage.requests.length, 3)
	for (const { finished, analysed } of storage.uploads.values())
		assert.deepEqual([finished, analysed], [null, 1])
	outputOf(await call('asset_upload', { ...upload, ...TEXTURE, analysis_id: 'imp_1' }))
	assert.equal(storage.requests.length, 3)
	assert.equal(storage.uploads.size, 3)
	assert.equal(storage.uploads.get('1').finished.target.analysis_id, 'imp_1')
	assert.deepEqual(
		storage.uploads.get('1').finished.target.files.map(({ upload_id }) => upload_id),
		['2', '3']
	)
})

test('after a file that does not go through, a new call sends neither the files before it nor its own parts again', async (t) => {
	let down = true
	const disturb = ({ path }, response) =>
		down && path === '/uploads/2/2' && (response.writeHead(500).end(), true)
	const { storage, folder, call } = await setUp(t, { storage: { disturb } })
	const upload = { ...texture(folder), ...TEXTURE }
	const error = errorOf(await call('asset_upload', upload))
	assert.match(error.message, /\(bricks_normal\.png, part 2 of 3: HTTP 500\)$/)
	const sent = storage.requests.length
	down = false
	outputOf(await call('asset_upload', upload))
	assert.deepEqual(storage.journal().slice(sent), [
		'PUT /uploads/2/2',
		'PUT /uploads/2/3',
		'PUT /uploads/3/1',
		'PUT /uploads/3/2',
		'PUT /uploads/3/3'
	])
	assert.equal(storage.uploads.size, 3)
})

test('other files that cannot be sent are refused before the server is asked anything', async (t) => {
	const { storage, backend, folder, call } = await setUp(t)
	const asked = backend.requests.length
	const file_path = fileIn(folder)
	symlinkSync(fileIn(folder, '.env', 'SECRET'), join(folder, 'link.png'))
	const fieldsOf = async (files) => {
		const { code, fields } = errorOf(
			await call('asset_upload', { file_path, files, ...NEW_ASSET })
		)
		assert.equal(code, 'validation.failed')
		return fields
	}
	assert.match((await fieldsOf([{ as: 'normal' }]))['/files/0'][0], /either file_path or path/)
	const both = [{ file_path: fileIn(folder, 'a.png'), path: 'a.png', as: 'normal' }]
	assert.match((await fieldsOf(both))['/files/0'][0], /either file_path or path/)
	const link = [{ file_path: fileIn(folder, 'a.png') }, { file_path: join(folder, 'link.png') }]
	assert.match((await fieldsOf(link))['/files/1/file_path'][0], /is a link/)
	const twice = [{ file_path, as: 'blend' }]
	assert.match((await fieldsOf(twice))['/files/0/file_path'][0], /already given in this call/)
	const settings = [{ file_path: fileIn(folder, 'settings.json') }]
	const refused = errorOf(
		await call('asset_upload', { file_path, files: settings, ...NEW_ASSET })
	)
	assert.equal(refused.code, 'upload.type_refused')
	assert.equal(backend.requests.length, asked)
	assert.equal(storage.requests.length, 0)
})

test('a refusal at the end keeps what was sent, for a call that is corrected', async (t) => {
	const refusals = [{ code: 'asset.category_not_found' }]
	const { storage, folder, call } = await setUp(t, {
		answers: {
			upload_finish: (input) =>
				refusals.length > 0
					? { error: refusals.shift() }
					: storage.answers.upload_finish(input)
		}
	})
	const upload = { file_path: fileIn(folder), ...NEW_ASSET }
	const wrong = errorOf(await call('asset_upload', { ...upload, category: 'none' }))
	assert.equal(wrong.code, 'asset.category_not_found')
	outputOf(await call('asset_upload', upload))
	assert.equal(storage.requests.length, 3)
	assert.deepEqual(storage.uploads.get('1').finished.target, NEW_ASSET)
	// The storage says it has lost a part: all of them are sent again, to the same upload.
	refusals.push({ code: 'upload.incomplete' })
	assert.match(errorOf(await call('asset_upload', upload)).how_to_fix, /call asset_upload again/)
	outputOf(await call('asset_upload', upload))
	assert.equal(storage.requests.length, 9)
	assert.equal(storage.uploads.size, 2)
	// The server has thrown the upload away: another one is needed.
	refusals.push({ code: 'upload.content_refused' })
	errorOf(await call('asset_upload', upload))
	outputOf(await call('asset_upload', upload))
	assert.equal(storage.uploads.size, 4)
})

test('an import whose answer is lost is not made twice', async (t) => {
	let lost = true
	const { storage, folder, call } = await setUp(t, {
		answers: {
			upload_finish(input) {
				const answer = storage.answers.upload_finish(input)
				if (lost) throw new Error('Lost on the way')
				return answer
			}
		}
	})
	const upload = { file_path: fileIn(folder), ...NEW_ASSET }
	assert.equal(errorOf(await call('asset_upload', upload)).code, 'service.no_answer')
	lost = false
	const error = errorOf(await call('asset_upload', upload))
	assert.equal(error.code, 'upload.not_pending')
	assert.match(error.how_to_fix, /job_list/)
	assert.equal(storage.uploads.size, 1)
})

/** A storage that never answers for the second part, while `isStuck()`. */
function stuckStorage(isStuck) {
	const { promise: asked, resolve } = Promise.withResolvers()
	const disturb = ({ path }) => path === '/uploads/1/2' && isStuck() && (resolve(), true)
	return { asked, disturb }
}

test('an upload that the agent gives up goes on from there at the next call', async (t) => {
	let stuck = true
	const { asked, disturb } = stuckStorage(() => stuck)
	const { storage, folder, client, call } = await setUp(t, { storage: { disturb } })
	const upload = { file_path: fileIn(folder), ...NEW_ASSET }
	const leaving = new AbortController()
	const given = client.callTool(
		{ name: 'asset_upload', arguments: upload },
		{ signal: leaving.signal }
	)
	await asked
	leaving.abort()
	await assert.rejects(given)
	stuck = false
	// The program learns it a moment later: only then is the upload free again.
	await setTimeout(200)
	outputOf(await call('asset_upload', upload))
	assert.equal(storage.uploads.size, 1)
	assert.deepEqual(storage.journal().slice(2), ['PUT /uploads/1/2', 'PUT /uploads/1/3'])
})

test('the program stops when the agent leaves during an upload', async (t) => {
	const { asked, disturb } = stuckStorage(() => true)
	const { backend, folder } = await setUp(t, { storage: { disturb } })
	const call = {
		name: 'asset_upload',
		arguments: { file_path: fileIn(folder), ...NEW_ASSET }
	}
	const end = await leaveDuringCall(t, { env: env(backend.url), manifest, call, asked })
	assert.deepEqual(end, [0, null])
})

test('a storage over its limit stops the upload before any byte is sent', async (t) => {
	const { storage, folder, call } = await setUp(t, {
		failures: {
			upload_start: { code: 'disk_usage.over' },
			asset_get: { code: 'disk_usage.over' }
		}
	})
	const upload = { file_path: fileIn(folder), ...NEW_ASSET }
	const error = errorOf(await call('asset_upload', upload))
	assert.equal(error.code, 'disk_usage.over')
	assert.match(error.how_to_fix, /free space/)
	const download = await call('asset_download', { asset_id: 'a', folder })
	assert.equal(errorOf(download).code, 'disk_usage.over')
	assert.deepEqual(readdirSync(folder), ['well.glb'])
	assert.equal(storage.requests.length, 0)
})

test('a file that cannot be sent is refused before the server is asked anything', async (t) => {
	const { storage, backend, folder, call } = await setUp(t)
	const asked = backend.requests.length
	mkdirSync(join(folder, 'folder.glb'))
	symlinkSync(fileIn(folder, '.env', 'SECRET'), join(folder, 'link.glb'))
	const problemWith = async (file_path) => {
		const { code, fields } = errorOf(await call('asset_upload', { file_path, ...NEW_ASSET }))
		assert.equal(code, 'validation.failed')
		return fields['/file_path'][0]
	}
	assert.match(await problemWith(join(folder, 'nothing.glb')), /leads to no file/)
	assert.match(await problemWith('well.glb'), /absolute/)
	assert.match(await problemWith(join(folder, 'folder.glb')), /not a file/)
	assert.match(await problemWith(join(folder, 'link.glb')), /is a link/)
	assert.match(await problemWith(fileIn(folder, 'empty.glb', '')), /empty/)
	for (const name of ['.env', 'id_rsa', 'settings.json']) {
		const file_path = fileIn(folder, name)
		const error = errorOf(await call('asset_upload', { file_path, ...NEW_ASSET }))
		assert.equal(error.code, 'upload.type_refused')
		assert.match(error.message, /accepted: glb, /)
	}
	// Known by the server at the end only, once everything is sent.
	const { fields } = errorOf(
		await call('asset_upload', { file_path: fileIn(folder), category: '3d' })
	)
	assert.deepEqual(Object.keys(fields), ['/name'])
	const unknown = errorOf(await call('asset_upload', { path: 'a' }))
	assert.deepEqual(Object.keys(unknown.fields), ['/'])
	assert.equal(backend.requests.length, asked)
	assert.equal(storage.requests.length, 0)
})

/** What asset_get answers for these files. */
const details = (files) => () => ({
	asset: { asset_id: 'a', version: 2, name: 'Well', category: '3d' },
	description: null,
	kind: null,
	tags: [],
	versions: [],
	files,
	warnings: []
})

async function setUpDownload(t, filesOf, options) {
	const files = []
	/** Arguments of each call of asset_get. */
	const asked = []
	const set = await setUp(t, {
		...options,
		answers: {
			asset_get(input) {
				asked.push(input)
				const { roles } = input
				const listed = files.filter(({ role }) => !roles || roles.includes(role))
				return { ...details(listed)(), ...options?.answer?.(input, listed) }
			}
		}
	})
	files.push(...filesOf(set.storage))
	const download = (input = {}) =>
		set.call('asset_download', { asset_id: 'a', folder: set.folder, ...input })
	return { ...set, download, files, asked }
}

test('asset_download saves the files, checked, and nothing else', async (t) => {
	const { folder, download } = await setUpDownload(t, (storage) => [
		storage.file('well.glb', 'model'),
		storage.file('Well.glb', 'low', { role: 'lod', sha256: null }),
		storage.file('.a:b.png', 'image', { role: 'preview' }),
		storage.file('source.blend', 'source', { role: 'original', url: null })
	])
	const { asset, files, warnings } = outputOf(await download())
	assert.equal(asset.version, 2)
	assert.deepEqual(
		files.map(({ path, role, sha256: hash, verified }) => [path, role, hash, verified]),
		[
			[join(folder, 'well.glb'), 'main', sha256('model'), true],
			[join(folder, 'Well-lod.glb'), 'lod', sha256('low'), false],
			[join(folder, '_a_b.png'), 'preview', sha256('image'), true]
		]
	)
	assert.equal(readFileSync(join(folder, 'Well-lod.glb'), 'utf8'), 'low')
	assert.deepEqual(readdirSync(folder).sort(), ['Well-lod.glb', '_a_b.png', 'well.glb'])
	assert.equal(warnings[0].code, 'asset.file_not_downloadable')
	assert.match(warnings[0].message, /\(original: source\.blend\)$/)
})

test('asset_download can choose the files by their role', async (t) => {
	const { folder, download, asked } = await setUpDownload(t, (storage) => [
		storage.file('well.glb', 'model'),
		storage.file('well.png', 'image', { role: 'preview' }),
		storage.file('source.blend', 'source', { role: 'original', url: null })
	])
	outputOf(await download({ roles: ['main'] }))
	assert.deepEqual(readdirSync(folder), ['well.glb'])
	// Each address counts as a download: only those of these files are asked for.
	assert.deepEqual(asked, [{ asset_id: 'a', roles: ['main'], download_urls: true }])
	const { fields } = errorOf(await download({ roles: ['lod'] }))
	assert.match(fields['/roles'][0], /has: main, preview, original$/)
	// The roles that exist are read without any address.
	assert.deepEqual(asked.at(-1), { asset_id: 'a' })
	const reserved = errorOf(await download({ roles: ['original'] }))
	assert.equal(reserved.code, 'asset.file_not_downloadable')
})

const advice = (code) => ({ code, message: `Said by the server: ${code}`, how_to_fix: 'Do this.' })

test('asset_download can save the compressed copy of a model, with its own size and fingerprint', async (t) => {
	const { folder, download, asked } = await setUpDownload(t, (storage) => [
		storage.file('well-ktx2.glb', 'light', { sha256: null }),
		storage.file('well.png', 'image', { role: 'preview' })
	])
	const { files, warnings } = outputOf(await download({ textures: 'compressed' }))
	assert.deepEqual(asked, [{ asset_id: 'a', textures: 'compressed', download_urls: true }])
	const [{ path, size_bytes, sha256: hash, verified }] = files
	assert.deepEqual(
		[path, size_bytes, hash, verified],
		[join(folder, 'well-ktx2.glb'), 5, sha256('light'), false]
	)
	assert.equal(files[1].verified, true)
	assert.deepEqual(warnings, [])
})

test('a compressed copy that is not there saves nothing, and says what the server says', async (t) => {
	let state
	const { storage, folder, download } = await setUpDownload(
		t,
		(storage) => [
			storage.file('well.glb', 'model', { url: null }),
			storage.file('well.png', 'image', { role: 'preview' })
		],
		{ answer: () => ({ warnings: [advice(state)] }) }
	)
	for (state of ['asset.compressed_preparing', 'asset.compressed_unavailable'])
		for (const roles of [undefined, ['main']]) {
			const error = errorOf(
				await download({ textures: 'compressed', ...(roles && { roles }) })
			)
			assert.deepEqual(error, advice(state))
		}
	assert.equal(storage.requests.length, 0)
	assert.deepEqual(readdirSync(folder), [])
	// Without its model, nothing is missing.
	outputOf(await download({ textures: 'compressed', roles: ['preview'] }))
	assert.deepEqual(readdirSync(folder), ['well.png'])
})

test('without a compressed copy to make, the normal model is saved, with the advice', async (t) => {
	const code = 'asset.compressed_not_needed'
	const { folder, download } = await setUpDownload(
		t,
		(storage) => [storage.file('well.glb', 'model')],
		{ answer: () => ({ warnings: [advice(code)] }) }
	)
	const { warnings } = outputOf(await download({ textures: 'compressed' }))
	assert.deepEqual(warnings, [advice(code)])
	assert.equal(readFileSync(join(folder, 'well.glb'), 'utf8'), 'model')
})

test('an address that has expired is asked for again, for the files that are left only', async (t) => {
	const expired = ['/files/2', '/files/3']
	const { storage, folder, download, asked } = await setUpDownload(
		t,
		(storage) => [
			storage.file('a.glb', 'first'),
			storage.file('b.glb', 'second', { role: 'lod' }),
			storage.file('c.png', 'third', { role: 'preview' })
		],
		{
			storage: {
				disturb: ({ path }, response) =>
					expired.includes(path) && (response.writeHead(403).end(), true)
			},
			// The second time, the server gives other addresses, here those of the same content stored again.
			answer: (_input, listed) =>
				asked.length > 1 && {
					files: listed.map((file) => ({ ...file, url: renewed.get(file.file_id) }))
				}
		}
	)
	const renewed = new Map([
		['2', storage.file('b.glb', 'second').url],
		['3', storage.file('c.png', 'third').url]
	])
	const { files: saved } = outputOf(await download({ textures: 'normal' }))
	assert.deepEqual(
		saved.map(({ file_id, path }) => [file_id, path]),
		[
			['1', join(folder, 'a.glb')],
			['2', join(folder, 'b.glb')],
			['3', join(folder, 'c.png')]
		]
	)
	assert.equal(readFileSync(join(folder, 'c.png'), 'utf8'), 'third')
	// The version is the one read first: another one may have become the current one since.
	const left = { version: 2, roles: ['lod', 'preview'] }
	assert.deepEqual(asked.slice(1), [
		{ asset_id: 'a', textures: 'normal', ...left, download_urls: true }
	])
})

test('an address refused twice stops there, and leaves the folder as it was', async (t) => {
	const { folder, download, asked, storage } = await setUpDownload(
		t,
		(storage) => [storage.file('a.glb', 'first')],
		{ storage: { disturb: (_request, response) => (response.writeHead(403).end(), true) } }
	)
	const error = errorOf(await download({ asset_id: undefined, community_id: 'c' }))
	assert.equal(error.code, 'transfer.failed')
	assert.match(error.message, /a\.glb: HTTP 403/)
	assert.equal(storage.requests.length, 2)
	// A published version is named by itself, without a number.
	assert.deepEqual(asked[1], { community_id: 'c', roles: ['main'], download_urls: true })
	assert.deepEqual(readdirSync(folder), [])
})

test('a file that is already there is replaced only when asked', async (t) => {
	const { storage, folder, download } = await setUpDownload(t, (storage) => [
		storage.file('new.png', 'image', { role: 'preview' }),
		storage.file('well.glb', 'model')
	])
	const mine = fileIn(folder, 'well.glb', 'mine')
	const error = errorOf(await download())
	assert.equal(error.code, 'file.exists')
	assert.match(error.message, /\(well\.glb\)$/)
	assert.match(error.how_to_fix, /overwrite: true/)
	assert.equal(readFileSync(mine, 'utf8'), 'mine')
	assert.deepEqual(readdirSync(folder), ['well.glb'])
	assert.equal(storage.requests.length, 0)
	outputOf(await download({ overwrite: true }))
	assert.equal(readFileSync(mine, 'utf8'), 'model')
	// A link is not a file to replace, even when asked: what it leads to stays as it is.
	const outside = fileIn(folderFor(t), 'outside.txt', 'outside')
	rmSync(mine)
	symlinkSync(outside, mine)
	assert.match(errorOf(await download({ overwrite: true })).fields['/folder'][0], /not a file/)
	assert.equal(readFileSync(outside, 'utf8'), 'outside')
})

test('a name that leaves the folder is refused, and nothing is downloaded', async (t) => {
	const { storage, folder, download, files } = await setUpDownload(t, () => [])
	const inside = join(folder, 'inside')
	mkdirSync(inside)
	for (const name of ['../evil.glb', '..', join(folder, 'evil.glb'), '..\\evil.glb', '']) {
		files.splice(0, files.length, storage.file(name, 'evil'))
		const error = errorOf(await download({ folder: inside }))
		assert.equal(error.code, 'asset.file_not_downloadable', name)
	}
	assert.equal(storage.requests.length, 0)
	assert.deepEqual(readdirSync(folder), ['inside'])
	assert.deepEqual(readdirSync(inside), [])
})

test('the folder must be there', async (t) => {
	const { folder, download, backend } = await setUpDownload(t, () => [])
	const asked = backend.requests.length
	for (const [wrong, problem] of [
		['assets', /absolute/],
		[join(folder, 'none'), /no folder/],
		[fileIn(folder), /no folder/]
	])
		assert.match(errorOf(await download({ folder: wrong })).fields['/folder'][0], problem)
	assert.equal(backend.requests.length, asked)
})

test(
	'a folder that cannot be written says so, and is not taken for a lost connection',
	// The administrator may write anywhere, and Windows has no such mode.
	{ skip: process.platform === 'win32' || process.getuid() === 0 },
	async (t) => {
		const { folder, storage, download } = await setUpDownload(t, (storage) => [
			storage.file('well.glb', 'model')
		])
		chmodSync(folder, 0o500)
		const error = errorOf(await download())
		assert.equal(error.code, 'file.write_failed')
		assert.match(error.message, /\(EACCES\)$/)
		assert.equal(storage.requests.length, 0)
	}
)

test('a file that does not arrive as announced leaves the folder as it was', async (t) => {
	const cases = {
		'not the announced content': (storage) =>
			storage.file('b.glb', 'good', { sha256: sha256('bad') }),
		'not the announced size': (storage) => storage.file('b.glb', 'too long', { size_bytes: 3 }),
		'HTTP 404': (storage) => {
			const file = storage.file('b.glb', 'lost')
			return { ...file, url: file.url.replace('/files/', '/files/none') }
		}
	}
	for (const [detail, second] of Object.entries(cases)) {
		const { folder, download } = await setUpDownload(t, (storage) => [
			storage.file('a.glb', 'first'),
			second(storage)
		])
		const error = errorOf(await download())
		assert.equal(error.code, 'transfer.failed')
		assert.ok(error.message.endsWith(`(b.glb: ${detail})`), error.message)
		assert.deepEqual(readdirSync(folder), [])
	}
})

test('a download that is cut is tried again', async (t) => {
	const disturb = ({ attempt }, response) => {
		if (attempt > 1) return false
		response.writeHead(200, { 'content-length': '5' }).write('mo', () => response.destroy())
		return true
	}
	const { folder, download } = await setUpDownload(
		t,
		(storage) => [storage.file('well.glb', 'model')],
		{ storage: { disturb } }
	)
	outputOf(await download())
	assert.equal(readFileSync(join(folder, 'well.glb'), 'utf8'), 'model')
})

test('the key goes to the configured server only, and no message holds an address', async (t) => {
	let redirected = false
	const disturb = ({ path }, response) => {
		if (path === '/elsewhere') redirected = true
		if (!redirecting) return false
		response.writeHead(307, { location: '/elsewhere' }).end()
		return true
	}
	let redirecting = false
	const { storage, backend, folder, call, files, download, journal } = await setUpDownload(
		t,
		(storage) => [storage.file('model.glb', 'model')],
		{ storage: { disturb } }
	)
	outputOf(await call('asset_upload', { file_path: fileIn(folder), ...NEW_ASSET }))
	outputOf(await download())
	redirecting = true
	const results = [
		await call('asset_upload', { file_path: fileIn(folder, 'b.glb'), ...NEW_ASSET }),
		await download({ overwrite: true })
	]
	for (const result of results) assert.match(errorOf(result).message, /HTTP 307/)
	assert.equal(redirected, false)
	// The address of a file on the origin of the server itself: still no key.
	const [file] = files
	file.url = backend.url.replace('/mcp', '/file?signature=valid')
	const before = backend.requests.length
	results.push(await download({ overwrite: true }))
	const [, direct] = backend.requests.slice(before)
	for (const { headers } of [...storage.requests, { headers: direct }]) {
		assert.equal(headers.authorization, undefined)
		assert.ok(!JSON.stringify(headers).includes(KEY))
	}
	// Not encrypted, and not on this computer.
	file.url = `http${'://'}files.localhost/?signature=valid`
	results.push(await download({ overwrite: true }))
	assert.match(errorOf(results.at(-1)).message, /address refused/)
	assert.ok(!`${JSON.stringify(results)}${journal()}`.includes('signature'))
	assert.ok(!`${JSON.stringify(results)}${journal()}`.includes(KEY))
})

test('a hosted server without the uploads gives tool.unavailable', async (t) => {
	const tools = manifest.tools.filter(({ name }) => !name.startsWith('upload_'))
	const { folder, call } = await setUp(t, { manifest: { ...manifest, tools } })
	const error = errorOf(await call('asset_upload', { file_path: fileIn(folder), ...NEW_ASSET }))
	assert.equal(error.code, 'tool.unavailable')
})
