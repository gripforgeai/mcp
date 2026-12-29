// What is published: the list of the versions, and what each one holds. Everything read here comes from outside: a value
// that is not in the expected form is refused, never repaired.
import type { HttpClient } from '@gripforgeai/mcp-core'
import { LocalFailure } from '../tool.js'

export interface Version {
	/** What the user names: `v1.2.0`, or the label of a branch. */
	tag: string
	kind: 'version' | 'branch'
	/** Folder, relative to the address of the channel. Ends with `/`. */
	path: string
	build: string
	builtAt: string | null
}

export interface Channel {
	/** Tag of the version to install when none is named. */
	current: string | null
	/** From the newest to the oldest. */
	versions: Version[]
}

export interface Archive {
	/** Folder of this version once installed. A branch changes: each build of it has its own. */
	id: string
	version: Version
	address: URL
	size: number
	sha256: string
}

/** Systems that a version exists for, by `process.platform` and `process.arch`, with what the manifest calls them. */
const SYSTEMS: Record<string, string> = { 'linux-x64': 'sdk-linux-x64' }

/** One name in an address or a folder: no separator, and never `.` nor `..`. */
const NAME = /^(?!\.)[\w.+-]{1,100}$/
const RELEASE = /^v\d+\.\d+\.\d+(?:-[\w.]+)?$/
const DATE = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d:\d\d)$/
const LARGEST_LIST = 2 * 1024 * 1024
const LARGEST_ARCHIVE = 4 * 1024 ** 3
/** To read a list, in milliseconds. */
const PATIENCE = 10_000

export const variantOf = (system: string): string | null => SYSTEMS[system] ?? null

/** The folder of an installed version: also what the user names to run it. */
export const idOf = ({ kind, tag, build }: Pick<Version, 'kind' | 'tag' | 'build'>) =>
	kind === 'version' ? tag : `${tag}@${build}`

/** The label of a branch: the one that the channel gives it. */
export const labelOf = (name: string) => name.replace(/[^\w.-]/g, '_')

export function createChannel(http: HttpClient, base: URL) {
	return {
		async read(signal: AbortSignal): Promise<Channel> {
			const { schema, current, versions } = await readJson('versions.json', signal)
			if (schema !== 1 || !Array.isArray(versions)) throw unusable('versions.json')
			const age = ({ builtAt }: Version) => Date.parse(builtAt ?? '') || 0
			const known = versions.map(versionFrom).sort((a, b) => age(b) - age(a))
			if (current !== null && !known.some(({ tag }) => tag === current))
				throw unusable('versions.json')
			return { current: current as string | null, versions: known }
		},

		/** Null when this version does not exist for this system. */
		async archiveOf(
			version: Version,
			variant: string,
			signal: AbortSignal
		): Promise<Archive | null> {
			const name = `${version.path}latest.json`
			const manifest = await readJson(name, signal)
			const { schema, tag, build, variants } = manifest
			// The list and the manifest are written one after the other: a branch may just have changed.
			const isOther = tag !== undefined && tag !== version.tag
			if (schema !== 1 || isOther || !isName(build) || !isObject(variants))
				throw unusable(name)
			if (!(variant in variants)) return null
			const files = (variants[variant] as { files?: unknown } | null)?.files
			const file = Array.isArray(files) && files.length === 1 ? files[0] : null
			const { path, size, sha256 } = isObject(file) ? file : {}
			const isUsable =
				isName(path) &&
				path.endsWith('.tar.gz') &&
				Number.isSafeInteger(size) &&
				(size as number) > 0 &&
				(size as number) <= LARGEST_ARCHIVE &&
				typeof sha256 === 'string' &&
				/^[0-9a-f]{64}$/i.test(sha256)
			if (!isUsable) throw unusable(name)
			const published = { ...version, build }
			return {
				id: idOf(published),
				version: published,
				address: new URL(version.path + path, base),
				size: size as number,
				sha256: sha256.toLowerCase()
			}
		}
	}

	async function readJson(path: string, signal: AbortSignal): Promise<Record<string, unknown>> {
		let text = ''
		try {
			const late = AbortSignal.any([signal, AbortSignal.timeout(PATIENCE)])
			const response = await http.fetchPublic(new URL(path, base), { signal: late })
			if (!response.ok) {
				await response.body?.cancel()
				throw unusable(path, `HTTP ${response.status}`)
			}
			const decoder = new TextDecoder()
			for await (const chunk of response.body ?? []) {
				text += decoder.decode(chunk, { stream: true })
				if (text.length > LARGEST_LIST) throw unusable(path)
			}
		} catch (error) {
			if (error instanceof LocalFailure || signal.aborted) throw error
			throw unusable(path, 'no answer')
		}
		const value = parsed(text)
		if (!isObject(value)) throw unusable(path)
		return value
	}
}

function versionFrom(value: unknown): Version {
	const { tag, kind, path, build, built_at } = isObject(value) ? value : {}
	const folder = typeof path === 'string' ? path.split('/') : []
	const isUsable =
		isName(tag) &&
		isName(build) &&
		(kind === 'branch' || (kind === 'version' && RELEASE.test(tag))) &&
		folder.length > 1 &&
		folder.pop() === '' &&
		folder.every(isName)
	if (!isUsable) throw unusable('versions.json')
	return {
		tag,
		kind: kind as Version['kind'],
		path: path as string,
		build,
		// Only shown: without a date in this form, a version is still one.
		builtAt: typeof built_at === 'string' && DATE.test(built_at) ? built_at : null
	}
}

const isObject = (value: unknown): value is Record<string, unknown> =>
	value !== null && typeof value === 'object' && !Array.isArray(value)

const isName = (value: unknown): value is string => typeof value === 'string' && NAME.test(value)

const unusable = (path: string, why = 'unexpected content') =>
	new LocalFailure({ code: 'sdk.channel_unavailable', detail: `${path}: ${why}` })

function parsed(text: string): unknown {
	try {
		return JSON.parse(text)
	} catch {
		return null
	}
}
