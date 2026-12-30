// Sending a file of the computer: upload_start, then every part straight to the storage. What the upload becomes is
// decided by the tool that uses it: an import (asset-upload.ts), or an image of an asset page (media-upload.ts).
import type { ToolInput, ToolOutput } from '#generated/types.js'
import type { Source } from './source.js'
import { ask, HostedRefusal, type LocalContext } from './tool.js'
import { isExpired, open, retried, TRANSFER_LIMITS } from './transfer.js'

type Ticket = ToolOutput<'upload_start'>
type Use = NonNullable<ToolInput<'upload_start'>['use']>

/** An upload that is not finished. `ticket.parts` always lists every part. */
export interface Pending {
	ticket: Ticket
	sent: Set<number>
}

/** A part is held in memory while it is sent: a larger one is not what the server gives. */
const LARGEST_PART = 128 * 1024 * 1024

/**
 * @param use what the uploads are for. Left out, the server takes them for files to import, and the request is the one
 * that a server older than this argument knows.
 */
export function createSending({ hosted, http, limits = TRANSFER_LIMITS }: LocalContext, use?: Use) {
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
			{ file_name, content_type, size_bytes, ...(use ? { use } : {}) },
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

	return { pendingFor, start, sendFile }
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
