// asset_download: asks asset_get for the signed addresses, then saves what they give.
import { join } from 'node:path'
import type { ToolOutput } from '#generated/types.js'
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
import { open, retried, TRANSFER_LIMITS } from './transfer.js'

type Details = ToolOutput<'asset_get'>
type RemoteFile = Details['files'][number]
type SavedFile = ToolOutput<'asset_download'>['files'][number]

const NOT_DOWNLOADABLE = 'asset.file_not_downloadable'

export function createAssetDownload({
	hosted,
	http,
	limits = TRANSFER_LIMITS,
	warningOf
}: LocalContext): LocalTool<'asset_download'> {
	return async ({ folder: path, roles, overwrite = false, ...target }, signal) => {
		const folder = await openFolder(path)
		const details = await ask(
			hosted,
			'asset_get',
			{ ...target, download_urls: true },
			isUsable,
			signal
		)
		const { chosen, missing } = choose(details.files, roles)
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
			const received: { draft: string; sha256: string }[] = []
			for (const [index, file] of chosen.entries()) {
				const draft = join(drafts, String(index))
				const sha256 = await receive(file, draft, names[index]!, signal)
				received.push({ draft, sha256 })
			}
			const saved: SavedFile[] = []
			for (const [
				index,
				{ file_id, role, size_bytes, sha256: expected }
			] of chosen.entries()) {
				const { draft, sha256 } = received[index]!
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

function choose(files: RemoteFile[], roles: string[] | undefined) {
	const wanted = files.filter(({ role }) => !roles || roles.includes(role))
	if (wanted.length === 0 && roles) {
		const known = [...new Set(files.map(({ role }) => role))].join(', ')
		throw wrongArgument(
			'roles',
			`no file has these roles; this version has: ${known || 'no file'}`
		)
	}
	const chosen = wanted.filter(({ url }) => url)
	const missing = wanted.filter(({ url }) => !url)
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
