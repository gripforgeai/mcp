// asset_upload: upload_start, every part straight to the storage, then upload_finish.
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
import { open, retried, TRANSFER_LIMITS, TransferFailure } from './transfer.js'

type Ticket = ToolOutput<'upload_start'>

/** An upload that is not finished, kept until the program stops. */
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

	return async ({ file_path, ...target }, signal) => {
		// Known only at the end by the server, once everything is sent.
		if (target.asset_id === undefined)
			for (const name of ['category', 'name'] as const)
				if (target[name] === undefined)
					throw wrongArgument(name, 'is needed for a new asset, without asset_id')
		const source = await openSource(file_path)
		try {
			// Taken out while it is used: two calls at once never share an upload.
			const known = kept.get(source.identity)
			kept.delete(source.identity)
			const pending = known && isUsable(known, source) ? known : await start(source, signal)
			try {
				await sendParts(source, pending, signal)
				await source.assertUnchanged()
				return await finish(pending, target, signal)
			} catch (error) {
				if (isWorthKeeping(error)) kept.set(source.identity, pending)
				throw error
			}
		} finally {
			await source.close()
		}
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
				`part ${number} of ${parts.length}`,
				limits,
				signal
			)
			sent.add(number)
		}
	}

	async function finish(
		{ ticket, sent }: Pending,
		target: Omit<ToolInput<'asset_upload'>, 'file_path'>,
		signal: AbortSignal
	) {
		try {
			const result = await ask(
				hosted,
				'upload_finish',
				{ upload_id: ticket.upload_id, ...target },
				({ job, warnings }) => typeof job?.id === 'string' && Array.isArray(warnings),
				signal
			)
			const codes = result.warnings.map(({ code }) => code)
			const earlier = ticket.warnings.filter(({ code }) => !codes.includes(code))
			return { ...result, warnings: [...earlier, ...result.warnings] }
		} catch (error) {
			// The storage does not have what it said it received.
			if (error instanceof HostedRefusal && error.code === 'upload.incomplete') sent.clear()
			throw error
		}
	}
}

/** The addresses are signed for a while. They no longer matter once everything is sent. */
function isUsable({ ticket, sent }: Pending, { size }: Source): boolean {
	const complete = sent.size === ticket.parts.length
	return coversFile(ticket, size) && (complete || Date.parse(ticket.expires_at) > Date.now())
}

function isWorthKeeping(error: unknown): boolean {
	if (error instanceof HostedRefusal) return !OVER.includes(String(error.code))
	// An address that no longer works, or a file that has changed, needs another upload.
	if (error instanceof TransferFailure) return !error.isAddressRefused
	return !(error instanceof LocalFailure && error.failure.code === 'validation.failed')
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
