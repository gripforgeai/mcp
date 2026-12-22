// What went wrong between this package and the hosted server, as an error of the contract.
import type { Failure } from '@gripforgeai/mcp-core'
import { SdkError, SdkErrorCode, SdkHttpError } from '@modelcontextprotocol/client'

/** The text of the error is never used: it may quote an address or a header. */
export function failureOf(error: unknown): Failure {
	const causes = causesOf(error)
	const http = causes.find((cause) => cause instanceof SdkHttpError)
	if (http) return httpFailure(http.status, http.data.text)
	if (causes.some((cause) => cause instanceof SdkError && cause.code === TIMEOUT))
		return { code: 'service.no_answer', detail: 'timeout' }
	const system = causes.map((cause) => (cause as NodeJS.ErrnoException).code)
	return {
		code: 'service.no_answer',
		detail: system.find((code) => /^E[A-Z]+$/.test(code ?? ''))
	}
}

const TIMEOUT = SdkErrorCode.RequestTimeout

function causesOf(error: unknown): Error[] {
	const causes: Error[] = []
	for (let cause = error; cause instanceof Error && causes.length < 10; cause = cause.cause)
		causes.push(cause)
	return causes
}

/** For a refusal that neither the server nor the contract of this package explains. */
const REFUSED =
	'GripForge refused this request before doing anything. Follow the message, or give it to the user, before calling again.'

/**
 * A refusal that comes before MCP, such as a wrong key, is a JSON body `{ code, message, details }`. The server
 * may be newer than this package: an unknown code keeps its message, and is not taken for a lost connection.
 */
function httpFailure(status: number, body: unknown): Failure {
	const lost: Failure = { code: 'service.no_answer', detail: `HTTP ${status}` }
	const said = readRefusal(status, body)
	if (status === 401)
		return said ? { ...said, otherwise: { code: 'auth.invalid' } } : { code: 'auth.invalid' }
	if (!said) return lost
	// After a failure of the server, unlike a refusal, the call may have worked.
	const refused = status >= 400 && status < 500
	return { ...said, otherwise: refused ? { ...said, how_to_fix: REFUSED } : lost }
}

function readRefusal(status: number, body: unknown): Failure | null {
	const { code, message, details } = parse(body)
	const known = pick(parse(details))
	if (typeof code === 'string' && /^\w+\.\w+$/.test(code) && typeof message === 'string')
		return { ...known, code, message }
	// The answer of what stands in front of the server, which knows nothing of the contract.
	return status === 429 ? { ...known, code: 'rate.limited', message: 'Too many requests.' } : null
}

/**
 * The error of the SDK keeps the body of a refusal, not its headers: the delay of `Retry-After` is copied into
 * the body, where `httpFailure` reads it.
 */
export async function keepDelay(response: Response): Promise<Response> {
	const header = response.status >= 400 && response.headers.get('retry-after')
	if (!header) return response
	const seconds = /^\d+$/.test(header)
		? Number(header)
		: Math.max(0, Math.ceil((Date.parse(header) - Date.now()) / 1000))
	const body = parse(await response.clone().text())
	const details = parse(body.details)
	if (Number.isNaN(seconds) || 'jsonrpc' in body || typeof details.retry_after_s === 'number')
		return response
	const { status, statusText, headers } = response
	return new Response(
		JSON.stringify({ ...body, details: { ...details, retry_after_s: seconds } }),
		{
			status,
			statusText,
			headers
		}
	)
}

function parse(body: unknown): Record<string, unknown> {
	try {
		const value = typeof body === 'string' ? JSON.parse(body) : body
		return value && typeof value === 'object' ? value : {}
	} catch {
		return {}
	}
}

function pick({
	how_to_fix,
	url,
	fields,
	retry_after_s
}: Record<string, unknown>): Partial<Failure> {
	return {
		...(typeof how_to_fix === 'string' && { how_to_fix }),
		...(typeof url === 'string' && { url }),
		...(areFields(fields) && { fields }),
		...(typeof retry_after_s === 'number' && retry_after_s >= 0 && { retry_after_s })
	}
}

function areFields(value: unknown): value is Record<string, string[]> {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return false
	return Object.values(value).every(
		(texts) => Array.isArray(texts) && texts.every((text) => typeof text === 'string')
	)
}
