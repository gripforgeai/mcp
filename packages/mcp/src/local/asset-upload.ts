// asset_upload: each file goes to the storage (sending.ts), then one upload_finish for all.
import type { ToolInput } from '#generated/types.js'
import { createSending, type Pending } from './sending.js'
import { openSource, type Source } from './source.js'
import {
	ask,
	HostedRefusal,
	LocalFailure,
	wrongArgument,
	type LocalContext,
	type LocalTool
} from './tool.js'
import { TransferFailure } from './transfer.js'

type Input = ToolInput<'asset_upload'>
type OtherFile = NonNullable<Input['files']>[number]

/** The upload is over for the server. After any other refusal, what was sent can still be used. */
const OVER = ['upload.not_found', 'upload.not_pending', 'upload.content_refused']

export function createAssetUpload(context: LocalContext): LocalTool<'asset_upload'> {
	const { hosted } = context
	const { pendingFor, sendFile } = createSending(context)
	const kept = new Map<string, Pending>()

	return async ({ file_path, files = [], ...target }, signal) => {
		// Known only at the end by the server, once everything is sent. An analysis needs neither.
		if (target.asset_id === undefined && !target.analyze)
			for (const name of ['category', 'name'] as const)
				if (target[name] === undefined)
					throw wrongArgument(name, 'is needed for a new asset, without asset_id')
		const paths = [
			{ path: file_path, argument: 'file_path' },
			...files.flatMap((file, index) => pathOf(file, index))
		]
		const sources: Source[] = []
		try {
			for (const { path, argument } of paths) {
				const source = await openSource(path, argument)
				sources.push(source)
				if (sources.filter(({ identity }) => identity === source.identity).length > 1)
					throw wrongArgument(argument, 'is a file already given in this call')
			}
			// Taken out while they are used: two calls at once never share an upload.
			const known = sources.map(({ identity }) => {
				const pending = kept.get(identity)
				kept.delete(identity)
				return pending
			})
			const pendings: Pending[] = []
			try {
				for (const [index, source] of sources.entries()) {
					pendings.push(await pendingFor(source, known[index], signal))
					await sendFile(source, pendings[index]!, signal)
				}
				for (const source of sources) await source.assertUnchanged()
				const result = await finish(pendings, files, target, signal)
				// An analysis leaves the uploads as they are: the import that follows sends nothing again.
				if (target.analyze) keep(sources, pendings)
				return result
			} catch (error) {
				// The files that were not reached keep what an earlier call sent of them.
				keep(sources, [...usableAfter(error, pendings), ...known.slice(pendings.length)])
				throw error
			}
		} finally {
			for (const source of sources) await source.close()
		}
	}

	function keep(sources: Source[], pendings: (Pending | undefined)[]) {
		for (const [index, pending] of pendings.entries())
			if (pending) kept.set(sources[index]!.identity, pending)
	}

	/** One import for all the files: the first upload is the main file, each other one says what it is. */
	async function finish(
		pendings: Pending[],
		files: OtherFile[],
		target: Omit<Input, 'file_path' | 'files'>,
		signal: AbortSignal
	) {
		const [main, ...others] = pendings.map(({ ticket }) => ticket.upload_id)
		const sent = files.map(({ file_path, ...rest }) =>
			file_path === undefined ? rest : { upload_id: others.shift()!, ...rest }
		)
		try {
			const result = await ask(
				hosted,
				'upload_finish',
				{ upload_id: main!, ...(sent.length > 0 ? { files: sent } : {}), ...target },
				({ job, warnings }) => typeof job?.id === 'string' && Array.isArray(warnings),
				signal
			)
			const codes = new Set(result.warnings.map(({ code }) => code))
			const earlier = pendings
				.flatMap(({ ticket }) => ticket.warnings)
				.filter(({ code }) => !codes.has(code) && codes.add(code))
			return { ...result, warnings: [...earlier, ...result.warnings] }
		} catch (error) {
			// The storage does not have what it said it received.
			if (error instanceof HostedRefusal && error.code === 'upload.incomplete')
				for (const pending of pendings) pending.sent.clear()
			throw error
		}
	}
}

/** The path of another file of the computer; nothing for an image inside the main ZIP, which is not sent by itself. */
function pathOf({ file_path, path }: OtherFile, index: number) {
	const argument = `files/${index}`
	if ((file_path === undefined) === (path === undefined))
		throw wrongArgument(argument, 'needs either file_path or path, not both')
	return file_path === undefined ? [] : [{ path: file_path, argument: `${argument}/file_path` }]
}

/** What can be used again of the uploads that a failed call has reached, in the same order. */
function usableAfter(error: unknown, pendings: Pending[]): (Pending | undefined)[] {
	// The server has thrown the uploads away.
	if (error instanceof HostedRefusal)
		return OVER.includes(String(error.code)) ? pendings.map(() => undefined) : pendings
	// An address that no longer works needs another upload: the one of the file that was being sent, the last one.
	if (error instanceof TransferFailure && error.isAddressRefused)
		return [...pendings.slice(0, -1), undefined]
	// A file that has changed: nobody knows which parts are still good.
	const isRefusedHere =
		error instanceof LocalFailure && error.failure.code === 'validation.failed'
	return isRefusedHere ? pendings.map(() => undefined) : pendings
}
