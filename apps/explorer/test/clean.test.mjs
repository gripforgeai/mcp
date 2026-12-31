// What the frame may read of an answer: not the key, and no address. An address is known by where the contract
// declares it, or by its `http(s)://` start: the frame reads a handle in its place, and the page keeps the address.
import assert from 'node:assert/strict'
import test from 'node:test'
import { addressMaskOf, sheetsOf } from '../build.mjs'
import { createCleaner, ITEMS } from '../src/host/clean.js'
import { fakeBackend } from './root.mjs'

const KEY = ['clean', 'test', 'key', '5e7a9c1b3d'].join('-')
const TOKEN = ['one', 'time', 'token', '6f8a0c2e4b'].join('-')

/** A cleaner, and the addresses it kept: what the page holds, by handle. */
function cleanerOf(key = KEY) {
	/** @type {Map<string, string>} */
	const kept = new Map()
	const cleaner = createCleaner({
		key,
		handle(address) {
			if (!kept.has(address)) kept.set(address, `link:${kept.size + 1}`)
			return kept.get(address)
		}
	})
	return { ...cleaner, kept }
}

/** Forms of an address no rule on texts could list: with a scheme or not, relative, cut, with a token anywhere. */
const FORMS = [
	`https://media.gripforge.ai/a1/model.glb?X-Signature=${TOKEN}&expires=1798400000`,
	`http://media.gripforge.ai/t/${TOKEN}/model.glb`,
	`/api/download/a1?token=${TOKEN}`,
	`//cdn.example/f.glb?sig=${TOKEN}`,
	`cdn.example/f.glb?sig=${TOKEN}`,
	`download?sig=${TOKEN}`,
	`callback#access_token=${TOKEN}`,
	`#access_token=${TOKEN}`,
	`/files/a1.glb;sig=${TOKEN}`,
	`/t/${TOKEN}/a1.glb`,
	`${TOKEN}.glb`,
	`\\/api\\/download\\/a1?token=${TOKEN}`,
	`data:text/plain,${TOKEN}`,
	`a1 ${TOKEN}\nb2`,
	TOKEN
]

test('a field the contract declares as an address reaches the frame as a handle, whatever it holds', () => {
	const mask = { files: { [ITEMS]: { url: true } }, asset: { studio_url: true } }
	for (const address of FORMS) {
		const { message, kept } = cleanerOf()
		const answer = message(
			{
				files: [{ url: address, name: 'model.glb' }, { url: null }],
				asset: { studio_url: address }
			},
			mask
		)
		assert.deepEqual(
			answer,
			{
				files: [{ url: 'link:1', name: 'model.glb' }, { url: null }],
				asset: { studio_url: 'link:1' }
			},
			address
		)
		// The page keeps the address as the server wrote it, under the handle the frame read.
		assert.deepEqual([...kept], [[address, 'link:1']])
	}
	// A declared address that is not a text is out of the contract: every text in it is a handle too.
	const { message } = cleanerOf()
	assert.deepEqual(message({ asset: { studio_url: { href: `/x?t=${TOKEN}`, n: 1 } } }, mask), {
		asset: { studio_url: { href: 'link:1', n: 1 } }
	})
})

test('the same field is found in a text of the answer that is JSON, and written again', () => {
	const address = `/api/download/a1?token=${TOKEN}`
	const mask = { text: { files: { [ITEMS]: { url: true } } } }
	const { message } = cleanerOf()
	const answer = message({ text: JSON.stringify({ files: [{ url: address }] }, null, 2) }, mask)
	assert.deepEqual(JSON.parse(answer.text), { files: [{ url: 'link:1' }] })
	assert.match(answer.text, /\n {2}"files"/)
	// A name written twice hides nothing: the text is read, then written again.
	const twice = `{"files":[{"url":"/x?token=${TOKEN}","url":"/y"}]}`
	assert.equal(cleanerOf().message({ text: twice }, mask).text, '{"files":[{"url":"link:1"}]}')
})

