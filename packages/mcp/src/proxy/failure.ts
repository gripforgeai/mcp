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

/** A refusal that comes before MCP, such as a wrong key, is a JSON body `{ code, message, details }`. */
function httpFailure(status: number, body: unknown): Failure {
	const { code, message, details } = parse(body)
	const detail = `HTTP ${status}`
	if (typeof code === 'string' && /^[a-z_]+\.[a-z_]+$/.test(code) && typeof message === 'string')
		return { ...pick(parse(details)), code, message }
	return status === 401 ? { code: 'auth.invalid' } : { code: 'service.no_answer', detail }
}

function parse(body: unknown): Record<string, unknown> {
	try {
		const value = typeof body === 'string' ? JSON.parse(body) : body
		return value && typeof value === 'object' ? value : {}
	} catch {
		return {}
	}
}

function pick({ url, retry_after_s }: Record<string, unknown>): Partial<Failure> {
	return {
		...(typeof url === 'string' && { url }),
		...(typeof retry_after_s === 'number' && { retry_after_s })
	}
}
