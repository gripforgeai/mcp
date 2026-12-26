// asset_upload: for each file, upload_start and every part straight to the storage; then one upload_finish for all.
import type { ToolInput, ToolOutput } from '#generated/types.js'
import { openSource, type Source } from './source.js'
import {
	ask,
	HostedRefusal,
	LocalFailure,
	wrongArgument,
	type LocalContext,
	type LocalTool
} from './tool.js'
import { isExpired, open, retried, TRANSFER_LIMITS, TransferFailure } from './transfer.js'

type Ticket = ToolOutput<'upload_start'>
type Input = ToolInput<'asset_upload'>
type OtherFile = NonNullable<Input['files']>[number]

/** An upload that is not finished, kept until the program stops. `ticket.parts` always lists every part. */
interface Pending {
	ticket: Ticket
	sent: Set<number>
}

/** A part is held in memory while it is sent: a larger one is not what the server gives. */
const LARGEST_PART = 128 * 1024 * 1024

/** The upload is over for the server. After any other refusal, what was sent can still be used. */
const OVER = ['upload.not_found', 'upload.not_pending', 'upload.content_refused']

export function createAssetUpload({
	hosted,
	http,
	limits = TRANSFER_LIMITS
}: LocalContext): LocalTool<'asset_upload'> {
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

	/** What was sent of this file is used again. Addresses that have expired are asked for again, not the bytes. */
	async function pendingFor(source: Source, known: Pending | undefined, signal: AbortSignal) {
		if (known && coversFile(known.ticket, source.size)) {
			const isComplete = known.sent.size === known.ticket.parts.length
			if (isComplete || Date.parse(known.ticket.expires_at) > Date.now()) return known
			if (await renew(known, signal)) return known
		}
		return start(source, signal)
	}

	async function start(source: Source, signal: AbortSignal): Promise<Pending> {
		const { name: file_name, type: content_type, size: size_bytes } = source
		const ticket = await ask(
			hosted,
			'upload_start',
			{ file_name, content_type, size_bytes },
			(answer) => coversFile(answer, size_bytes),
			signal
		)
		return { ticket, sent: new Set() }
	}

	/**
	 * Asks for new addresses for the parts that the server still misses, and believes it on what is missing.
	 * False when the server no longer has this upload: another one is needed.
	 */
	async function renew(pending: Pending, signal: AbortSignal): Promise<boolean> {
		const { ticket } = pending
		try {
			const { parts, expires_at } = await ask(
				hosted,
				'upload_start',
				{ upload_id: ticket.upload_id },
				(answer) => goesOn(answer, ticket),
				signal
			)
			const missing = new Map(parts.map(({ number, url }) => [number, url]))
			pending.ticket = {
				...ticket,
				expires_at,
				parts: ticket.parts.map(({ number, url }) => ({
					number,
					url: missing.get(number) ?? url
				}))
			}
			pending.sent = new Set(
				ticket.parts.map(({ number }) => number).filter((number) => !missing.has(number))
			)
			return true
		} catch (error) {
			if (error instanceof HostedRefusal) return false
			throw error
		}
	}

	/** An address that the storage refuses, as it does once it has expired, is asked for again, once. */
	async function sendFile(source: Source, pending: Pending, signal: AbortSignal) {
		try {
			await sendParts(source, pending, signal)
		} catch (error) {
			if (!isExpired(error) || !(await renew(pending, signal))) throw error
			await sendParts(source, pending, signal)
		}
	}

	/** One after the other: only one part is in memory, whatever the size of the file. */
	async function sendParts(source: Source, { ticket, sent }: Pending, signal: AbortSignal) {
		const { parts, part_size_bytes: size } = ticket
		for (const { number, url } of parts) {
			if (sent.has(number)) continue
			const position = (number - 1) * size
			const body = await source.read(position, Math.min(size, source.size - position))
			const init: RequestInit = {
				method: 'PUT',
				body,
				// The address of a file in one part is signed with its type; the others are not.
				headers: parts.length === 1 ? { 'content-type': source.type } : {}
			}
			await retried(
				async () => {
					const late = AbortSignal.any([signal, AbortSignal.timeout(limits.part)])
					const response = await open(http, url, { ...init, signal: late })
					await response.body?.cancel()
				},
				`${source.name}, part ${number} of ${parts.length}`,
				limits,
				signal
			)
			sent.add(number)
		}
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

function coversFile({ upload_id, parts, part_size_bytes: size, warnings }: Ticket, total: number) {
	return (
		typeof upload_id === 'string' &&
		Array.isArray(warnings) &&
		Number.isInteger(size) &&
		size > 0 &&
		size <= LARGEST_PART &&
		Array.isArray(parts) &&
		parts.length === Math.ceil(total / size) &&
		parts.every(({ number, url }, index) => number === index + 1 && typeof url === 'string')
	)
}

/** The answer goes on with the same upload: the same parts, of which it lists those that are missing. */
function goesOn({ upload_id, parts, part_size_bytes: size, expires_at }: Ticket, before: Ticket) {
	const numbers = new Set(before.parts.map(({ number }) => number))
	return (
		upload_id === before.upload_id &&
		size === before.part_size_bytes &&
		typeof expires_at === 'string' &&
		Array.isArray(parts) &&
		new Set(parts.map(({ number }) => number)).size === parts.length &&
		parts.every(({ number, url }) => numbers.has(number) && typeof url === 'string')
	)
}
