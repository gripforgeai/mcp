// Moving bytes to and from the signed addresses, again when it fails for a reason that may pass.
import { setTimeout } from 'node:timers/promises'
import { UnsafeAddressError, type HttpClient } from '@gripforgeai/mcp-core'
import { LocalFailure } from './tool.js'

export interface TransferLimits {
	/** Times a part or a file is tried in one call. */
	attempts: number
	/** Before the second attempt, in milliseconds. Doubled each time. */
	pause: number
	/** To send one part, in milliseconds. */
	part: number
}

export const TRANSFER_LIMITS: TransferLimits = { attempts: 3, pause: 500, part: 5 * 60_000 }

/** `transfer.failed`. The detail never holds an address: a signed one gives access to a file. */
export class TransferFailure extends LocalFailure {
	constructor(
		detail: string,
		readonly isAddressRefused: boolean,
		/** What the storage answered last, if it answered. */
		readonly status?: number
	) {
		super({ code: 'transfer.failed', detail })
	}
}

/** What went wrong in one attempt. `mayPass`: trying again can work. */
export class TransferError extends Error {
	constructor(
		readonly detail: string,
		readonly mayPass: boolean,
		readonly status?: number
	) {
		super(detail)
	}
}

/** An address that has expired, or that is refused, stays so: another one is needed. */
const MAY_PASS = new Set([408, 425, 429])

/** How a storage refuses a signed address, also once it has expired. */
export const isExpired = (error: unknown) =>
	error instanceof TransferFailure && error.status === 403

/** Sends the request and refuses any answer but a success. A redirect is not followed. */
export async function open(
	http: HttpClient,
	address: string,
	init: RequestInit
): Promise<Response> {
	const response = await http.fetchSigned(address, init)
	if (response.ok) return response
	await response.body?.cancel()
	const { status } = response
	throw new TransferError(`HTTP ${status}`, status >= 500 || MAY_PASS.has(status), status)
}

/** Runs `once` until it works. Gives up with a `TransferFailure`. */
export async function retried<T>(
	once: () => Promise<T>,
	what: string,
	{ attempts, pause }: TransferLimits,
	signal: AbortSignal
): Promise<T> {
	for (let attempt = 1; ; attempt++) {
		try {
			return await once()
		} catch (error) {
			// Decided on this computer, or the agent has left: not a matter of transfer.
			if (error instanceof LocalFailure || signal.aborted) throw error
			const known = error instanceof TransferError ? error : null
			const isUnsafe = error instanceof UnsafeAddressError
			const isRefused = isUnsafe || known?.mayPass === false
			if (isRefused || attempt >= attempts) {
				const reason = isUnsafe ? 'address refused' : (known?.detail ?? 'connection lost')
				throw new TransferFailure(`${what}: ${reason}`, isRefused, known?.status)
			}
			await setTimeout(pause * 2 ** (attempt - 1), undefined, { signal })
		}
	}
}
