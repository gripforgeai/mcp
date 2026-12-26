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
