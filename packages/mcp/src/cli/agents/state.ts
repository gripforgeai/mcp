import type { Cli } from '../cli.js'
import { AGENTS, type Agent } from './agents.js'
import { isInstalled } from './connect.js'
import { hostOf, type Host } from './host.js'
import { readSettingsFile } from './settings-file.js'

export interface AgentState {
	id: string
	name: string
	installed: boolean
	/** It has the entry "gripforge". Null when its settings cannot be read. */
	connected: boolean | null
}

/** The agents of this computer, without starting any of them. */
export const agentStates = (cli: Pick<Cli, 'env' | 'server'>, host = hostOf(cli)): AgentState[] =>
	AGENTS.map((agent) => ({
		id: agent.id,
		name: agent.name,
		installed: isInstalled(agent, host),
		connected: isConnected(agent, host)
	}))

function isConnected({ file, format }: Agent, host: Host): boolean | null {
	try {
		return format.entry(format.parse(readSettingsFile(file(host)) ?? '')) !== null
	} catch {
		return null
	}
}
