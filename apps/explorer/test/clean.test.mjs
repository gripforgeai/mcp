// What the frame may read of an answer: no key, and no secret part of an address, whatever form the server gave them.
import assert from 'node:assert/strict'
import test from 'node:test'
import { addressParamsOf } from '../build.mjs'
import { createCleaner, maskAddress } from '../src/host/clean.js'
import { fakeBackend } from './root.mjs'

const KNOWN = new Set(['tab', 'save', 'version'])
const KEY = ['clean', 'test', 'key', '5e7a9c1b3d'].join('-')
const TOKEN = ['one', 'time', 'token', '6f8a0c2e4b'].join('-')

test('an address keeps its query only when the contract documents every parameter of it', () => {
	const kept = 'https://embed.gripforge.ai/embed/studio/a1/?tab=texture&save=1'
	assert.equal(maskAddress(kept, KNOWN), kept)
	assert.equal(
		maskAddress('https://gripforge.ai/studios/3d/a1/mesh/', KNOWN),
		'https://gripforge.ai/studios/3d/a1/mesh/'
	)
	// One parameter nobody documents is a doubt: a token, a signature, an expiry. The whole query goes.
	for (const doubt of ['token', 'jwt', 't', 'access', 'sig', 'X-Amz-Signature', 'expires', 'k'])
		assert.equal(
			maskAddress(
				`https://embed.gripforge.ai/embed/studio/a1/?tab=texture&${doubt}=${TOKEN}`,
				KNOWN
			),
			'https://embed.gripforge.ai/embed/studio/a1/?hidden',
			doubt
		)
	assert.equal(
		maskAddress('https://gripforge.ai/x?tab=mesh#frag-ment', KNOWN),
		'https://gripforge.ai/x?tab=mesh#hidden'
	)
	assert.equal(
		maskAddress(['https:', '', `visitor:${TOKEN}@`].join('/') + 'gripforge.ai/x', KNOWN),
		['https:', '', 'hidden@'].join('/') + 'gripforge.ai/x'
	)
	assert.equal(maskAddress('https://', KNOWN), 'hidden')
})

test('a token written in the path of an address is hidden too', () => {
	const signed = ['eyJhbGciOiJIUzI1NiJ9', 'eyJzdWIiOiJhMSJ9', 'c2lnbmF0dXJl'].join('.')
	assert.equal(
		maskAddress(`https://media.gripforge.ai/files/${signed}/model.glb`, KNOWN),
		'https://media.gripforge.ai/files/hidden/model.glb'
	)
	assert.equal(
		maskAddress(`https://media.gripforge.ai/s/${'a1B2'.repeat(12)}/model.glb`, KNOWN),
		'https://media.gripforge.ai/s/hidden/model.glb'
	)
	// The id of an asset is not a token.
	const id = '3f2b8c1e-4d5a-4f6b-8c7d-9e0f1a2b3c4d'
	assert.equal(
		maskAddress(`https://gripforge.ai/studios/3d/${id}/mesh/`, KNOWN),
		`https://gripforge.ai/studios/3d/${id}/mesh/`
	)
})

test('every address of an answer is cleaned, wherever it is written', () => {
	const address = `https://media.gripforge.ai/a1/model.glb?X-Signature=${TOKEN}&expires=1798400000`
	const cleaner = createCleaner({ key: KEY, params: KNOWN })
	const answer = cleaner.message({
		jsonrpc: '2.0',
		id: 3,
		result: {
			structuredContent: {
				asset: { files: [{ url: address, note: `Download at ${address}.` }] }
			},
			content: [
				{
					type: 'text',
					text: JSON.stringify({ asset: { files: [{ url: address }] } }, null, 2)
				}
			],
			signature: TOKEN
		}
	})
	const written = JSON.stringify(answer)
	assert.ok(!written.includes(TOKEN))
	assert.ok(!written.includes('1798400000'))
	assert.equal(
		answer.result.structuredContent.asset.files[0].url,
		'https://media.gripforge.ai/a1/model.glb?hidden'
	)
	assert.equal(
		answer.result.structuredContent.asset.files[0].note,
		'Download at https://media.gripforge.ai/a1/model.glb?hidden.'
	)
	// The text of the answer is JSON too: it is read, cleaned, and written again with its indent.
	assert.deepEqual(JSON.parse(answer.result.content[0].text), {
		asset: { files: [{ url: 'https://media.gripforge.ai/a1/model.glb?hidden' }] }
	})
	assert.match(answer.result.content[0].text, /\n {2}"asset"/)
	// What an address hid is hidden where the answer repeats it alone.
	assert.equal(answer.result.signature, 'hidden')
	assert.equal(answer.id, 3)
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
})