test('anywhere else, an address that starts with http(s):// is replaced whole by a handle', () => {
	const address = `https://media.gripforge.ai/a1/model.glb?X-Signature=${TOKEN}&expires=1798400000#part`
	const { message, text, kept } = cleanerOf()
	const answer = message({
		note: `Download at ${address}.`,
		list: [
			`(see ${address})`,
			'HTTP://192.0.2.1/x',
			`http:\\/\\/escaped.example\\/x?t=${TOKEN}`
		],
		[address]: 1,
		inner: JSON.stringify({ deep: JSON.stringify({ deeper: address }) })
	})
	assert.deepEqual(answer, {
		note: 'Download at link:1.',
		list: ['(see link:1)', 'link:2', 'link:3'],
		'link:1': 1,
		inner: '{"deep":"{\\"deeper\\":\\"link:1\\"}"}'
	})
	assert.equal(kept.get(address), 'link:1')
	assert.equal(text(`401 at ${address}, then ${address}`), '401 at link:1, then link:1')
	// A text without such an address is not touched: no shape is guessed.
	for (const plain of ['/studios/3d/a1/mesh/', 'a/b?c=d', 'see https: //x', 'data:text/plain,x'])
		assert.equal(text(plain), plain)
})

test('whatever the server writes, no http(s) address and no declared address reaches the frame', () => {
	const mask = { result: { structuredContent: { url: true, files: { [ITEMS]: { url: true } } } } }
	const wrap = [
		(address) => address,
		(address) => `Get it at ${address}.`,
		(address) => `<a href="${address}">x</a>`,
		(address) => JSON.stringify({ a: [address] }),
		(address) => `{"broken": "${address}`
	]
	for (const address of FORMS)
		for (const [index, around] of wrap.entries()) {
			const { message } = cleanerOf()
			const answer = message(
				{
					result: {
						structuredContent: {
							url: address,
							files: [{ url: address }],
							note: around(address)
						},
						content: [{ type: 'text', text: around(address) }],
						[around(address)]: 1
					}
				},
				mask
			)
			const written = JSON.stringify(answer)
			assert.doesNotMatch(written, /https?:[\\/]{2}/i, `${address} (${index})`)
			assert.match(answer.result.structuredContent.url, /^link:\d+$/)
			assert.match(answer.result.structuredContent.files[0].url, /^link:\d+$/)
			assert.ok(!written.includes(KEY))
		}
})

test('the contract says where the result of a tool holds an address', async () => {
	const { readManifest } = await fakeBackend()
	const manifest = readManifest()
	const sheets = sheetsOf(manifest)
	assert.equal(sheets.studio_open.addresses.url, true)
	assert.equal(sheets.asset_search.addresses.assets[ITEMS].thumbnail_url, true)
	assert.equal(sheets.asset_search.addresses.assets[ITEMS].studio_url, true)
	// The error of the contract may give a page: declared for every tool.
	for (const [name, sheet] of Object.entries(sheets))
		assert.equal(sheet.addresses.error.url, true, name)
	// Every text of a result whose name says "url" is declared, and nothing else is: a date is not an address.
	const named = new Set()
	const leaves = new Set()
	const visit = (schema) => {
		if (Array.isArray(schema)) return schema.forEach(visit)
		if (!schema || typeof schema !== 'object') return
		for (const [name, property] of Object.entries(schema.properties ?? {}))
			if (/url|uri|href|link/i.test(name) && [property.type].flat().includes('string'))
				named.add(name)
		Object.values(schema).forEach(visit)
	}
	const collect = (mask) => {
		for (const [name, inner] of Object.entries(mask ?? {}))
			if (inner === true) leaves.add(name)
			else collect(inner)
	}
	for (const tool of manifest.tools) {
		visit(tool.output)
		collect(addressMaskOf(tool.output))
		assert.ok(!JSON.stringify(tool.output ?? {}).includes(`"${ITEMS}"`), tool.name)
	}
	assert.ok(leaves.size >= 3, [...leaves].join())
	assert.deepEqual(
		[...named].filter((name) => !leaves.has(name)),
		['url_expires_at']
	)
	// A format says it too, and `anyOf` is read through.
	assert.deepEqual(
		addressMaskOf({
			properties: {
				page: { type: ['string', 'null'], format: 'uri' },
				when: { type: 'string', format: 'date-time' },
				job: {
					anyOf: [{ type: 'null' }, { properties: { studio_url: { type: 'string' } } }]
				},
				url: { type: 'object', properties: { n: { type: 'number' } } }
			}
		}),
		{ page: true, job: { studio_url: true } }
	)
	assert.equal(addressMaskOf(undefined), null)
})

