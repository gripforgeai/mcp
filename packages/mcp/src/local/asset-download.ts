// asset_download: asks asset_get for the signed addresses, then saves what they give.
import { join } from 'node:path'
import type { ToolInput, ToolOutput } from '#generated/types.js'
import {
	assertFree,
	distinctNames,
	openFolder,
	safeName,
	settle,
	withDrafts,
	writeDraft
} from './target.js'
import { ask, LocalFailure, wrongArgument, type LocalContext, type LocalTool } from './tool.js'
import { isExpired, open, retried, TRANSFER_LIMITS } from './transfer.js'

type Details = ToolOutput<'asset_get'>
type RemoteFile = Details['files'][number]
type SavedFile = ToolOutput<'asset_download'>['files'][number]

const NOT_DOWNLOADABLE = 'asset.file_not_downloadable'
/** Why the server gives no address for the compressed copy that was asked for. */
const NOT_COMPRESSED = ['asset.compressed_preparing', 'asset.compressed_unavailable']

export function createAssetDownload({
	hosted,
	http,
	limits = TRANSFER_LIMITS,
	warningOf
}: LocalContext): LocalTool<'asset_download'> {
	return async ({ folder: path, overwrite = false, roles, textures, ...asset }, signal) => {
		const read = (input: ToolInput<'asset_get'>) =>
			ask(hosted, 'asset_get', input, isUsable, signal)
		const folder = await openFolder(path)
		// With `roles`, the server gives no other address: each one counts as a download.
		const target = { ...asset, ...(roles && { roles }), ...(textures && { textures }) }
		const details = await read({ ...target, download_urls: true })
		const wanted = withRoles(details.files, roles)
		if (roles && wanted.length === 0) throw unknownRoles((await read(asset)).files)
		const { chosen, missing } = choose(wanted, details.warnings)
		const names = distinctNames(
			chosen.map(({ name, role }) => {
				const safe = safeName(name)
				if (safe) return { name: safe, role }
				throw new LocalFailure({
					code: NOT_DOWNLOADABLE,
					detail: `${role}: its name is a path`
				})
			})
		)
		await assertFree(folder, names, overwrite)

		const files = await withDrafts(folder, async (drafts) => {
			// All of them first: a file that cannot be received leaves the folder as it was.
			const received: { file: RemoteFile; draft: string; sha256: string }[] = []
			/** Files by id, each with the last address given for it. */
			const given = new Map(chosen.map((file) => [file.file_id, file]))
			const renew = async (left: RemoteFile[]) => {
				const { version } = details.asset
				const { files } = await read({
					...target,
					// Another version may have become the current one since.
					...(asset.asset_id !== undefined && version && { version }),
					roles: [...new Set(left.map(({ role }) => role))],
					download_urls: true
				})
				for (const file of files) if (file.url) given.set(file.file_id, file)
			}
			for (const [index, { file_id }] of chosen.entries()) {
				const draft = join(drafts, String(index))
				const get = async () => {
					const file = given.get(file_id)!
					const sha256 = await receive(file, draft, names[index]!, signal)
					return { file, draft, sha256 }
				}
				received.push(
					await get().catch(async (error: unknown) => {
						if (!isExpired(error)) throw error
						await renew(chosen.slice(index))
						return get()
					})
				)
			}
			const saved: SavedFile[] = []
			for (const [index, { file, draft, sha256 }] of received.entries()) {
				const { file_id, role, size_bytes, sha256: expected } = file
				const place = await settle(draft, folder, names[index]!, overwrite)
				const verified = expected !== null
				saved.push({ file_id, role, path: place, size_bytes, sha256, verified })
			}
			return saved
		})
		const warnings = [...details.warnings]
		if (missing.length > 0) warnings.push(warningOf(NOT_DOWNLOADABLE, namesOf(missing)))
		return { asset: details.asset, files, warnings }
	}

	async function receive(file: RemoteFile, draft: string, name: string, signal: AbortSignal) {
		return retried(
			async () => {
				const { body } = await open(http, file.url!, { signal })
				return writeDraft(draft, body, file)
			},
			name,
			limits,
			signal
		)
	}
}

const namesOf = (files: RemoteFile[]) =>
	files.map(({ role, name }) => `${role}: ${name}`).join(', ')

const withRoles = (files: RemoteFile[], roles: string[] | undefined) =>
	files.filter(({ role }) => !roles || roles.includes(role))

function unknownRoles(files: RemoteFile[]) {
	const known = [...new Set(files.map(({ role }) => role))].join(', ')
	return wrongArgument(
		'roles',
		`no file has these roles; this version has: ${known || 'no file'}`
	)
}

function choose(wanted: RemoteFile[], warnings: Details['warnings']) {
	const chosen = wanted.filter(({ url }) => url)
	const missing = wanted.filter(({ url }) => !url)
	// The model is what was asked for: the other files alone would look like a success.
	const reason = warnings.find(({ code }) => NOT_COMPRESSED.includes(code))
	if (reason && missing.some(({ role }) => role === 'main')) throw new LocalFailure(reason)
	if (chosen.length === 0)
		throw new LocalFailure({
			code: NOT_DOWNLOADABLE,
			detail: namesOf(missing) || 'this version has no file'
		})
	return { chosen, missing }
}

const isUsable = ({ asset, files, warnings }: Details) =>
	typeof asset?.asset_id === 'string' &&
	Array.isArray(warnings) &&
	Array.isArray(files) &&
	files.every(
		({ name, role, size_bytes, sha256, url }) =>
			typeof name === 'string' &&
			typeof role === 'string' &&
			Number.isInteger(size_bytes) &&
			(sha256 === null || typeof sha256 === 'string') &&
			['string', 'undefined'].includes(typeof (url ?? undefined))
	)
