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
			upload_start({ size_bytes: size }) {
				const id = String(uploads.size + 1)
				const count = Math.ceil(size / partSize)
				uploads.set(id, { size, count, parts: new Map(), finished: null })
				return {
					upload_id: id,
					parts: Array.from({ length: count }, (_none, index) => ({
						number: index + 1,
						url: address(`uploads/${id}/${index + 1}`)
					})),
					part_size_bytes: partSize,
					expires_at: new Date(Date.now() + lifetime).toISOString(),
					warnings: []
				}
			},
			upload_finish({ upload_id, ...target }) {
				const upload = uploads.get(upload_id)
				if (!upload) return { error: { code: 'upload.not_found' } }
				if (upload.finished) return { error: { code: 'upload.not_pending' } }
				const numbers = [...upload.parts.keys()].sort((a, b) => a - b)
				const content = Buffer.concat(numbers.map((number) => upload.parts.get(number)))
				if (numbers.length !== upload.count || content.length !== upload.size)
					return { error: { code: 'upload.incomplete' } }
				upload.finished = { content, target }
				return { job: JOB, warnings: [] }
			}
		}
	}
}