test('the key is taken out after the answer is read: an escape does not hide it', () => {
	const escaped = [...KEY]
		.map((letter) => `\\u${letter.charCodeAt(0).toString(16).padStart(4, '0')}`)
		.join('')
	const body = `{"echo":"Bearer ${escaped}","inner":${JSON.stringify(`{"again":"${escaped}"}`)},"${escaped}":1}`
	assert.ok(!body.includes(KEY))
	const parsed = JSON.parse(body)
	assert.equal(parsed.echo, `Bearer ${KEY}`)
	const cleaned = createCleaner({ key: KEY }).message(parsed)
	assert.ok(!JSON.stringify(cleaned).includes(KEY))
	assert.deepEqual(cleaned, { echo: 'Bearer hidden', inner: '{"again":"hidden"}', hidden: 1 })
	// Written for an address too.
	const odd = 'a key/with signs+1'
	assert.equal(createCleaner({ key: odd }).text(`k=${encodeURIComponent(odd)}`), 'k=hidden')
})

test('the key written with escapes in a text that is not JSON does not come through', () => {
	const escaped = [...KEY]
		.map((letter) => `\\u${letter.charCodeAt(0).toString(16).padStart(4, '0')}`)
		.join('')
	const nest = (value, times) => (times ? JSON.stringify({ t: nest(value, times - 1) }) : value)
	/** What a frame could do with what it reads: read every text as JSON again, whole or from its first bracket. */
	const holdsKey = (value) => {
		if (typeof value === 'string') {
			if (value.includes(KEY)) return true
			for (const text of [value, /[[{"].*[\]}"]/s.exec(value)?.[0]]) {
				if (!text) continue
				try {
					const parsed = JSON.parse(text)
					if (parsed !== value && holdsKey(parsed)) return true
				} catch {
					// Not JSON.
				}
			}
			return false
		}
		if (value && typeof value === 'object')
			return Object.entries(value).some(([name, item]) => holdsKey(name) || holdsKey(item))
		return false
	}
	assert.ok(holdsKey(`echo: {"k":"${escaped}"}`), 'the test reads an escaped key')
	const cleaner = createCleaner({ key: KEY })
	for (const text of [
		`Bearer ${escaped} refused`,
		`"${escaped}"`,
		`{"k":"${escaped}"`,
		`echo: {"k":"${escaped}"}`,
		...[6, 7, 9].map((times) => nest(`{"k":"${escaped}"}`, times))
	]) {
		assert.ok(!holdsKey(cleaner.text(text)), text.slice(0, 60))
		assert.ok(!holdsKey(cleaner.message({ result: { text } })), text.slice(0, 60))
	}
	// A text with a backslash and no key stays as it is.
	assert.equal(cleaner.text('an \\u0041 and a \\n are kept'), 'an \\u0041 and a \\n are kept')
})

test('the server of a game: reading it is played, acting on it is not, and the link to a backup stays in the page', async () => {
	const { readManifest } = await fakeBackend()
	const sheets = sheetsOf(readManifest())
	assert.equal(sheets.game_list.play, 'read')
	assert.equal(sheets.game_save.play, null)
	assert.ok(sheets.game_list.examples.some(({ args }) => args.server === 'backups'))
	for (const url of FORMS) {
		const { message, kept } = cleanerOf()
		const shown = message(
			{ games: [], server: { url, expiresAt: '2026-12-30T19:45:00Z' } },
			sheets.game_list.addresses
		)
		assert.doesNotMatch(JSON.stringify(shown), new RegExp(TOKEN), url)
		assert.ok(kept.has(url))
	}
})
