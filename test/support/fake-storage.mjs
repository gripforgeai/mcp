// What the signed addresses lead to: a storage that really keeps the parts and really gives the files. It
// answers for the hosted tools that give or use these addresses, in place of the examples of the contract.
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'

export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')

const JOB = { id: 'imp_1', kind: 'import', status: 'queued', progress: 0, cost: 0 }

/**
 * @param {import('node:test').TestContext} t stopped at the end of the test
 * @param {object} [options]
 * @param {number} [options.partSize] a file that is larger is sent in parts of this size
 * @param {number} [options.lifetime] of the addresses, in milliseconds
 * @param {(request: object, response: import('node:http').ServerResponse) => boolean | void} [options.disturb]
 * answers in place of the storage when it returns true. It is given `method`, `path`, `body` and `attempt`,
 * which starts at 1 for each address
 */
export async function startFakeStorage(t, { partSize = 8, lifetime = 60_000, disturb } = {}) {
	/** Every request received, in order. */
	const requests = []
	const uploads = new Map()
	const files = new Map()

	const http = createServer(async (incoming, response) => {
		const body = Buffer.concat(await incoming.toArray())
		const { method, headers } = incoming
		const { pathname: path, searchParams } = new URL(incoming.url, 'http://localhost')
		const attempt = 1 + requests.filter((earlier) => earlier.path === path).length
		const request = { method, path, headers, body, attempt }
		requests.push(request)
		if (disturb?.(request, response)) return
		if (searchParams.get('signature') !== 'valid') return response.writeHead(403).end()
		const [, folder, id, number] = path.split('/')
		if (method === 'PUT' && folder === 'uploads') {
			uploads.get(id).parts.set(Number(number), body)
			return response.writeHead(200).end()
		}
		if (method === 'GET' && files.has(id)) return response.writeHead(200).end(files.get(id))
		response.writeHead(404).end()
	})
	http.listen(0, '127.0.0.1')
	await once(http, 'listening')
	t.after(() => {
		http.closeAllConnections()
		http.close()
	})
	const address = (path) => `http://127.0.0.1:${http.address().port}/${path}?signature=valid`

	/** An upload with what it has received, or the error that says why it cannot be used. */
	function stateOf(id) {
		const upload = uploads.get(id)
		if (!upload) return { error: { code: 'upload.not_found' } }
		if (upload.finished) return { error: { code: 'upload.not_pending' } }
		const numbers = [...upload.parts.keys()].sort((a, b) => a - b)
		upload.content = Buffer.concat(numbers.map((number) => upload.parts.get(number)))
		if (numbers.length !== upload.count || upload.content.length !== upload.size)
			return { error: { code: 'upload.incomplete' } }
		return { upload }
	}

	return {
		requests,
		uploads,
		/** Requests by method and path, such as `PUT /uploads/1/2`. */
		journal: () => requests.map(({ method, path }) => `${method} ${path}`),
		/** A file of `asset_get`, that can be downloaded. */
		file(name, content, changes = {}) {
			const id = String(files.size + 1)
			files.set(id, Buffer.from(content))
			return {
				file_id: id,
				name,
				role: 'main',
				content_type: 'application/octet-stream',
				size_bytes: Buffer.byteLength(content),
				sha256: sha256(content),
				url: address(`files/${id}`),
				...changes
			}
		},
		/** For the option `answers` of the fake backend. */
		answers: {
			/** A new upload, or with `upload_id` alone the parts that an upload still misses, with addresses that work. */
			upload_start({ size_bytes: size, upload_id }) {
				const id = upload_id ?? String(uploads.size + 1)
				if (upload_id !== undefined) {
					const refusal = stateOf(upload_id).error
					if (refusal && refusal.code !== 'upload.incomplete') return { error: refusal }
					uploads.get(id).resumed++
				} else {
					const count = Math.ceil(size / partSize)
					uploads.set(id, {
						size,
						count,
						parts: new Map(),
						finished: null,
						resumed: 0,
						analysed: 0
					})
				}
				const upload = uploads.get(id)
				const numbers = Array.from({ length: upload.count }, (_none, index) => index + 1)
				return {
					upload_id: id,
					parts: numbers
						.filter((number) => !upload.parts.has(number))
						.map((number) => ({ number, url: address(`uploads/${id}/${number}`) })),
					part_size_bytes: partSize,
					// Only the first addresses have the lifetime asked for: a test makes them expire, then goes on.
					expires_at: new Date(
						Date.now() + (upload_id === undefined ? lifetime : 60_000)
					).toISOString(),
					warnings: []
				}
			},
			/** Every file must be there, whole. An analysis leaves the uploads as they are. */
			upload_finish({ upload_id, ...target }) {
				const others = (target.files ?? []).flatMap(({ upload_id: other }) => other ?? [])
				const states = [upload_id, ...others].map(stateOf)
				const refused = states.find(({ error }) => error)
				if (refused) return { error: refused.error }
				for (const { upload } of states) {
					if (target.analyze) upload.analysed++
					else upload.finished = { content: upload.content, target }
				}
				return { job: JOB, warnings: [] }
			}
		}
	}
}
