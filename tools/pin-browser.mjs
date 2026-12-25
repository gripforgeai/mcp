// Writes which browser the studio window may download: version, sizes and SHA-256 of each archive. Its maker
// publishes no SHA-256, so every archive is downloaded once, here, by a maintainer, and nothing is kept.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { isMain } from './lib/report.mjs'

const MANIFEST = new URL('../apps/studio-window/browsers.json', import.meta.url)
const INDEX =
	'https://googlechromelabs.github.io/chrome-for-testing/last-known-good-versions-with-downloads.json'
const ARCHIVES = 'https://storage.googleapis.com/chrome-for-testing-public'
/** The list of the files is at the end of an archive. */
const TAIL = 4 * 1024 * 1024

async function get(fetch, address) {
	const response = await fetch(address, { redirect: 'error' })
	if (!response.ok) throw new Error(`${address} answers ${response.status}`)
	return response
}

/** Sum of the sizes written in the central directory of a ZIP archive. */
export function unpackedSize(tail, size) {
	const end = tail.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'))
	if (end < 0) throw new Error('not a ZIP archive')
	let count = tail.readUInt16LE(end + 10)
	let position = tail.readUInt32LE(end + 16) - (size - tail.length)
	let total = 0
	for (; count > 0; count--) {
		if (position < 0 || tail.readUInt32LE(position) !== 0x02014b50)
			throw new Error('the list of the files could not be read')
		total += tail.readUInt32LE(position + 24)
		position += 46
		position += [28, 30, 32].reduce((sum, at) => sum + tail.readUInt16LE(position - 46 + at), 0)
	}
	return total
}

async function measure(fetch, address) {
	const hash = createHash('sha256')
	let [size, tail] = [0, Buffer.alloc(0)]
	for await (const chunk of (await get(fetch, address)).body) {
		hash.update(chunk)
		size += chunk.length
		tail = Buffer.concat([tail, chunk]).subarray(-TAIL)
	}
	return { size, unpacked_size: unpackedSize(tail, size), sha256: hash.digest('hex') }
}

/** The new manifest. `only` limits the work to one system: the others lose their fingerprint. */
export async function pinBrowser(manifest, { fetch = globalThis.fetch, only } = {}) {
	const { version } = (await (await get(fetch, INDEX)).json()).channels.Stable
	if (!/^\d+(?:\.\d+){3}$/.test(version)) throw new Error('unexpected version')
	if (only && !Object.hasOwn(manifest.platforms, only)) throw new Error('unknown system')
	const platforms = {}
	for (const [name, old] of Object.entries(manifest.platforms)) {
		const url = `${ARCHIVES}/${version}/${name}/chrome-${name}.zip`
		const facts = !only || only === name ? await measure(fetch, url) : null
		const isSame = manifest.version === version
		platforms[name] = { ...old, url, ...(facts ?? (isSame ? {} : { sha256: null })) }
	}
	return { ...manifest, version, platforms }
}

if (isMain(import.meta)) {
	const { values } = parseArgs({ options: { only: { type: 'string' } } })
	const manifest = await pinBrowser(JSON.parse(readFileSync(MANIFEST, 'utf8')), values)
	writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`)
	console.log(`Chrome for Testing ${manifest.version}: read the difference before you commit it.`)
}
