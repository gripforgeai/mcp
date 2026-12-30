// The file that receives an archive. It is ours: nothing is read nor written through a link that someone put in its place.
import { constants, type ReadStream } from 'node:fs'
import { lstat, open, rm, type FileHandle } from 'node:fs/promises'

// Not on every system: elsewhere, `sizeOfDraft` alone looks.
const O_NOFOLLOW = constants.O_NOFOLLOW ?? 0
const O_RDONLY = constants.O_RDONLY
const O_WRONLY = constants.O_WRONLY
const O_APPEND = constants.O_APPEND

export async function readDraft(path: string, signal: AbortSignal): Promise<ReadStream> {
	const file = await open(path, O_RDONLY | O_NOFOLLOW)
	return file.createReadStream({ signal })
}

/** Bytes that are there. What is not an ordinary file, with this name alone, counts for nothing. */
export async function sizeOfDraft(path: string): Promise<number> {
	const entry = await lstat(path).catch(() => null)
	return entry?.isFile() && entry.nlink === 1 ? entry.size : 0
}

/** Throws a draft away, or what is in its place: a link, never what it points to. */
export const removeDraft = (path: string) => rm(path, { recursive: true, force: true })

/** Opens a draft to go on after what is there, or a new one. */
export async function openDraft(path: string, goesOn: boolean): Promise<FileHandle> {
	if (goesOn) return open(path, O_WRONLY | O_APPEND | O_NOFOLLOW)
	await removeDraft(path)
	return open(path, 'wx')
}
