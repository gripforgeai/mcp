// The file to send: which ones are accepted, and reading it by parts without ever holding it whole.
import { lstat, open, realpath, type FileHandle } from 'node:fs/promises'
import { basename, extname, isAbsolute } from 'node:path'
import { LocalFailure, systemCode, wrongArgument } from './tool.js'

/**
 * Type by extension. The list is closed on purpose: an agent that is misled cannot send a key or a file of
 * settings, whose name has none of these extensions.
 */
const TYPES: Record<string, string> = {
	glb: 'model/gltf-binary',
	gltf: 'model/gltf+json',
	fbx: 'model/vnd.fbx',
	obj: 'model/obj',
	blend: 'application/x-blender',
	ktx2: 'image/ktx2',
	hdr: 'image/vnd.radiance',
	png: 'image/png',
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	webp: 'image/webp',
	avif: 'image/avif',
	gif: 'image/gif',
	tif: 'image/tiff',
	tiff: 'image/tiff',
	bmp: 'image/bmp',
	tga: 'image/x-tga',
	ogg: 'audio/ogg',
	wav: 'audio/wav',
	mp3: 'audio/mpeg',
	flac: 'audio/flac',
	m4a: 'audio/mp4',
	aac: 'audio/aac',
	zip: 'application/zip'
}

export interface Source {
	name: string
	type: string
	size: number
	/** Same file, same content: what was sent of it is still good. */
	identity: string
	read(position: number, length: number): Promise<Uint8Array<ArrayBuffer>>
	/** Throws when the file has changed since it was opened: the parts would not go together. */
	assertUnchanged(): Promise<void>
	close(): Promise<void>
}

/** `argument` is where the path was given, such as `file_path` or `files/0/file_path`: a refusal names it. */
export async function openSource(path: string, argument = 'file_path'): Promise<Source> {
	const refused = (problem: string) => wrongArgument(argument, problem)
	if (!isAbsolute(path)) throw refused('must be an absolute path')
	const type = TYPES[extname(path).slice(1).toLowerCase()]
	if (!type)
		throw new LocalFailure({
			code: 'upload.type_refused',
			detail: `accepted: ${Object.keys(TYPES).join(', ')}`
		})
	const file = await openRegular(path, refused)
	try {
		const { size, ino, mtimeMs } = await file.stat()
		if (size === 0) throw refused('is an empty file')
		const isSame = async () => {
			const now = await file.stat()
			return now.size === size && now.mtimeMs === mtimeMs
		}
		return {
			name: basename(path),
			type,
			size,
			identity: [await realpath(path), size, ino, mtimeMs].join('|'),
			async read(position, length) {
				const part = Buffer.allocUnsafe(length)
				let done = 0
				while (done < length) {
					const { bytesRead } = await file.read(
						part,
						done,
						length - done,
						position + done
					)
					if (bytesRead === 0) throw refused('has changed while it was read')
					done += bytesRead
				}
				return part
			},
			async assertUnchanged() {
				if (!(await isSame())) throw refused('has changed while it was read')
			},
			close: () => file.close()
		}
	} catch (error) {
		await file.close()
		throw error
	}
}

/** The link itself is looked at, not what it leads to: its name could hide the type of the real file. */
async function openRegular(
	path: string,
	refused: (problem: string) => LocalFailure
): Promise<FileHandle> {
	try {
		const entry = await lstat(path)
		if (entry.isSymbolicLink()) throw refused('is a link: give the path of the file itself')
		if (!entry.isFile()) throw refused('is not a file')
		const file = await open(path)
		const opened = await file.stat()
		if (opened.ino === entry.ino && opened.dev === entry.dev) return file
		await file.close()
		throw refused('was replaced while it was opened')
	} catch (error) {
		if (error instanceof LocalFailure) throw error
		const code = systemCode(error)
		throw refused(
			code === 'ENOENT' || code === 'ENOTDIR'
				? 'leads to no file'
				: `cannot be read (${code ?? 'unknown reason'})`
		)
	}
}
