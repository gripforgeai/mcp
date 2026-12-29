// The right to read or write one game with Git: a short token, asked for at each command. It stays in the memory of this
// program and in the environment of Git: never in an address, an argument, a file, a message nor a result.
import { isEncrypted, isPlainLocal, type HttpClient } from '@gripforgeai/mcp-core'
import type { Shapes } from '#generated/types.js'
import { HostedRefusal, LocalFailure } from '../tool.js'

export interface GitAccess {
	/** Checked: encrypted, or on this computer, and without any secret. */
	url: string
	token: string
}

export type Wanted = { access: 'read' } | { access: 'write'; branch: string }

/** What an HTTP header can carry without being changed. */
const TOKEN = /^[\w.~+/=-]{8,}$/
/** In milliseconds. */
const LONGEST = 30_000
const LARGEST_ANSWER = 64 * 1024

/** `POST <address>/games/<game_id>/git`: beside the tools, since the result of a tool is read by the agent. */
export function createAskAccess({ http, address }: { http: HttpClient; address: URL }) {
	return async (game: string, wanted: Wanted, signal: AbortSignal): Promise<GitAccess> => {
		const target = new URL(address)
		target.pathname = `${target.pathname.replace(/\/$/, '')}/games/${encodeURIComponent(game)}/git`
		let status: number
		let answer: unknown
		try {
			const response = await http.fetch(target, {
				method: 'POST',
				headers: { 'content-type': 'application/json', accept: 'application/json' },
				body: JSON.stringify(wanted),
				signal: AbortSignal.any([signal, AbortSignal.timeout(LONGEST)])
			})
			status = response.status
			answer = parsed(await response.text())
		} catch (error) {
			if (signal.aborted) throw error
			throw new LocalFailure({ code: 'service.no_answer' })
		}
		if (status !== 200) throw refusalOf(answer) ?? noAnswer(`HTTP ${status}`)
		const { git_url, token, branch } = (answer ?? {}) as Partial<Shapes['game/gitAccess']>
		const url = typeof git_url === 'string' ? safeAddress(git_url, isPlainLocal(address)) : null
		const isFor = wanted.access === 'read' || branch === wanted.branch
		if (!url || typeof token !== 'string' || !TOKEN.test(token) || !isFor)
			throw noAnswer('unexpected answer')
		return { url, token }
	}
}

const noAnswer = (detail: string) => new LocalFailure({ code: 'service.no_answer', detail })

function parsed(text: string): unknown {
	if (text.length > LARGEST_ANSWER) return null
	try {
		return JSON.parse(text)
	} catch {
		return null
	}
}

function safeAddress(value: string, allowPlain: boolean): string | null {
	const url = URL.canParse(value) ? new URL(value) : null
	if (!url || !(isEncrypted(url) || (allowPlain && isPlainLocal(url)))) return null
	if (url.username || url.password || url.search || url.hash) return null
	return url.href
}

/** The server refuses in the form of the contract: its answer is the one of the tool. */
function refusalOf(answer: unknown): HostedRefusal | null {
	const error = (answer as { error?: Record<string, unknown> } | null)?.error
	const { code, message, how_to_fix } = error ?? {}
	if (![code, message, how_to_fix].every((text) => typeof text === 'string' && text)) return null
	return new HostedRefusal({
		isError: true,
		content: [{ type: 'text', text: `${message} ${how_to_fix}` }],
		structuredContent: { error }
	})
}