test('a text that is JSON is written again: a name written twice hides nothing', () => {
	const text = `{"url":"https://gripforge.ai/x?token=${TOKEN}","url":"https://gripforge.ai/y"}`
	const cleaned = createCleaner({ params: KNOWN }).message({ result: { content: [{ text }] } })
	assert.equal(cleaned.result.content[0].text, '{"url":"https://gripforge.ai/y"}')
	// A plain text, and an address with escaped slashes: read as an address, or not kept at all.
	const plain = createCleaner({ key: KEY, params: KNOWN }).text(
		`401 for ${KEY} at https:\\/\\/gripforge.ai\\/x?token=${TOKEN}`
	)
	assert.ok(!plain.includes(KEY) && !plain.includes(TOKEN), plain)
})

test('the parameters the frame may read are the ones the contract documents', async () => {
	const { readManifest } = await fakeBackend()
	const params = addressParamsOf(readManifest())
	for (const name of ['tab', 'onglet', 'save', 'close', 'version'])
		assert.ok(params.includes(name), name)
	for (const name of ['token', 'key', 'sig', 'signature', 'jwt', 'session', 'code'])
		assert.ok(!params.includes(name), `${name} is not a parameter to show`)
	assert.deepEqual(addressParamsOf({}), [])
})

test('an address without a scheme is cleaned as any other: relative, without a protocol, without slashes', () => {
	const cleaner = () => createCleaner({ key: KEY, params: KNOWN })
	for (const [written, shown] of [
		[`/api/download/a1?token=${TOKEN}`, '/api/download/a1?hidden'],
		[`//cdn.example/f.glb?sig=${TOKEN}`, '//cdn.example/f.glb?hidden'],
		[`cdn.example/f.glb?sig=${TOKEN}`, 'cdn.example/f.glb?hidden'],
		[`download?sig=${TOKEN}&expires=1798400000`, 'download?hidden'],
		[`\\/api\\/download\\/a1?token=${TOKEN}`, '\\/api\\/download\\/a1?hidden'],
		[`/files/a1.glb;sig=${TOKEN}`, '/files/a1.glb;hidden'],
		[`/files/${'a1B2'.repeat(12)}/a1.glb`, '/files/hidden/a1.glb'],
		// What the contract documents is still read.
		['/embed/studio/a1/?tab=texture&save=1', '/embed/studio/a1/?tab=texture&save=1'],
		['/studios/3d/a1/mesh/', '/studios/3d/a1/mesh/']
	]) {
		assert.equal(cleaner().text(written), shown, written)
		assert.equal(cleaner().text(`Get it at ${written}.`), `Get it at ${shown}.`, written)
		const answer = cleaner().message({ result: { files: [{ url: written }] } })
		assert.equal(answer.result.files[0].url, shown, written)
		assert.ok(!JSON.stringify(answer).includes(TOKEN), written)
	}
})

test('an address written as the name of a property is cleaned too', () => {
	const address = `https://media.gripforge.ai/a1/model.glb?sig=${TOKEN}`
	const cleaned = createCleaner({ params: KNOWN }).message({
		[address]: 1,
		[`/api/download/a1?token=${TOKEN}`]: 2
	})
	assert.deepEqual(cleaned, {
		'https://media.gripforge.ai/a1/model.glb?hidden': 1,
		'/api/download/a1?hidden': 2
	})
})

test('a documented parameter does not carry an address with a secret, nor a token', () => {
	const inner = encodeURIComponent(`https://media.gripforge.ai/a1/model.glb?sig=${TOKEN}`)
	assert.equal(
		maskAddress(`https://gripforge.ai/open/?tab=${inner}`, KNOWN),
		'https://gripforge.ai/open/?hidden'
	)
	assert.equal(
		maskAddress(`https://gripforge.ai/open/?tab=${'a1B2'.repeat(12)}`, KNOWN),
		'https://gripforge.ai/open/?hidden'
	)
	// An address without a secret in such a parameter is read.
	const plain = `https://gripforge.ai/open/?tab=${encodeURIComponent('/studios/3d/a1/')}`
	assert.equal(maskAddress(plain, KNOWN), plain)
})

test('a token cut by a sign an address does not hold leaves no end to read', () => {
	const [start, end] = [TOKEN.slice(0, 9), TOKEN.slice(9)]
	for (const cut of ["'", '{', '}', '|', '^'])
		assert.equal(
			createCleaner({ params: KNOWN }).text(
				`See https://media.gripforge.ai/a1/model.glb?sig=${start}${cut}${end} now`
			),
			'See https://media.gripforge.ai/a1/model.glb?hidden now',
			cut
		)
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
	const cleaner = createCleaner({ key: KEY, params: KNOWN })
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
