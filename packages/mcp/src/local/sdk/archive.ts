// Opening the archive of the SDK, a .tar.gz, into an empty folder. Only files and folders come out of it, and only inside
// that folder: a link, a device, a path that climbs or a file written twice refuses the whole archive.
import { mkdir, open } from 'node:fs/promises'
import { join, posix } from 'node:path'
import { pipeline } from 'node:stream'
import { createGunzip } from 'node:zlib'
import { systemCode } from '../tool.js'
import { readDraft } from './draft.js'

/** Why the archive is refused. A disk that fails is not one of these: its error is thrown as it is. */
export class ArchiveError extends Error {}

export interface ArchiveLimits {
	/** What the archive may take on the disk, in bytes: files and folders. */
	bytes: number
	entries: number
}

export const LARGEST_ENTRIES = 200_000
/** Folders inside each other. */
const DEEPEST = 32

const BLOCK = 512
/** What a file or a folder takes on a disk, at least. */
const UNIT = 4096
/** A name or a list of attributes: longer ones are not names. */
const LONGEST_TEXT = 64 * 1024

/** @param signal stops between two pieces: the folder is then left as it is, for the caller to remove. */
export async function unpack(
	path: string,
	folder: string,
	signal: AbortSignal,
	limits: ArchiveLimits,
	/** Names, at the root, that an archive may not hold. */
	kept: string[] = []
): Promise<void> {
	const plain = createGunzip()
	// A failure of either side is thrown by the reading below.
	pipeline(await readDraft(path, signal), plain, () => {})
	const input = createInput(plain, signal)
	try {
		await readEntries(input, folder, limits, kept)
	} catch (error) {
		// zlib: the archive is cut or damaged.
		if (systemCode(error)?.startsWith('Z_')) throw new ArchiveError('damaged')
		throw error
	} finally {
		plain.destroy()
	}
}

async function readEntries(input: Input, folder: string, limits: ArchiveLimits, kept: string[]) {
	/** Given by the entry before, for the next one: a name that does not fit in a header. */
	let longPath: string | undefined
	let left = limits.bytes
	const spend = (bytes: number) => {
		left -= Math.ceil(bytes / UNIT) * UNIT
		if (left < 0) throw new ArchiveError('too large once opened')
	}
	const made = new Set([''])
	async function makeFolder(path: string) {
		if (made.has(path)) return
		const parts = path.split('/')
		for (let end = 1; end <= parts.length; end++) {
			const part = parts.slice(0, end).join('/')
			if (made.has(part)) continue
			spend(UNIT)
			made.add(part)
		}
		await mkdir(join(folder, path), { recursive: true }).catch(refuseName)
	}
	for (let count = 0; ;) {
		const header = await input.take(BLOCK)
		if (header.every((byte) => byte === 0)) break
		if (++count > limits.entries) throw new ArchiveError('too many files')
		const { type, name, size, mode } = readHeader(header)
		spend(size)
		if (type === 'L' || type === 'x') {
			if (size > LONGEST_TEXT) throw new ArchiveError('a name is too long')
			const text = (await input.take(size)).toString('utf8')
			longPath =
				type === 'L' ? text.replace(/\0+$/, '') : (pathOfAttributes(text) ?? longPath)
			await input.skip(paddingOf(size))
			continue
		}
		const path = safePath(longPath ?? name)
		longPath = undefined
		if (kept.includes(path.split('/', 1)[0]!.toLowerCase()))
			throw new ArchiveError('a name is kept for this program')
		if (type === '5') await makeFolder(path)
		else if (type === '0' || type === '\0') {
			if (path === '') throw new ArchiveError('a file has no name')
			if (path.includes('/')) await makeFolder(posix.dirname(path))
			await writeEntry(input, join(folder, path), size, mode)
		} else if (type !== 'g') throw new ArchiveError('something is neither a file nor a folder')
		await input.skip(type === '0' || type === '\0' ? paddingOf(size) : size + paddingOf(size))
	}
	// To the end: gzip checks the whole content there.
	await input.drain(limits.bytes)
}

async function writeEntry(input: Input, path: string, size: number, mode: number) {
	// `wx`: a file written twice is refused, also under a name that the system takes for the same.
	const file = await open(path, 'wx', mode & 0o111 ? 0o755 : 0o644).catch(refuseName)
	try {
		for await (const chunk of input.pieces(size)) await file.writeFile(chunk)
	} finally {
		await file.close()
	}
}

