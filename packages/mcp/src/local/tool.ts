// What the tools of the computer share: their form, how they fail, and how they call the hosted server.
import type { ToolInput, ToolName, ToolOutput } from '#generated/types.js'
import type { Failure, HttpClient } from '@gripforgeai/mcp-core'
import type { CallToolResult } from '@modelcontextprotocol/client'
import type { Hosted } from '../proxy/hosted.js'
import type { Sdk } from './sdk/index.js'
import type { TransferLimits } from './transfer.js'

export interface LocalContext {
	hosted: Hosted
	http: HttpClient
	/** Of the hosted server. */
	address: URL
	limits?: TransferLimits
	/** The SDK of games on this computer. */
	sdk: Sdk
	/** Advice made from the texts of an error of the contract. */
	warningOf(code: string, detail: string): ToolOutput<'asset_get'>['warnings'][number]
}

/** The arguments have already been checked against the schema of the contract. */
export type LocalTool<Name extends ToolName> = (
	input: ToolInput<Name>,
	signal: AbortSignal
) => Promise<ToolOutput<Name>>

/** An error of the contract, decided on this computer. */
export class LocalFailure extends Error {
	constructor(readonly failure: Failure) {
		super(failure.code)
	}
}

/** The hosted server refused a step: its answer is the one of the tool. */
export class HostedRefusal extends Error {
	readonly code: unknown
	constructor(readonly result: CallToolResult) {
		super('Refused by the hosted server')
		this.code = (result.structuredContent as { error?: { code?: unknown } } | undefined)?.error
			?.code
	}
}

export const wrongArgument = (name: string, problem: string) =>
	new LocalFailure({ code: 'validation.failed', fields: { [`/${name}`]: [problem] } })

/** What a system error is called, such as `ENOSPC`. Its message is not used: it may quote anything. */
export const systemCode = (error: unknown): string | undefined =>
	(error as NodeJS.ErrnoException | undefined)?.code

/** Calls a hosted tool. `isUsable` checks what the caller relies on: the server may be newer than this package. */
export async function ask<Name extends ToolName>(
	hosted: Hosted,
	name: Name,
	input: ToolInput<Name>,
	isUsable: (output: ToolOutput<Name>) => boolean,
	signal: AbortSignal
): Promise<ToolOutput<Name>> {
	const result = await hosted.callTool(
		{ name, arguments: input as Record<string, unknown> },
		signal
	)
	if (result.isError) throw new HostedRefusal(result)
	const output = result.structuredContent as ToolOutput<Name> | undefined
	if (!output || !isUsable(output))
		throw new LocalFailure({ code: 'service.no_answer', detail: `${name}: unexpected answer` })
	return output
}
