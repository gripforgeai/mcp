// The folder that receives files. Their names come from someone else: nothing leaves this folder, and nothing
// is replaced without being asked.
import { createHash } from 'node:crypto'
import { lstat, mkdtemp, open, realpath, rename, rm, stat } from 'node:fs/promises'
import { isAbsolute, join, parse } from 'node:path'
import { LocalFailure, systemCode, wrongArgument } from './tool.js'
import { TransferError } from './transfer.js'

const LONGEST_NAME = 200
/** Names that Windows gives to devices, whatever their extension. */
const DEVICE = /^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i

/**
 * The name under which a file is saved. Null when it is a path. A character that a system refuses becomes `_`, and
 * so does a leading dot: hidden files hold settings that programs read by themselves.
 */
export function safeName(name: string): string | null {
	if (/[/\\]/.test(name) || /^\.*$/.test(name)) return null
	const plain = name
		.replace(/[\p{Cc}<>:"|?*]/gu, '_')
		.replace(/^\./, '_')
		.replace(/[. ]$/, '_')
	const { name: stem, ext } = parse(DEVICE.test(plain) ? `_${plain}` : plain)
	return `${stem.slice(0, LONGEST_NAME - ext.length)}${ext}`.slice(0, LONGEST_NAME)
}

/** One name per file, compared as a system that ignores case does. The role tells apart those that are the same. */
export function distinctNames(files: { name: string; role: string }[]): string[] {
	const taken = new Set<string>()
	return files.map(({ name, role }) => {
		const { name: stem, ext } = parse(name)
		const suffix = role.replace(/[^\w-]/g, '_')
		let candidate = name
		for (let i = 1; taken.has(folded(candidate)); i++)
			candidate = `${stem}-${suffix}${i > 1 ? `-${i}` : ''}${ext}`
		taken.add(folded(candidate))
		return candidate
	})
}

const folded = (name: string) => name.normalize('NFC').toLowerCase()

/** The real path of an existing folder. */
export async function openFolder(path: string): Promise<string> {
	if (!isAbsolute(path)) throw wrongArgument('folder', 'must be an absolute path')
	try {
		const folder = await realpath(path)
		if ((await stat(folder)).isDirectory()) return folder
	} catch (error) {
		const code = systemCode(error)
		if (code !== 'ENOENT' && code !== 'ENOTDIR')
			throw wrongArgument('folder', `cannot be read (${code ?? 'unknown reason'})`)
	}
	throw wrongArgument('folder', 'leads to no folder: create it first')
}

/** Looked at before anything is downloaded. */
export async function assertFree(folder: string, names: string[], overwrite: boolean) {
	const present: string[] = []
	for (const name of names) {
		const entry = await lstat(join(folder, name)).catch(() => null)
		if (!entry) continue
		// Replacing a link or a folder is never what "the files of the same name" means.
		if (!entry.isFile()) throw wrongArgument('folder', `holds "${name}", which is not a file`)
		present.push(name)
	}
	if (present.length > 0 && !overwrite) throw alreadyThere(present)
}

const alreadyThere = (names: string[]) =>
	new LocalFailure({
		code: 'file.exists',
		detail: [...names.slice(0, 5), ...(names.length > 5 ? ['…'] : [])].join(', ')
	})

/** Gives a folder of its own inside `folder`, removed at the end: a file only shows once it is complete. */
export async function withDrafts<T>(
	folder: string,
	use: (drafts: string) => Promise<T>
): Promise<T> {
	const drafts = await writing(mkdtemp(join(folder, '.gripforge-')))
	try {
		return await use(drafts)
	} finally {
		await rm(drafts, { recursive: true, force: true }).catch(() => {})
	}
}

/** Writes what arrives, and refuses it unless it is exactly what was announced. @returns its fingerprint */
export async function writeDraft(
	path: string,
	body: AsyncIterable<Uint8Array> | null,
	expected: { size_bytes: number; sha256: string | null }
): Promise<string> {
	const file = await writing(open(path, 'w'))
	try {
		const hash = createHash('sha256')
		let size = 0
		for await (const chunk of body ?? []) {
			size += chunk.length
			if (size > expected.size_bytes) break
			hash.update(chunk)
			await writing(file.writeFile(chunk))
		}
		if (size !== expected.size_bytes) throw new TransferError('not the announced size', true)
		const sha256 = hash.digest('hex')
		if (expected.sha256 && expected.sha256.toLowerCase() !== sha256)
			throw new TransferError('not the announced content', true)
		return sha256
	} finally {
		await file.close()
	}
}

/** Puts a complete file in its place, in one step. */
export async function settle(draft: string, folder: string, name: string, overwrite: boolean) {
	const path = join(folder, name)
	if (!overwrite) {
		// Takes the name first, which fails if someone else took it since `assertFree`.
		const place = await open(path, 'wx').catch((error: unknown) => {
			throw systemCode(error) === 'EEXIST' ? alreadyThere([name]) : writeFailed(error)
		})
		await place.close()
	}
	try {
		await rename(draft, path)
	} catch (error) {
		if (!overwrite) await rm(path, { force: true }).catch(() => {})
		throw writeFailed(error)
	}
	return path
}

const writeFailed = (error: unknown) =>
	new LocalFailure({ code: 'file.write_failed', detail: systemCode(error) })

/** A disk that is full must not be taken for a transfer to try again. */
async function writing<T>(work: Promise<T>): Promise<T> {
	try {
		return await work
	} catch (error) {
		throw writeFailed(error)
	}
}