/** What the name of an entry makes the system refuse: it would be the same the next time, unlike a disk that fails. */
function refuseName(error: unknown): never {
	const code = systemCode(error) ?? ''
	if (['EEXIST', 'ENOTDIR', 'EISDIR'].includes(code))
		throw new ArchiveError('a file is there twice')
	if (['ENAMETOOLONG', 'EINVAL', 'EILSEQ'].includes(code))
		throw new ArchiveError('a path is too long, or not one for this system')
	throw error
}

const paddingOf = (size: number) => (BLOCK - (size % BLOCK)) % BLOCK

function readHeader(header: Buffer) {
	const text = (from: number, length: number) =>
		header
			.subarray(from, from + length)
			.toString('utf8')
			.replace(/\0[^]*$/, '')
	const number = (from: number, length: number) => {
		const digits = text(from, length).trim()
		// Also refuses the binary form, kept for files of more than 8 GB.
		if (!/^[0-7]*$/.test(digits)) throw new ArchiveError('damaged')
		return Number.parseInt(digits || '0', 8)
	}
	const sum = header.reduce(
		(total, byte, index) => total + (index >= 148 && index < 156 ? 32 : byte),
		0
	)
	if (number(148, 8) !== sum) throw new ArchiveError('damaged')
	const isPosix = header.subarray(257, 263).toString('latin1') === 'ustar\0'
	const prefix = isPosix ? text(345, 155) : ''
	const type = header.subarray(156, 157).toString('latin1')
	return {
		type,
		name: prefix ? `${prefix}/${text(0, 100)}` : text(0, 100),
		size: number(124, 12),
		mode: number(100, 8)
	}
}

/** The attribute `path` of an extended header: lines of `<length> <key>=<value>`. */
function pathOfAttributes(text: string): string | undefined {
	const bytes = Buffer.from(text)
	let path: string | undefined
	for (let at = 0; at < bytes.length;) {
		const length = Number.parseInt(bytes.subarray(at, at + 10).toString('latin1'), 10)
		const line = bytes.subarray(at, at + length).toString('utf8')
		const [, key, value] = /^\d+ ([^=]+)=([^]*)\n$/.exec(line) ?? []
		if (!key || value === undefined) throw new ArchiveError('damaged')
		// Another size than the one of the header: two programs would not read the same files.
		if (key === 'size') throw new ArchiveError('damaged')
		if (key === 'path') path = value
		at += length
	}
	return path
}

/** Relative, with `/` only. Empty for the root of the archive. */
function safePath(name: string): string {
	const parts = name.split('/').filter((part, index) => part !== '.' && (part || index === 0))
	const isSafe = parts.every((part) => part !== '' && part !== '..' && !/[\\\p{Cc}]/u.test(part))
	if (!isSafe) throw new ArchiveError('a path leaves the folder')
	if (parts.length > DEEPEST) throw new ArchiveError('a path is too long')
	return parts.join('/')
}

type Input = ReturnType<typeof createInput>

/** Reads exactly what is asked for, whatever the size of the pieces that arrive. */
function createInput(source: AsyncIterable<Buffer>, signal: AbortSignal) {
	const iterator = source[Symbol.asyncIterator]()
	let rest: Buffer = Buffer.alloc(0)

	/** The next piece, of `limit` bytes at most. Null at the end. */
	async function next(limit: number): Promise<Buffer | null> {
		signal.throwIfAborted()
		while (rest.length === 0) {
			const { value, done } = await iterator.next()
			if (done) return null
			rest = value
		}
		const piece = rest.subarray(0, limit)
		rest = rest.subarray(piece.length)
		return piece
	}

	async function* pieces(length: number): AsyncGenerator<Buffer> {
		for (let left = length; left > 0;) {
			const piece = await next(left)
			if (!piece) throw new ArchiveError('cut')
			left -= piece.length
			yield piece
		}
	}

	return {
		pieces,
		async take(length: number): Promise<Buffer> {
			const taken: Buffer[] = []
			for await (const piece of pieces(length)) taken.push(piece)
			return Buffer.concat(taken)
		},
		async skip(length: number) {
			for await (const piece of pieces(length)) void piece
		},
		async drain(limit: number) {
			for (let left = limit; ;) {
				const piece = await next(BLOCK * 1024)
				if (!piece) return
				left -= piece.length
				if (left < 0) throw new ArchiveError('too large')
			}
		}
	}
}
