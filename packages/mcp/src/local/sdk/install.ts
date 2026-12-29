// Installing a version: received next to its place, checked, opened, then put in one step. A program that stops in the
// middle leaves nothing that looks installed, and what was received is used again.
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, open, rm, stat, statfs } from 'node:fs/promises'
import { join } from 'node:path'
import type { HttpClient } from '@gripforgeai/mcp-core'
import { LocalFailure, systemCode } from '../tool.js'
import { retried, TransferError, type TransferLimits } from '../transfer.js'
import { ArchiveError, unpack } from './archive.js'
import type { Archive } from './channel.js'
import type { Store } from './store.js'

/** Room needed, in times the size of the archive: the archive, what it holds, and some margin. */
const ROOM = 4
/** Without a byte for this long, in milliseconds, a connection is given up. */
const SILENCE = 30_000

export interface Installation {
	archive: Archive
	/** Bytes received so far, also by another program. */
	received(): Promise<number>
	done: Promise<void>
	cancel(): void
}

export interface InstallerOptions {
	http: HttpClient
	store: Store
	limits: TransferLimits
	/** Bytes that this user can still write in a folder. */
	roomIn?: (folder: string) => Promise<number>
}

export type Installer = ReturnType<typeof createInstaller>

export function createInstaller({ http, store, limits, roomIn = freeBytes }: InstallerOptions) {
	const running = new Map<string, Installation>()

	/** The installation of this version that is running, or a new one. Its failure waits for whoever asks. */
	function start(archive: Archive): Installation {
		const known = running.get(archive.id)
		if (known) return known
		const control = new AbortController()
		const draft = store.draftOf(archive.id)
		const done = install(archive, control.signal).catch((error: unknown) => {
			if (error instanceof LocalFailure || control.signal.aborted) throw error
			throw new LocalFailure({ code: 'file.write_failed', detail: systemCode(error) })
		})
		done.catch(() => {})
		const installation = {
			archive,
			received: () => sizeOf(draft),
			done,
			cancel: () => control.abort()
		}
		running.set(archive.id, installation)
		return installation
	}

	async function install(archive: Archive, signal: AbortSignal) {
		await store.prepare()
		await store.withLock(archive.id, signal, async () => {
			// Another program has just done it.
			if (await store.read(archive.id)) return
			const draft = store.draftOf(archive.id)
			await assertRoom(archive, draft)
			await retried(() => receive(archive, draft, signal), 'SDK', limits, signal)
			await openArchive(archive, draft, signal)
		})
	}

	async function assertRoom({ size }: Archive, draft: string) {
		const needed = size * ROOM - (await sizeOf(draft))
		const free = await roomIn(store.folder)
		if (free < needed)
			throw new LocalFailure({
				code: 'sdk.disk_space',
				detail: `${inMegabytes(needed)} needed, ${inMegabytes(free)} free in ${store.folder}`
			})
	}

	/** Goes on after what is already there. The whole file is checked at the end, whoever wrote its beginning. */
	async function receive({ address, size, sha256 }: Archive, draft: string, signal: AbortSignal) {
		let start = await sizeOf(draft)
		if (start > size) start = 0
		if (start < size) await download(address, draft, start, size, signal)
		if ((await sizeOf(draft)) !== size) throw new TransferError('not the announced size', true)
		if ((await digestOf(draft, signal)) === sha256) return
		await rm(draft, { force: true })
		// The beginning may come from an earlier download, of something else: once more, from nothing.
		if (start > 0) throw new TransferError('another SHA-256', true)
		throw new LocalFailure({ code: 'sdk.archive_refused', detail: 'another SHA-256' })
	}

	async function download(
		address: URL,
		draft: string,
		start: number,
		size: number,
		signal: AbortSignal
	) {
		const silence = new AbortController()
		const timer = setTimeout(() => silence.abort(), SILENCE)
		const init = {
			signal: AbortSignal.any([signal, silence.signal]),
			// As it is stored: a gzip archive must not be opened on the way.
			headers: {
				'accept-encoding': 'identity',
				...(start > 0 && { range: `bytes=${start}-` })
			}
		}
		try {
			const response = await http.fetchPublic(address, init)
			const { status } = response
			if (!response.ok) {
				await response.body?.cancel()
				// The storage does not go on from there: the next attempt starts again.
				if (status === 416) await rm(draft, { force: true })
				const mayPass = status >= 500 || [408, 416, 425, 429].includes(status)
				throw new TransferError(`HTTP ${status}`, mayPass, status)
			}
			const goesOn =
				status === 206 &&
				response.headers.get('content-range')?.startsWith(`bytes ${start}-`) === true
			if (status === 206 && !goesOn) {
				await response.body?.cancel()
				await rm(draft, { force: true })
				throw new TransferError('another part than the one asked for', true)
			}
			const file = await open(draft, goesOn ? 'a' : 'w').catch(refuseWriting)
			try {
				let total = goesOn ? start : 0
				for await (const chunk of response.body ?? []) {
					timer.refresh()
					total += chunk.length
					if (total > size) {
						await file.truncate(0)
						throw new TransferError('not the announced size', true)
					}
					await file.writeFile(chunk).catch(refuseWriting)
				}
			} finally {
				await file.close()
			}
		} finally {
			clearTimeout(timer)
		}
	}

	async function openArchive({ id, version, size }: Archive, draft: string, signal: AbortSignal) {
		const opened = store.openedOf(id)
		// Left by a program that was stopped.
		await rm(opened, { recursive: true, force: true })
		await mkdir(opened)
		try {
			await unpack(draft, opened, signal)
			for (const name of ['bin/sdk', 'sdk.json'])
				if (!(await isFile(join(opened, name)))) throw new ArchiveError(`without ${name}`)
			await store.settle(opened, { id, kind: version.kind, tag: version.tag, size })
			await rm(draft, { force: true })
		} catch (error) {
			await rm(opened, { recursive: true, force: true }).catch(() => {})
			if (!(error instanceof ArchiveError)) throw error
			await rm(draft, { force: true })
			throw new LocalFailure({ code: 'sdk.archive_refused', detail: error.message })
		}
	}

	return {
		start,
		/** Its end has been read: the next call starts another one if it is needed. */
		forget: (id: string) => running.delete(id),
		close() {
			for (const { cancel } of running.values()) cancel()
		}
	}
}

/** A disk that is full must not be taken for a connection to try again. */
function refuseWriting(error: unknown): never {
	throw new LocalFailure({ code: 'file.write_failed', detail: systemCode(error) })
}

async function digestOf(path: string, signal: AbortSignal): Promise<string> {
	const hash = createHash('sha256')
	for await (const chunk of createReadStream(path, { signal })) hash.update(chunk)
	return hash.digest('hex')
}

async function freeBytes(folder: string): Promise<number> {
	const { bavail, bsize } = await statfs(folder)
	return bavail * bsize
}

const sizeOf = (path: string) =>
	stat(path).then(
		({ size }) => size,
		() => 0
	)
const isFile = (path: string) =>
	stat(path).then(
		(entry) => entry.isFile(),
		() => false
	)
const inMegabytes = (bytes: number) => `${Math.ceil(bytes / 1e6)} MB`
