// The works of a studio whose window is gone. A window that is closed by its own button tells the server; one that is
// closed by the system does not, and its work would wait for a user who has left.
import type { CallToolResult } from '@modelcontextprotocol/client'
import { withOutput } from './output.js'

export interface ClosedWindows {
	/** `ended` settles when the window that shows this work is gone. */
	follow(job: string, ended: Promise<void>): void
	/** Applied to the answers of job_get and job_list: what the server still waits for, and will not get, is over. */
	settle(result: CallToolResult): CallToolResult
}

/**
 * In milliseconds, before a work is said to be over. What was being saved when the window closed is then known by the
 * server, whose word always comes first.
 */
const GRACE = 10_000

export function createClosedWindows(grace = GRACE): ClosedWindows {
	const closedAt = new Map<unknown, number>()
	const settleJob = (job: unknown) => {
		const { id, status } = Object(job)
		const since = closedAt.get(id)
		const isOver =
			status === 'waiting_user' && since !== undefined && performance.now() - since >= grace
		return isOver
			? { ...Object(job), status: 'cancelled', poll_after_s: null, next: null }
			: job
	}
	return {
		follow(job, ended) {
			void ended.then(() => closedAt.set(job, performance.now()))
		},
		settle(result) {
			const output = result.structuredContent as Record<string, unknown> | undefined
			if (closedAt.size === 0 || result.isError || !output) return result
			const { job, jobs } = output
			return withOutput(result, {
				...output,
				...(job !== undefined && { job: settleJob(job) }),
				...(Array.isArray(jobs) && { jobs: jobs.map(settleJob) })
			})
		}
	}
}
