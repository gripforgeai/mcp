import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { pinBrowser, unpackedSize } from '#tools/pin-browser.mjs'

/** The end of an archive that lists files of these sizes, after `start` bytes of content. */
function archive(sizes, start = 100) {
	const entries = sizes.map((size, index) => {
		const name = `file-${index}`
		const entry = Buffer.alloc(46 + name.length)
		entry.writeUInt32LE(0x02014b50, 0)
		entry.writeUInt32LE(size, 24)
		entry.writeUInt16LE(name.length, 28)
		entry.write(name, 46)
		return entry
	})
	const end = Buffer.alloc(22)
	end.writeUInt32LE(0x06054b50, 0)
	end.writeUInt16LE(sizes.length, 10)
	end.writeUInt32LE(start, 16)
	return Buffer.concat([Buffer.alloc(start), ...entries, end])
}

const manifest = {
	version: '158.0.8000.1',
	platforms: {
		linux64: { url: 'old', executable: 'a', size: 1, unpacked_size: 1, sha256: 'old' },
		win64: { url: 'old', executable: 'b', size: 1, unpacked_size: 1, sha256: 'old' }
	}
}
const content = archive([1000, 234])
const asked = []
const fetch = async (address) => {
	asked.push(address)
	return address.endsWith('.json')
		? Response.json({ channels: { Stable: { version: '159.0.8000.2' } } })
		: new Response(content)
}

test('each archive is measured, and nothing else changes', async () => {
	const { version, platforms } = await pinBrowser(manifest, { fetch })
	assert.equal(version, '159.0.8000.2')
	assert.deepEqual(platforms.linux64, {
		url: 'https://storage.googleapis.com/chrome-for-testing-public/159.0.8000.2/linux64/chrome-linux64.zip',
		executable: 'a',
		size: content.length,
		unpacked_size: 1234,
		sha256: createHash('sha256').update(content).digest('hex')
	})
	assert.equal(platforms.win64.executable, 'b')
	assert.equal(asked.length, 3)
})

test('a system that is not measured has no fingerprint for the new version', async () => {
	const { platforms } = await pinBrowser(manifest, { fetch, only: 'win64' })
	assert.equal(platforms.linux64.sha256, null)
	assert.match(platforms.win64.sha256, /^[0-9a-f]{64}$/)
	await assert.rejects(pinBrowser(manifest, { fetch, only: 'other' }), /unknown system/)
})

test('a file that is not an archive, or a refusal, stops everything', async () => {
	assert.throws(() => unpackedSize(Buffer.alloc(100), 100), /not a ZIP/)
	const refusal = async () => new Response('', { status: 404 })
	await assert.rejects(pinBrowser(manifest, { fetch: refusal }), /answers 404/)
})
